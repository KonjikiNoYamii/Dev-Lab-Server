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
  // Track-specific badges from Fondasi Pemrograman curriculum plan
  first_hello_world: { label: "Halo, Dunia!", desc: "Menjalankan program pertama di terminal", icon: "terminal" },
  git_initiate: { label: "Git Initiate", desc: "Push commit pertama menggunakan Git", icon: "git-branch" },
  bug_hunter: { label: "Pemburu Bug", desc: "Berhasil memperbaiki bug dengan skor sempurna", icon: "bug" },
  oop_architect: { label: "Arsitek OOP", desc: "Menyelesaikan proyek OOP pertama", icon: "layers" },
  first_api_call: { label: "Panggilan Pertama", desc: "Berhasil mengambil data dari API publik", icon: "globe" },
  checkpoint_passed: { label: "Lolos Checkpoint", desc: "Lulus ujian checkpoint dengan skor tinggi", icon: "check-circle" },
  fundamental_graduate: { label: "Lulusan Fondasi", desc: "Menyelesaikan seluruh track Fondasi Pemrograman", icon: "graduation-cap" },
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

async function getScenarioId(trackSlug: string, moduleOrder: number, scenarioOrder: number): Promise<string | null> {
  const mod = await prisma.module.findFirst({
    where: { track: { slug: trackSlug }, order: moduleOrder },
    include: { scenarios: { orderBy: { order: "asc" }, skip: scenarioOrder - 1, take: 1, select: { id: true } } },
  })
  return mod?.scenarios[0]?.id ?? null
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
    // ── Fondasi Pemrograman track badges ──
    case "first_hello_world": {
      const id1 = await getScenarioId("fundamentals", 1, 1)
      if (!id1) return false
      const p = await prisma.userProgress.findUnique({
        where: { userId_scenarioId: { userId, scenarioId: id1 } },
      })
      return p?.completed === true
    }
    case "git_initiate": {
      const id2 = await getScenarioId("fundamentals", 3, 1)
      if (!id2) return false
      const p = await prisma.userProgress.findUnique({
        where: { userId_scenarioId: { userId, scenarioId: id2 } },
      })
      return p?.completed === true
    }
    case "bug_hunter": {
      // Scenario 8.4 (order 4 in modul 8 "Debugging & Error Handling") — try/except lesson
      const id3 = await getScenarioId("fundamentals", 8, 4)
      if (!id3) return false
      const p = await prisma.userProgress.findUnique({
        where: { userId_scenarioId: { userId, scenarioId: id3 } },
      })
      return p?.completed === true && (p.score ?? 0) >= 100
    }
    case "oop_architect": {
      // Complete any scenario in Modul 10 (OOP Dasar) — first scenario is order 1
      const mod10 = await prisma.module.findFirst({
        where: { track: { slug: "fundamentals" }, order: 10 },
        include: { scenarios: { select: { id: true }, orderBy: { order: "asc" } } },
      })
      if (!mod10 || mod10.scenarios.length === 0) return false
      const ids = mod10.scenarios.map(s => s.id)
      const completed = await prisma.userProgress.count({
        where: { userId, scenarioId: { in: ids }, completed: true },
      })
      return completed > 0
    }
    case "first_api_call": {
      // Complete any scenario in Modul 11 (File I/O & Data Eksternal)
      const mod11 = await prisma.module.findFirst({
        where: { track: { slug: "fundamentals" }, order: 11 },
        include: { scenarios: { select: { id: true }, orderBy: { order: "asc" } } },
      })
      if (!mod11 || mod11.scenarios.length === 0) return false
      const ids = mod11.scenarios.map(s => s.id)
      const completed = await prisma.userProgress.count({
        where: { userId, scenarioId: { in: ids }, completed: true },
      })
      return completed > 0
    }
    case "checkpoint_passed": {
      // Scenario 12.4 (order 4 in modul 12) — exam-type scenario with score >= 70
      const id4 = await getScenarioId("fundamentals", 12, 4)
      if (!id4) return false
      const p = await prisma.userProgress.findUnique({
        where: { userId_scenarioId: { userId, scenarioId: id4 } },
      })
      return p?.completed === true && (p.score ?? 0) >= 70
    }
    case "fundamental_graduate": {
      // Complete 100% of fundamentals track (same as all_fundamentals logic)
      const modules = await prisma.module.findMany({
        where: { track: { slug: "fundamentals" } },
        include: { scenarios: { select: { id: true } } },
      })
      const allIds = modules.flatMap(m => m.scenarios.map(s => s.id))
      if (allIds.length === 0) return false
      const completed = await prisma.userProgress.count({
        where: { userId, scenarioId: { in: allIds }, completed: true },
      })
      return completed >= allIds.length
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
