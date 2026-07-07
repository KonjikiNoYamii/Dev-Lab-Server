import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { evaluateCommunityContent, generateContent } from "../engine/ai.js"
import { defaultState, executeCommand } from "../engine/index.js"
import { sanitize, sanitizeOptional } from "../sanitize.js"

const publicRouter = Router()
const protectedRouter = Router()

// ── PUBLIC ROUTES ──

publicRouter.get("/api/community", async (req: Request, res: Response) => {
  const type = req.query.type as string | undefined
  const sort = (req.query.sort as string) || "newest"
  const page = Math.max(1, parseInt(req.query.page as string) || 1)
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 20))
  const tag = req.query.tag as string | undefined

  const where: Record<string, unknown> = { published: true, visibility: "public" }
  if (type && ["lesson", "terminal-lab", "lesson-lab", "multiple-choice"].includes(type)) {
    where.type = type
  }
  if (tag) {
    where.tags = { contains: tag }
  }

  // Hot sort: trending score = (likes*3 + views) / (hoursAge+2)^1.5
  if (sort === "hot") {
    const all = await prisma.communityScenario.findMany({
      where,
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    })
    const now = Date.now()
    const scored = all.map(s => {
      const ageHrs = (now - new Date(s.createdAt).getTime()) / 3600000
      const hotness = (s.likeCount * 3 + s.viewCount) / Math.pow(ageHrs + 2, 1.5)
      return { ...s, hotness }
    })
    scored.sort((a, b) => b.hotness - a.hotness)
    const total = scored.length
    const results = scored.slice((page - 1) * limit, page * limit)
    res.json({
      results,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
    return
  }

  const orderBy: Record<string, string> =
    sort === "popular" ? { likeCount: "desc" } :
    sort === "oldest" ? { createdAt: "asc" } :
    { createdAt: "desc" }

  const [total, scenarios] = await Promise.all([
    prisma.communityScenario.count({ where }),
    prisma.communityScenario.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: { id: true, name: true } },
      },
    }),
  ])

  res.json({
    results: scenarios,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
})

// Trending endpoint for dashboard widget (top 6 hot content)
publicRouter.get("/api/community/trending", async (_req: Request, res: Response) => {
  const all = await prisma.communityScenario.findMany({
    where: { published: true, visibility: "public" },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  })
  const now = Date.now()
  const scored = all.map(s => {
    const ageHrs = (now - new Date(s.createdAt).getTime()) / 3600000
    const hotness = (s.likeCount * 3 + s.viewCount) / Math.pow(ageHrs + 2, 1.5)
    return { ...s, hotness }
  })
  scored.sort((a, b) => b.hotness - a.hotness)
  res.json({ results: scored.slice(0, 6) })
})

publicRouter.get("/api/community/search", async (req: Request, res: Response) => {
  const q = (req.query.q as string || "").toLowerCase().trim()
  const type = req.query.type as string | undefined

  if (q.length < 2 && !type) {
    res.json({ results: [] })
    return
  }

  const where: Record<string, unknown> = { published: true, visibility: "public" }
  if (type && ["lesson", "terminal-lab", "lesson-lab", "multiple-choice"].includes(type)) {
    where.type = type
  }

  const scenarios = await prisma.communityScenario.findMany({
    where,
    orderBy: { viewCount: "desc" },
    take: 20,
    include: {
      user: { select: { id: true, name: true } },
    },
  })

  const results = q.length >= 2
    ? scenarios.filter(s =>
        s.title.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q)
      )
    : scenarios

  res.json({ results })
})

publicRouter.get("/api/community/user/:userId", async (req: Request, res: Response) => {
  const targetUserId = req.params.userId as string

  const scenarios = await prisma.communityScenario.findMany({
    where: { userId: targetUserId, published: true },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true } },
    },
  })

  res.json({ results: scenarios })
})

// ── PROTECTED ROUTES ──

protectedRouter.get("/api/community/my", async (req: Request, res: Response) => {
  const userId = req.userId!

  const scenarios = await prisma.communityScenario.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: {
      user: { select: { id: true, name: true } },
    },
  })

  res.json({ results: scenarios })
})

protectedRouter.get("/api/community/:id", async (req: Request, res: Response) => {
  const id = req.params.id as string
  const userId = req.userId!

  const scenario = await prisma.communityScenario.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true } },
      comments: {
        where: { parentId: null },
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, name: true } },
          replies: {
            orderBy: { createdAt: "asc" },
            include: {
              user: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  })

  if (!scenario) {
    res.status(404).json({ error: "Not found" })
    return
  }

  if (!scenario.published && scenario.userId !== userId) {
    res.status(404).json({ error: "Not found" })
    return
  }

  // Unique view tracking: 1 user = 1 view forever
  if (scenario.published) {
    const existing = await prisma.communityView.findUnique({
      where: { userId_scenarioId: { userId, scenarioId: id } },
    })
    if (!existing) {
      await prisma.communityView.create({
        data: { userId, scenarioId: id },
      })
      const updated = await prisma.communityScenario.update({
        where: { id },
        data: { viewCount: { increment: 1 } },
        select: { viewCount: true },
      })
      scenario.viewCount = updated.viewCount
    }
  }

  // Check if current user liked
  const liked = await prisma.communityLike.findUnique({
    where: { userId_scenarioId: { userId, scenarioId: id } },
  })

  res.json({ ...scenario, likedByMe: !!liked })
})

protectedRouter.post("/api/community", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { title, desc, instructions, type, config, tags, language, difficulty, visibility } = req.body

  const sanitizedTitle = sanitize(title)
  if (!sanitizedTitle) {
    res.status(400).json({ error: "Title is required" })
    return
  }

  const scenario = await prisma.communityScenario.create({
    data: {
      userId,
      title: sanitizedTitle,
      desc: sanitizeOptional(desc) || "",
      instructions: sanitizeOptional(instructions) || "",
      type: type || "lesson",
      config: config ? JSON.stringify(config) : "{}",
      tags: tags ? JSON.stringify(tags) : "[]",
      language: language || "id",
      difficulty: difficulty || "beginner",
      visibility: visibility || "public",
    },
  })

  res.json(scenario)
})

protectedRouter.put("/api/community/:id", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const existing = await prisma.communityScenario.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (existing.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  const { title, desc, instructions, type, config, tags, language, difficulty, visibility } = req.body

  const scenario = await prisma.communityScenario.update({
    where: { id },
    data: {
      ...(title !== undefined && { title: sanitize(title) }),
      ...(desc !== undefined && { desc: sanitizeOptional(desc) || "" }),
      ...(instructions !== undefined && { instructions: sanitizeOptional(instructions) || "" }),
      ...(type !== undefined && { type }),
      ...(config !== undefined && { config: JSON.stringify(config) }),
      ...(tags !== undefined && { tags: JSON.stringify(tags) }),
      ...(language !== undefined && { language }),
      ...(difficulty !== undefined && { difficulty }),
      ...(visibility !== undefined && { visibility }),
    },
  })

  res.json(scenario)
})

protectedRouter.delete("/api/community/:id", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const existing = await prisma.communityScenario.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (existing.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  await prisma.communityScenario.delete({ where: { id } })
  res.json({ success: true })
})

protectedRouter.post("/api/community/:id/publish", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const existing = await prisma.communityScenario.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (existing.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  const scenario = await prisma.communityScenario.update({
    where: { id },
    data: { published: !existing.published },
  })

  res.json(scenario)
})

// Like toggle: 1 user = 1 like
protectedRouter.post("/api/community/:id/like", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const existing = await prisma.communityScenario.findUnique({ where: { id } })
  if (!existing || !existing.published) {
    res.status(404).json({ error: "Not found" })
    return
  }

  const existingLike = await prisma.communityLike.findUnique({
    where: { userId_scenarioId: { userId, scenarioId: id } },
  })

  if (existingLike) {
    await prisma.communityLike.delete({ where: { id: existingLike.id } })
    await prisma.communityScenario.update({
      where: { id },
      data: { likeCount: { decrement: 1 } },
    })
    res.json({ liked: false, likeCount: Math.max(0, existing.likeCount - 1) })
  } else {
    await prisma.communityLike.create({ data: { userId, scenarioId: id } })
    const updated = await prisma.communityScenario.update({
      where: { id },
      data: { likeCount: { increment: 1 } },
    })
    res.json({ liked: true, likeCount: updated.likeCount })
  }
})

// AI Evaluation
protectedRouter.post("/api/community/:id/evaluate", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const scenario = await prisma.communityScenario.findUnique({ where: { id } })
  if (!scenario) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (scenario.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  const evaluation = await evaluateCommunityContent({
    title: scenario.title,
    desc: scenario.desc,
    instructions: scenario.instructions,
    type: scenario.type,
    difficulty: scenario.difficulty,
  })

  const updated = await prisma.communityScenario.update({
    where: { id },
    data: {
      aiScore: evaluation.score,
      aiEvaluated: true,
      xpReward: evaluation.score,
    },
  })

  res.json({ aiScore: evaluation.score, feedback: evaluation.feedback })
})

// ── AI generate full content ──
protectedRouter.post("/api/community/generate-content", async (req: Request, res: Response) => {
  const { prompt, difficulty, language } = req.body

  const sanitizedPrompt = sanitize(prompt)
  if (!sanitizedPrompt) {
    res.status(400).json({ error: "Prompt is required" })
    return
  }

  try {
    const result = await generateContent(sanitizedPrompt, difficulty, language)
    res.json(result)
  } catch {
    res.status(500).json({ error: "Gagal generate konten. Coba lagi." })
  }
})

// ── Init lab state from CLI commands ──
protectedRouter.post("/api/community/init-state", async (req: Request, res: Response) => {
  const { commands } = req.body

  if (!Array.isArray(commands)) {
    res.status(400).json({ error: "commands must be an array" })
    return
  }

  let state = defaultState()
  const outputs: string[] = []

  for (const cmd of commands) {
    if (!cmd.trim()) continue
    const result = executeCommand(cmd.trim(), state)
    state = result.state
    outputs.push(`$ ${cmd}\n${result.output}`)
  }

  // Extract files (only regular files, skip dirs)
  const files: Record<string, string> = {}
  for (const [path, entry] of Object.entries(state.files)) {
    if (entry.type === "file" && entry.content !== undefined) {
      files[path] = entry.content
    }
  }

  // Extract env vars
  const envVars: Record<string, string> = { ...state.environment }

  // Extract docker images
  const dockerImages: string[] = state.docker.images.map(
    i => `${i.repository}:${i.tag}`
  )

  res.json({
    files,
    envVars,
    dockerImages,
    output: outputs.join("\n"),
  })
})

export { publicRouter, protectedRouter }
