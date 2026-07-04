import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

router.get("/api/leaderboard", async (req: Request, res: Response) => {
  const userId = req.userId!

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      avatar: true,
      progress: {
        where: { completed: true },
        select: { scenario: { select: { xpReward: true } } },
      },
    },
  })

  const entries = users.map(u => ({
    userId: u.id,
    name: u.name,
    avatar: u.avatar,
    xp: u.progress.reduce((s, p) => s + p.scenario.xpReward, 0),
    completed: u.progress.length,
  }))

  entries.sort((a, b) => b.xp - a.xp || b.completed - a.completed)

  const rank = entries.findIndex(e => e.userId === userId) + 1
  const top10 = entries.slice(0, 10)
  const currentUser = entries.find(e => e.userId === userId)

  res.json({ top10, currentUser, rank, total: entries.length })
})

router.get("/api/leaderboard/:trackSlug", async (req: Request, res: Response) => {
  const userId = req.userId!
  const trackSlug = req.params.trackSlug as string

  const track = await prisma.track.findUnique({
    where: { slug: trackSlug },
    include: {
      modules: {
        include: {
          scenarios: { select: { id: true, xpReward: true } },
        },
      },
    },
  })

  if (!track) { res.status(404).json({ error: "Track not found" }); return }

  const scenarioIds: string[] = []
  for (const m of track.modules) {
    for (const s of m.scenarios) scenarioIds.push(s.id)
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      avatar: true,
      progress: {
        where: { completed: true, scenarioId: { in: scenarioIds } },
        select: { scenario: { select: { xpReward: true } } },
      },
    },
  })

  const entries = users.map(u => ({
    userId: u.id,
    name: u.name,
    avatar: u.avatar,
    xp: u.progress.reduce((s, p) => s + p.scenario.xpReward, 0),
    completed: u.progress.length,
  }))

  entries.sort((a, b) => b.xp - a.xp || b.completed - a.completed)

  const rank = entries.findIndex(e => e.userId === userId) + 1
  const top10 = entries.slice(0, 10)
  const currentUser = entries.find(e => e.userId === userId)

  res.json({ top10, currentUser, rank, total: entries.length })
})

export default router
