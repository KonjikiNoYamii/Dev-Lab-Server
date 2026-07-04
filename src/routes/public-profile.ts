import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

router.get("/api/profile/:userId", async (req: Request, res: Response) => {
  const userId = req.params.userId as string

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, avatar: true, title: true, openToWork: true },
  })
  if (!user) {
    res.status(404).json({ error: "User not found" })
    return
  }

  const [xpResult, completedCount, badges, recentActivity, communityCount, credentials] = await Promise.all([
    prisma.xpEvent.aggregate({ where: { userId }, _sum: { amount: true } }),
    prisma.userProgress.count({ where: { userId, completed: true } }),
    prisma.badge.findMany({ where: { userId, unlocked: true } }),
    prisma.xpEvent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.communityScenario.count({ where: { userId, published: true } }),
    prisma.skillCredential.findMany({
      where: { userId },
      orderBy: { issuedAt: "desc" },
    }),
  ])

  const totalXp = xpResult._sum?.amount ?? 0
  const level = Math.floor(totalXp / 500) + 1

  // Calculate track progress
  const tracks = await prisma.track.findMany({
    include: {
      modules: {
        include: {
          scenarios: {
            include: {
              progress: {
                where: { userId, completed: true },
                select: { score: true },
              },
            },
          },
        },
      },
    },
  })

  const trackProgress = tracks.map(t => {
    const total = t.modules.reduce((s, m) => s + m.scenarios.length, 0)
    const done = t.modules.reduce((s, m) => s + m.scenarios.filter(sc => sc.progress.length > 0).length, 0)
    const scores = t.modules.flatMap(m => m.scenarios.flatMap(sc => sc.progress.map(p => p.score).filter(Boolean)))
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a: number, b: any) => a + b, 0) / scores.length) : 0
    return {
      slug: t.slug,
      name: t.name,
      icon: t.icon,
      completed: done,
      total,
      avgScore,
    }
  })

  res.json({
    name: user.name,
    avatar: user.avatar,
    title: user.title,
    openToWork: user.openToWork,
    totalXp,
    level,
    completedCount,
    badges,
    recentActivity,
    communityCount,
    credentials,
    trackProgress,
  })
})

export default router
