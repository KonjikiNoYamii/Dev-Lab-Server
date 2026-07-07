import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import crypto from "crypto"
import { sanitize } from "../sanitize.js"

const router = Router()

// ── SSE real-time event system ──
const sseClients = new Map<string, Set<Response>>()

function sseSend(campaignId: string, event: string, data: unknown) {
  const clients = sseClients.get(campaignId)
  if (!clients) return
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const res of clients) {
    res.write(payload)
  }
}

// Create new exam campaign (recruiter)
router.post("/api/exams", async (req: Request, res: Response) => {
  const creatorId = req.userId!
  const { title, scenarioIds } = req.body

  const sanitizedTitle = sanitize(title)
  if (!sanitizedTitle) {
    res.status(400).json({ error: "Judul ujian wajib diisi" })
    return
  }

  if (!Array.isArray(scenarioIds) || scenarioIds.length === 0) {
    res.status(400).json({ error: "Harus memilih minimal 1 skenario ujian" })
    return
  }

  // Generate random token for invite link
  const token = crypto.randomBytes(8).toString("hex")

  const campaign = await prisma.examCampaign.create({
    data: {
      title: sanitizedTitle,
      token,
      creatorId,
      scenarioIds: JSON.stringify(scenarioIds),
    },
  })

  res.json(campaign)
})

// Get campaigns created by recruiter
router.get("/api/exams/my-campaigns", async (req: Request, res: Response) => {
  const creatorId = req.userId!
  const campaigns = await prisma.examCampaign.findMany({
    where: { creatorId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { candidates: true } },
    },
  })
  res.json(campaigns)
})

// View campaign details from token invite link (public metadata)
router.get("/api/exams/campaign/:token", async (req: Request, res: Response) => {
  const token = req.params.token as string
  const campaign = await prisma.examCampaign.findUnique({
    where: { token },
  })

  if (!campaign) {
    res.status(404).json({ error: "Ujian rekrutmen tidak ditemukan" })
    return
  }

  const creator = await prisma.user.findUnique({
    where: { id: campaign.creatorId },
    select: { name: true, email: true },
  })

  // Parse scenario IDs to send back meta info
  let ids: string[] = []
  try {
    ids = JSON.parse(campaign.scenarioIds)
  } catch {}

  const scenarios = await prisma.communityScenario.findMany({
    where: { id: { in: ids } },
    select: { id: true, title: true, type: true, difficulty: true },
  })

  res.json({
    id: campaign.id,
    title: campaign.title,
    active: campaign.active,
    creator,
    scenarios,
    createdAt: campaign.createdAt,
  })
})

// Enroll candidate in exam campaign
router.post("/api/exams/campaign/:token/enroll", async (req: Request, res: Response) => {
  const candidateId = req.userId!
  const token = req.params.token as string

  const campaign = await prisma.examCampaign.findUnique({ where: { token } })
  if (!campaign) {
    res.status(404).json({ error: "Ujian rekrutmen tidak ditemukan" })
    return
  }

  if (!campaign.active) {
    res.status(400).json({ error: "Sesi ujian rekrutmen sudah dinonaktifkan" })
    return
  }

  // Check if candidate is already enrolled
  let candidate = await prisma.examCampaignCandidate.findUnique({
    where: { campaignId_candidateId: { campaignId: campaign.id, candidateId } },
  })

  if (!candidate) {
    candidate = await prisma.examCampaignCandidate.create({
      data: {
        campaignId: campaign.id,
        candidateId,
        status: "in_progress",
        startedAt: new Date(),
      },
    })
  }

  // Auto-assign each scenario to the candidate as CommunityAssignment records
  let scenarioIds: string[] = []
  try {
    scenarioIds = JSON.parse(campaign.scenarioIds)
  } catch {}

  const assignmentIds: string[] = []
  for (const scenarioId of scenarioIds) {
    const existing = await prisma.communityAssignment.findUnique({
      where: { scenarioId_userId: { scenarioId, userId: candidateId } },
    })
    let asgn = existing
    if (!asgn) {
      asgn = await prisma.communityAssignment.create({
        data: {
          scenarioId,
          creatorId: campaign.creatorId,
          userId: candidateId,
          status: "pending",
        },
      })
    }
    assignmentIds.push(asgn.id)
  }

  res.json({ success: true, candidateId: candidate.id, assignmentIds })
})

// Get specific exam candidate session details
router.get("/api/exams/session/:candidateId", async (req: Request, res: Response) => {
  const candidateId = req.params.candidateId as string
  const userId = req.userId!

  const candidate = await prisma.examCampaignCandidate.findUnique({
    where: { id: candidateId },
    include: {
      campaign: true,
    },
  })

  if (!candidate) {
    res.status(404).json({ error: "Sesi ujian tidak ditemukan" })
    return
  }

  if (candidate.candidateId !== userId) {
    res.status(403).json({ error: "Akses ditolak" })
    return
  }

  let ids: string[] = []
  try {
    ids = JSON.parse(candidate.campaign.scenarioIds)
  } catch {}

  const scenarios = await prisma.communityScenario.findMany({
    where: { id: { in: ids } },
    select: { id: true, title: true, desc: true, instructions: true, type: true, difficulty: true, config: true, tags: true, language: true, visibility: true, published: true },
  })

  // Parse config string to object for easier frontend consumption
  const orderedScenarios = ids.map(sid => {
    const s = scenarios.find(s => s.id === sid)
    if (!s) return null
    let parsedConfig = {}
    try { parsedConfig = JSON.parse(s.config || '{}') } catch {}
    return { ...s, config: parsedConfig }
  }).filter(Boolean)

  // Fetch the assignment IDs for this candidate per scenario
  const assignments = await prisma.communityAssignment.findMany({
    where: { scenarioId: { in: ids }, userId },
    select: { id: true, scenarioId: true },
  })
  const assignmentIdMap: Record<string, string> = {}
  for (const asgn of assignments) {
    assignmentIdMap[asgn.scenarioId] = asgn.id
  }

  res.json({
    candidate,
    campaign: candidate.campaign,
    scenarios: orderedScenarios,
    assignmentIdMap,
  })
})

// Record tab switches (anti-cheat focus loss)
router.patch("/api/exams/session/:candidateId/tab-lost", async (req: Request, res: Response) => {
  const candidateId = req.params.candidateId as string
  const userId = req.userId!

  const session = await prisma.examCampaignCandidate.findUnique({
    where: { id: candidateId },
  })

  if (!session) {
    res.status(404).json({ error: "Sesi ujian tidak ditemukan" })
    return
  }

  if (session.candidateId !== userId) {
    res.status(403).json({ error: "Akses ditolak" })
    return
  }

  const updated = await prisma.examCampaignCandidate.update({
    where: { id: candidateId },
    data: {
      focusLossCount: session.focusLossCount + 1,
    },
  })

  res.json({ success: true, focusLossCount: updated.focusLossCount })
})

// Submit exam answers & logs
router.post("/api/exams/session/:candidateId/submit", async (req: Request, res: Response) => {
  const candidateId = req.params.candidateId as string
  const userId = req.userId!
  const { answers, logs } = req.body

  const session = await prisma.examCampaignCandidate.findUnique({
    where: { id: candidateId },
    include: { campaign: { select: { scenarioIds: true } } },
  })

  if (!session) {
    res.status(404).json({ error: "Sesi ujian tidak ditemukan" })
    return
  }

  if (session.candidateId !== userId) {
    res.status(403).json({ error: "Akses ditolak" })
    return
  }

  // Calculate actual score from community assignment records (server-side)
  let scenarioIds: string[] = []
  try { scenarioIds = JSON.parse(session.campaign.scenarioIds) } catch {}
  const assignments = await prisma.communityAssignment.findMany({
    where: { scenarioId: { in: scenarioIds }, userId, score: { not: null } },
    select: { score: true, maxScore: true },
  })
  const totalScore = assignments.reduce((sum, a) => sum + (a.score || 0), 0)
  const realScore = assignments.length > 0 ? Math.round(totalScore / assignments.length) : 0
  const realMax = assignments.length > 0 ? 100 : 0

  const updated = await prisma.examCampaignCandidate.update({
    where: { id: candidateId },
    data: {
      status: "completed",
      score: realScore,
      maxScore: realMax,
      answers: JSON.stringify(answers || []),
      logs: JSON.stringify(logs || []),
      completedAt: new Date(),
    },
    include: {
      candidate: { select: { id: true, name: true, email: true, avatar: true } },
    },
  })

  // Notify SSE clients
  sseSend(session.campaignId, "candidate-submitted", updated)

  res.json({ success: true, updated })
})

// Get campaign results (scorecard list for recruiters)
router.get("/api/exams/campaign/:id/results", async (req: Request, res: Response) => {
  const creatorId = req.userId!
  const campaignId = req.params.id as string

  const campaign = await prisma.examCampaign.findUnique({
    where: { id: campaignId },
  })

  if (!campaign) {
    res.status(404).json({ error: "Ujian tidak ditemukan" })
    return
  }

  if (campaign.creatorId !== creatorId) {
    res.status(403).json({ error: "Akses ditolak" })
    return
  }

  const results = await prisma.examCampaignCandidate.findMany({
    where: { campaignId },
    orderBy: { score: "desc" },
    include: {
      candidate: { select: { id: true, name: true, email: true, avatar: true } },
    },
  })

  res.json(results)
})

// ── SSE endpoint for real-time recruitment updates ──
router.get("/api/exams/events/:campaignId", async (req: Request, res: Response) => {
  const campaignId = req.params.campaignId as string
  const userId = req.userId!

  const campaign = await prisma.examCampaign.findUnique({ where: { id: campaignId } })
  if (!campaign || campaign.creatorId !== userId) {
    res.status(403).json({ error: "Akses ditolak" })
    return
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  })

  res.write(`event: connected\ndata: {}\n\n`)

  if (!sseClients.has(campaignId)) {
    sseClients.set(campaignId, new Set())
  }
  sseClients.get(campaignId)!.add(res)

  req.on("close", () => {
    const clients = sseClients.get(campaignId)
    if (clients) {
      clients.delete(res)
      if (clients.size === 0) sseClients.delete(campaignId)
    }
  })
})

export default router
