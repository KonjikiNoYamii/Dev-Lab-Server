import { Router, Request, Response } from "express"
import crypto from "crypto"
import { prisma } from "../db.js"
import { sanitize } from "../sanitize.js"

const router = Router()

const CREDENTIAL_SECRET = process.env.CREDENTIAL_SECRET
if (!CREDENTIAL_SECRET) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("CREDENTIAL_SECRET environment variable is required in production")
  }
  console.warn("[credentials] WARNING: CREDENTIAL_SECRET not set — using insecure fallback for development only")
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

// Issue credential when a track is completed
router.post("/api/credentials/issue", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { trackSlug } = req.body

  if (!trackSlug) {
    res.status(400).json({ error: "Track slug required" })
    return
  }

  const track = await prisma.track.findUnique({ where: { slug: trackSlug } })
  if (!track) {
    res.status(404).json({ error: "Track not found" })
    return
  }

  // Count total and completed scenarios
  const totalScenarios = await prisma.scenario.count({
    where: { module: { trackId: track.id } },
  })
  const completedCount = await prisma.userProgress.count({
    where: { userId, completed: true, scenario: { module: { trackId: track.id } } },
  })

  if (totalScenarios === 0 || completedCount < totalScenarios) {
    res.status(400).json({ error: `Selesaikan semua skenario (${completedCount}/${totalScenarios}) untuk mendapat credential` })
    return
  }

  // Calculate mastery score from completed scenarios
  const modules = await prisma.module.findMany({
    where: { trackId: track.id },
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
  let totalScoredScenarios = 0

  for (const mod of modules) {
    for (const sc of mod.scenarios) {
      totalScoredScenarios++
      if (sc.progress.length > 0 && sc.progress[0].score !== null) {
        totalScore += sc.progress[0].score
      } else if (sc.progress.length > 0) {
        totalScore += 100 // completed but no score recorded = assume 100
      }
    }
  }

  const score = totalScoredScenarios > 0 ? Math.round(totalScore / totalScoredScenarios) : 0
  const level = getCredentialLevel(score)

  // Build signed data
  const credentialData = JSON.stringify({
    userId,
    userName: sanitize(req.body.userName || ""),
    trackSlug,
    trackName: track.name,
    score,
    level,
    issuedAt: new Date().toISOString(),
  })

  const signature = signData(credentialData)
  const signedData = JSON.stringify({ data: credentialData, signature })

  // Upsert credential
  const credential = await prisma.skillCredential.upsert({
    where: { userId_trackSlug: { userId, trackSlug } },
    update: { score, level, signedData, issuedAt: new Date() },
    create: { userId, trackSlug, trackName: track.name, score, level, signedData },
  })

  res.json(credential)
})

// Get user's credentials
router.get("/api/credentials", async (req: Request, res: Response) => {
  const userId = req.userId!
  const creds = await prisma.skillCredential.findMany({
    where: { userId },
    orderBy: { issuedAt: "desc" },
  })
  res.json({ results: creds })
})

// Public credential verification (no auth required)
router.get("/api/credentials/verify", async (req: Request, res: Response) => {
  const userId = req.query.userId as string
  const trackSlug = req.query.track as string

  if (!userId || !trackSlug) {
    res.status(400).json({ error: "userId and track are required" })
    return
  }

  const credential = await prisma.skillCredential.findUnique({
    where: { userId_trackSlug: { userId, trackSlug } },
    include: { user: { select: { name: true } } },
  })

  if (!credential) {
    res.json({ verified: false })
    return
  }

  // Verify signature
  try {
    const parsed = JSON.parse(credential.signedData)
    const expectedSig = signData(parsed.data)
    const valid = expectedSig === parsed.signature

    res.json({
      verified: valid,
      credential: valid ? {
        userName: credential.user.name,
        trackName: credential.trackName,
        score: credential.score,
        level: credential.level,
        issuedAt: credential.issuedAt,
      } : null,
    })
  } catch {
    res.json({ verified: false })
  }
})

export default router
