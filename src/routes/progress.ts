import { Router, Request, Response } from "express"
import crypto from "crypto"
import { prisma } from "../db.js"
import { rewardXpAndProgressQuests } from "./questHelper.js"
import { sendEmail, buildEmailHtml } from "../email.js"

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173"

const CREDENTIAL_SECRET = process.env.CREDENTIAL_SECRET
if (!CREDENTIAL_SECRET) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("CREDENTIAL_SECRET environment variable is required in production")
  }
  console.warn("[progress] WARNING: CREDENTIAL_SECRET not set — using insecure fallback for development only")
}
const CRED_SECRET = CREDENTIAL_SECRET || "devlab-cred-dev-fallback"

function signData(data: string): string {
  return crypto.createHmac("sha256", CRED_SECRET).update(data).digest("hex")
}

function getCredentialLevel(score: number): string {
  if (score >= 90) return "platinum"
  if (score >= 75) return "gold"
  if (score >= 60) return "silver"
  return "bronze"
}

const router = Router()

router.get("/api/progress/activity", async (req: Request, res: Response) => {
  const userId = req.userId!
  const recent = await prisma.userProgress.findMany({
    where: { userId, completed: true, completedAt: { not: null } },
    orderBy: { completedAt: "desc" },
    take: 10,
    include: {
      scenario: { select: { id: true, title: true, type: true, xpReward: true } },
    },
  })
  const now = Date.now()
  const activities = recent.map((p) => {
    const diff = now - (p.completedAt?.getTime() || now)
    const mins = Math.floor(diff / 60000)
    const hrs = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    let meta = ""
    if (mins < 1) meta = "Baru saja"
    else if (mins < 60) meta = `${mins} menit lalu`
    else if (hrs < 24) meta = `${hrs} jam lalu`
    else meta = `${days} hari lalu`
    return { title: p.scenario.title, type: p.scenario.type, xp: p.scenario.xpReward, meta, scenarioId: p.scenario.id }
  })
  res.json(activities)
})

router.post("/api/progress", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { scenarioId, score } = req.body

  const existing = await prisma.userProgress.findUnique({
    where: { userId_scenarioId: { userId, scenarioId } },
  })

  if (existing?.completed) {
    res.json({ message: "Already completed" })
    return
  }

  const scenario = await prisma.scenario.findUnique({
    where: { id: scenarioId },
    select: { title: true, type: true, xpReward: true },
  })

  if (!scenario) {
    res.status(404).json({ error: "Scenario not found" })
    return
  }

  const xpReward = scenario.xpReward || 0
  const scoreVal = typeof score === 'number' && score >= 0 && score <= 100 ? score : null

  if (existing) {
    await prisma.userProgress.update({
      where: { id: existing.id },
      data: { completed: true, completedAt: new Date(), attempts: existing.attempts + 1, score: scoreVal ?? existing.score },
    })
  } else {
    await prisma.userProgress.create({
      data: { userId, scenarioId, completed: true, completedAt: new Date(), attempts: 1, score: scoreVal },
    })
  }

  // Trigger shared reward and quest progress helper
  await rewardXpAndProgressQuests(
    userId,
    xpReward,
    "scenario",
    scenario.title,
    scenarioId,
    scenario.type
  )

  // Check if this completion finishes the entire track, and if so auto-issue credential
  const scWithModule = await prisma.scenario.findUnique({
    where: { id: scenarioId },
    select: { module: { select: { trackId: true } } },
  })
  if (scWithModule) {
    const trackId = scWithModule.module.trackId
    const totalScenarios = await prisma.scenario.count({
      where: { module: { trackId } },
    })
    const completedCount = await prisma.userProgress.count({
      where: { userId, completed: true, scenario: { module: { trackId } } },
    })
    if (totalScenarios > 0 && completedCount >= totalScenarios) {
      // All scenarios completed — auto-issue credential
      const track = await prisma.track.findUnique({ where: { id: trackId } })
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } })
      if (track && user) {
        const modules = await prisma.module.findMany({
          where: { trackId },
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
        })
        let totalScore = 0
        let scoredScenarios = 0
        for (const mod of modules) {
          for (const sc of mod.scenarios) {
            scoredScenarios++
            if (sc.progress.length > 0 && sc.progress[0].score !== null) {
              totalScore += sc.progress[0].score
            } else if (sc.progress.length > 0) {
              totalScore += 100
            }
          }
        }
        const masteryScore = scoredScenarios > 0 ? Math.round(totalScore / scoredScenarios) : 100
        const level = getCredentialLevel(masteryScore)
        const credentialData = JSON.stringify({
          userId,
          userName: user.name,
          trackSlug: track.slug,
          trackName: track.name,
          score: masteryScore,
          level,
          issuedAt: new Date().toISOString(),
        })
        const signature = signData(credentialData)
        const signedData = JSON.stringify({ data: credentialData, signature })
        await prisma.skillCredential.upsert({
          where: { userId_trackSlug: { userId, trackSlug: track.slug } },
          update: { trackName: track.name, score: masteryScore, level, signedData, issuedAt: new Date() },
          create: { userId, trackSlug: track.slug, trackName: track.name, score: masteryScore, level, signedData },
        })
        // Email notification
        if (user.email) {
          const levelLabel = level.charAt(0).toUpperCase() + level.slice(1)
          sendEmail(
            user.email,
            `Selamat! Anda meraih sertifikat ${track.name} — Level ${levelLabel}`,
            buildEmailHtml(
              `Sertifikat ${track.name} — ${levelLabel}`,
              `Halo <strong>${user.name}</strong>,<br><br>` +
              `Selamat! Anda telah menyelesaikan seluruh materi di track <strong>${track.name}</strong> dengan skor <strong>${masteryScore}/100</strong> (Level ${levelLabel}).<br><br>` +
              `Sertifikat ini ditandatangani secara kriptografis dan dapat diverifikasi kapan saja.<br><br>` +
              `Skill Credential Anda sudah tersimpan di profil.`,
              `Lihat Sertifikat`,
              `${FRONTEND_URL}/profile`,
            ),
          ).catch(e => console.error('[email] Failed to send credential email:', e))
        }
      }
    }
  }

  res.json({ success: true, xpReward })
})

router.get("/api/streak", async (req: Request, res: Response) => {
  const userId = req.userId!

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { freezeTokens: true, lastFrozenAt: true },
  })

  const activities = await prisma.dailyActivity.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    select: { date: true },
  })

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let streak = 0
  let currentStreak = 0
  let frozenUsed = 0

  const dates = activities.map(a => {
    const d = new Date(a.date)
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  })

  const uniqueDates = [...new Set(dates)].sort((a, b) => b - a)

  if (uniqueDates.length > 0) {
    const diffFromToday = Math.floor((today.getTime() - uniqueDates[0]) / 86400000)
    const gap = diffFromToday - 1

    if (gap > 0) {
      const lastFrozenAt = user?.lastFrozenAt
      const frozenToday = lastFrozenAt ? Math.floor((today.getTime() - new Date(lastFrozenAt).getTime()) / 86400000) === 0 : false
      if (!frozenToday && (user?.freezeTokens ?? 0) >= gap) {
        frozenUsed = gap
        await prisma.user.update({
          where: { id: userId },
          data: {
            freezeTokens: { decrement: gap },
            lastFrozenAt: today,
          },
        })
      }
    }

    const effectiveGap = diffFromToday - frozenUsed
    if (effectiveGap <= 1) {
      currentStreak = 1
      for (let i = 1; i < uniqueDates.length; i++) {
        const diff = Math.floor((uniqueDates[i - 1] - uniqueDates[i]) / 86400000)
        if (diff === 1) currentStreak++
        else break
      }
    }
  }

  if (uniqueDates.length > 0) {
    let maxStreak = 1
    let tempStreak = 1
    for (let i = 1; i < uniqueDates.length; i++) {
      const diff = Math.floor((uniqueDates[i - 1] - uniqueDates[i]) / 86400000)
      if (diff === 1) { tempStreak++; maxStreak = Math.max(maxStreak, tempStreak) }
      else tempStreak = 1
    }
    streak = Math.max(currentStreak, maxStreak)
  }

  const todayActive = uniqueDates.length > 0 && Math.floor((today.getTime() - uniqueDates[0]) / 86400000) === 0

  res.json({
    currentStreak,
    longestStreak: streak,
    todayActive,
    totalDays: uniqueDates.length,
    freezeTokens: user?.freezeTokens ?? 0,
    frozenUsed,
  })
})

router.post("/api/streak/buy-freeze", async (req: Request, res: Response) => {
  const userId = req.userId!
  const COST = 200

  const xpResult = await prisma.xpEvent.aggregate({
    where: { userId },
    _sum: { amount: true },
  })
  const totalXp = xpResult._sum?.amount ?? 0

  if (totalXp < COST) {
    res.status(400).json({ error: `Minimal ${COST} XP untuk membeli freeze` })
    return
  }

  await prisma.$transaction([
    prisma.xpEvent.create({
      data: { userId, amount: -COST, source: "purchase", label: "Beli streak freeze" },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { freezeTokens: { increment: 1 } },
    }),
  ])

  const updated = await prisma.user.findUnique({
    where: { id: userId },
    select: { freezeTokens: true },
  })

  res.json({ freezeTokens: updated?.freezeTokens ?? 0, cost: COST })
})

export default router
