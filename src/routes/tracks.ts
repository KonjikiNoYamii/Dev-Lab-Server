import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

router.get("/api/tracks", async (req: Request, res: Response) => {
  const userId = req.userId!

  const tracks = await prisma.track.findMany({
    include: {
      modules: {
        include: {
          scenarios: {
            include: {
              progress: { where: { userId } },
            },
          },
        },
      },
    },
    orderBy: { order: "asc" },
  })

  const result = tracks.map((track) => {
    const total = track.modules.reduce((sum, m) => sum + m.scenarios.length, 0)
    const completed = track.modules.reduce(
      (sum, m) => sum + m.scenarios.filter((s) => s.progress[0]?.completed).length,
      0
    )
    return {
      id: track.id,
      slug: track.slug,
      name: track.name,
      desc: track.desc,
      icon: track.icon,
      totalScenarios: total,
      completedScenarios: completed,
    }
  })

  res.json(result)
})

router.get("/api/tracks/:slug", async (req: Request, res: Response) => {
  const userId = req.userId!
  const slug = req.params.slug as string

  const track = await prisma.track.findUnique({
    where: { slug },
    include: {
      modules: {
        include: {
          scenarios: {
            include: {
              progress: { where: { userId } },
            },
            orderBy: { order: "asc" },
          },
        },
        orderBy: { order: "asc" },
      },
    },
  })

  if (!track) {
    res.status(404).json({ error: "Track not found" })
    return
  }

  // Fetch in-progress lab sessions: started (stepIndex > 0) but not completed
  const inProgressSessions = await prisma.labSession.findMany({
    where: { userId, completed: false, stepIndex: { gt: 0 } },
    select: { scenarioId: true },
  })
  const inProgressSet = new Set(inProgressSessions.map(ls => ls.scenarioId))

  const modules = track.modules.map((m) => {
    const total = m.scenarios.length
    const completed = m.scenarios.filter((s) => s.progress[0]?.completed).length
    return {
      id: m.id,
      title: m.title,
      desc: m.desc,
      order: m.order,
      xpReward: m.xpReward,
      totalScenarios: total,
      completedScenarios: completed,
      scenarios: m.scenarios.map((s) => ({
        id: s.id,
        title: s.title,
        desc: s.desc,
        order: s.order,
        type: s.type,
        xpReward: s.xpReward,
        difficulty: (s as any).difficulty || 'beginner',
        completed: s.progress[0]?.completed ?? false,
        attempts: s.progress[0]?.attempts ?? 0,
        inProgress: inProgressSet.has(s.id),
      })),
    }
  })

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { placementDone: true, recommendedModule: true, placementAnswers: true },
  })

  res.json({
    id: track.id,
    slug: track.slug,
    name: track.name,
    desc: track.desc,
    icon: track.icon,
    modules,
    placement: {
      done: user?.placementDone ?? false,
      recommendedModule: user?.recommendedModule ?? 1,
      answers: user?.placementAnswers,
    },
  })
})

router.get("/api/scenarios/:id", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const scenario = await prisma.scenario.findUnique({
    where: { id },
    include: {
      progress: { where: { userId } },
      module: { select: { track: { select: { slug: true } } } },
    },
  })

  if (!scenario) {
    res.status(404).json({ error: "Not found" })
    return
  }

  res.json({
    id: scenario.id,
    title: scenario.title,
    desc: scenario.desc,
    instructions: scenario.instructions,
    type: scenario.type,
    config: JSON.parse(scenario.config),
    xpReward: scenario.xpReward,
    completed: scenario.progress[0]?.completed ?? false,
    trackSlug: scenario.module.track.slug,
  })
})

export default router
