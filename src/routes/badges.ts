import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

const BADGE_DEFS: Record<string, { label: string; desc: string; icon: string }> = {
  first_complete: { label: "First Complete", desc: "Complete your first scenario", icon: "🎯" },
  streak_3: { label: "Streak 3", desc: "Maintain a 3-day streak", icon: "🔥" },
  streak_7: { label: "Streak 7", desc: "Maintain a 7-day streak", icon: "🔥" },
  xp_100: { label: "XP 100", desc: "Earn 100 XP", icon: "⭐" },
  xp_500: { label: "XP 500", desc: "Earn 500 XP", icon: "⭐" },
  xp_1000: { label: "XP 1000", desc: "Earn 1000 XP", icon: "⭐" },
  all_fundamentals: { label: "All Fundamentals", desc: "Complete all fundamentals scenarios", icon: "🏆" },
  all_devops: { label: "All DevOps", desc: "Complete all devops scenarios", icon: "🏆" },
}

async function checkAndUnlockBadge(userId: string, slug: string): Promise<boolean> {
  const existing = await prisma.badge.findUnique({
    where: { userId_slug: { userId, slug } },
  })
  if (existing?.unlocked) return true

  const unlocked = await checkCondition(userId, slug)
  if (unlocked) {
    await prisma.badge.upsert({
      where: { userId_slug: { userId, slug } },
      update: { unlocked: true, unlockedAt: new Date() },
      create: {
        userId,
        slug,
        label: BADGE_DEFS[slug]?.label ?? slug,
        desc: BADGE_DEFS[slug]?.desc ?? "",
        icon: BADGE_DEFS[slug]?.icon ?? "",
        unlocked: true,
        unlockedAt: new Date(),
      },
    })
    return true
  }
  return false
}

async function checkCondition(userId: string, slug: string): Promise<boolean> {
  switch (slug) {
    case "first_complete": {
      const count = await prisma.userProgress.count({ where: { userId, completed: true } })
      return count > 0
    }
    case "streak_3":
    case "streak_7": {
      const activities = await prisma.dailyActivity.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        select: { date: true },
      })
      const uniqueDates = [...new Set(activities.map(a => {
        const d = new Date(a.date)
        d.setHours(0, 0, 0, 0)
        return d.getTime()
      }))].sort((a, b) => b - a)

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const diffFromToday = Math.floor((today.getTime() - (uniqueDates[0] ?? 0)) / 86400000)
      if (diffFromToday > 1) return false

      let streak = 1
      for (let i = 1; i < uniqueDates.length; i++) {
        const diff = Math.floor((uniqueDates[i - 1] - uniqueDates[i]) / 86400000)
        if (diff === 1) streak++
        else break
      }
      const target = slug === "streak_3" ? 3 : 7
      return streak >= target
    }
    case "xp_100":
    case "xp_500":
    case "xp_1000": {
      const result = await prisma.xpEvent.aggregate({
        where: { userId },
        _sum: { amount: true },
      })
      const total = result._sum.amount ?? 0
      const target = slug === "xp_100" ? 100 : slug === "xp_500" ? 500 : 1000
      return total >= target
    }
    case "all_fundamentals": {
      const modules = await prisma.module.findMany({
        where: { track: { slug: "fundamentals" } },
        include: {
          scenarios: { select: { id: true } },
        },
      })
      const allIds = modules.flatMap(m => m.scenarios.map(s => s.id))
      if (allIds.length === 0) return false
      const completed = await prisma.userProgress.count({
        where: { userId, scenarioId: { in: allIds }, completed: true },
      })
      return completed >= allIds.length
    }
    case "all_devops": {
      const modules = await prisma.module.findMany({
        where: { track: { slug: "devops" } },
        include: {
          scenarios: { select: { id: true } },
        },
      })
      const allIds = modules.flatMap(m => m.scenarios.map(s => s.id))
      if (allIds.length === 0) return false
      const completed = await prisma.userProgress.count({
        where: { userId, scenarioId: { in: allIds }, completed: true },
      })
      // Require 50%+ completion for devops
      return completed >= Math.ceil(allIds.length / 2)
    }
    default:
      return false
  }
}

router.get("/api/badges", async (req: Request, res: Response) => {
  const userId = req.userId!

  const results = await Promise.all(
    Object.keys(BADGE_DEFS).map(async (slug) => {
      const unlocked = await checkAndUnlockBadge(userId, slug)
      const existing = await prisma.badge.findUnique({
        where: { userId_slug: { userId, slug } },
      })
      return {
        slug,
        label: BADGE_DEFS[slug].label,
        desc: BADGE_DEFS[slug].desc,
        icon: BADGE_DEFS[slug].icon,
        unlocked,
        unlockedAt: existing?.unlockedAt ?? null,
      }
    })
  )

  res.json(results)
})

router.post("/api/badges/:slug/unlock", async (req: Request, res: Response) => {
  const userId = req.userId!
  const slug = req.params.slug as string

  if (!BADGE_DEFS[slug]) {
    res.status(400).json({ error: "Unknown badge slug" })
    return
  }

  const badge = await prisma.badge.upsert({
    where: { userId_slug: { userId, slug } },
    update: { unlocked: true, unlockedAt: new Date() },
    create: {
      userId,
      slug,
      label: BADGE_DEFS[slug].label,
      desc: BADGE_DEFS[slug].desc,
      icon: BADGE_DEFS[slug].icon,
      unlocked: true,
      unlockedAt: new Date(),
    },
  })

  res.json(badge)
})

export default router
