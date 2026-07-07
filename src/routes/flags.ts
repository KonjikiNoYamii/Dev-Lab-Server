import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { sanitize } from "../sanitize.js"

const router = Router()

// Report/flag a community scenario
router.post("/api/community/:id/flag", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string
  const { reason } = req.body

  const sanitizedReason = sanitize(reason)
  if (!sanitizedReason) {
    res.status(400).json({ error: "Reason is required" })
    return
  }

  const scenario = await prisma.communityScenario.findUnique({ where: { id } })
  if (!scenario || !scenario.published) {
    res.status(404).json({ error: "Scenario not found" })
    return
  }

  // Check if user already flagged
  const existing = await prisma.contentFlag.findFirst({
    where: { scenarioId: id, userId },
  })
  if (existing) {
    res.status(400).json({ error: "You already flagged this content" })
    return
  }

  await prisma.contentFlag.create({
    data: { scenarioId: id, userId, reason: sanitizedReason },
  })

  // Update flags count
  const flagsCount = await prisma.contentFlag.count({
    where: { scenarioId: id, resolved: false },
  })
  await prisma.communityScenario.update({
    where: { id },
    data: { flagsCount },
  })

  // Auto-demote content if flagged by 3+ different users
  if (flagsCount >= 3) {
    await prisma.communityScenario.update({
      where: { id },
      data: { published: false, qualityScore: { decrement: 25 } },
    })
    res.json({ flagged: true, autoDemoted: true, flagsCount })
  } else {
    res.json({ flagged: true, autoDemoted: false, flagsCount })
  }
})

// Get flag status for a scenario (for the flag button UI)
router.get("/api/community/:id/flag-status", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const [flag, totalFlags] = await Promise.all([
    prisma.contentFlag.findFirst({ where: { scenarioId: id, userId } }),
    prisma.contentFlag.count({ where: { scenarioId: id, resolved: false } }),
  ])

  res.json({ flaggedByMe: !!flag, flagsCount: totalFlags })
})

// ── Compute quality score (called during AI evaluation) ──
router.post("/api/community/:id/quality-score", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const scenario = await prisma.communityScenario.findUnique({ where: { id } })
  if (!scenario || scenario.userId !== userId) {
    res.status(404).json({ error: "Not found or not authorized" })
    return
  }

  // Quality score = AI score (0-500) mapped to 0-100 + community engagement bonus
  const aiScoreNormalized = Math.min(100, Math.round((scenario.aiScore / 500) * 100))
  const likeBonus = Math.min(15, scenario.likeCount * 3)
  const viewBonus = Math.min(10, Math.floor(scenario.viewCount / 10))
  const flagPenalty = scenario.flagsCount * 20

  const qualityScore = Math.max(0, Math.min(100, aiScoreNormalized + likeBonus + viewBonus - flagPenalty))

  await prisma.communityScenario.update({
    where: { id },
    data: { qualityScore },
  })

  res.json({ qualityScore, factors: { aiScoreNormalized, likeBonus, viewBonus, flagPenalty } })
})

export default router
