import { Router, Request, Response, NextFunction } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import { PrismaClient } from '@prisma/client'
import yaml from 'js-yaml'
import fs from 'fs'
import path from 'path'
import { executeCommand, defaultState } from '../engine/index.js'
import {
  applyInitialState, executeIncidentCommand, runIncidentChecks,
  calculateQualityScore, IncidentScenarioDef, IncidentState,
} from '../engine/incident.js'
import { rewardXpAndProgressQuests } from '../routes/questHelper.js'

const prisma = new PrismaClient()
const publicRouter = Router()
const protectedRouter = Router()
protectedRouter.use(authMiddleware)

// Load scenarios from YAML files
let scenariosCache: IncidentScenarioDef[] | null = null

function loadScenarios(): IncidentScenarioDef[] {
  if (scenariosCache) return scenariosCache

  const scenariosDir = path.resolve(process.cwd(), 'scenarios')
  if (!fs.existsSync(scenariosDir)) {
    scenariosCache = []
    return scenariosCache
  }

  const defs: IncidentScenarioDef[] = []
  const dirs = fs.readdirSync(scenariosDir, { withFileTypes: true })

  for (const dir of dirs) {
    if (!dir.isDirectory()) continue
    const trackDir = path.join(scenariosDir, dir.name)
    const files = fs.readdirSync(trackDir).filter(f => f.endsWith('.yaml') || f.endsWith('.yml'))

    for (const file of files) {
      const content = fs.readFileSync(path.join(trackDir, file), 'utf-8')
      const doc = yaml.load(content) as any
      if (doc && doc.slug) {
        defs.push(doc as IncidentScenarioDef)
      }
    }
  }

  scenariosCache = defs
  return defs
}

// GET /api/incident — list available incidents
publicRouter.get('/', (_req: Request, res: Response) => {
  const scenarios = loadScenarios()
  const list = scenarios.map(s => ({
    slug: s.slug,
    track: s.track,
    title: s.title,
    difficulty: s.difficulty,
    timeLimit: s.timeLimit,
    xpReward: s.xpReward,
    description: s.description?.split('\n')[0] || s.description,
  }))
  res.json({ results: list })
})

// GET /api/incident/:slug — get incident detail
publicRouter.get('/:slug', (req: Request, res: Response) => {
  // Reserved paths handled by protectedRouter — reject to avoid collision
  if (['history', 'state', 'start', 'exec', 'finish', 'hint'].includes(req.params.slug as string)) {
    return res.status(404).json({ error: 'Not found' })
  }
  const scenarios = loadScenarios()
  const scenario = scenarios.find(s => s.slug === req.params.slug)
  if (!scenario) return res.status(404).json({ error: 'Skenario tidak ditemukan' })

  res.json({
    slug: scenario.slug,
    track: scenario.track,
    title: scenario.title,
    difficulty: scenario.difficulty,
    timeLimit: scenario.timeLimit,
    xpReward: scenario.xpReward,
    description: scenario.description,
    totalHints: scenario.hints.length,
    totalChecks: scenario.checks.length,
    maxScore: scenario.checks.reduce((s, c) => s + c.score, 0),
  })
})

// POST /api/incident/start — start or restart an incident attempt
protectedRouter.post('/start', async (req: Request, res: Response) => {
  try {
    const { slug } = req.body
    const userId = (req as any).userId
    if (!userId) return res.status(401).json({ error: 'Unauthorized' })
    if (!slug) return res.status(400).json({ error: 'slug required' })

    const scenarios = loadScenarios()
    const scenario = scenarios.find(s => s.slug === slug)
    if (!scenario) return res.status(404).json({ error: 'Skenario tidak ditemukan' })

    const maxScore = scenario.checks.reduce((s, c) => s + c.score, 0)

    // Upsert the scenario definition record
    const dbRecord = await prisma.incidentScenario.upsert({
      where: { slug },
      update: {},
      create: {
        slug: scenario.slug,
        trackSlug: scenario.track,
        title: scenario.title,
        desc: scenario.description,
        difficulty: scenario.difficulty,
        timeLimit: scenario.timeLimit,
        xpReward: scenario.xpReward,
        initialState: JSON.stringify(scenario.initialState),
        checks: JSON.stringify(scenario.checks),
        hints: JSON.stringify(scenario.hints),
      },
    })

    const incState = applyInitialState(scenario)
    const labState = defaultState()
    const state = JSON.stringify({ incidentState: incState, labState })

    // Atomic upsert — resumes in-progress or restarts completed
    const attempt = await prisma.incidentAttempt.upsert({
      where: { userId_incidentId: { userId, incidentId: dbRecord.id } },
      create: {
        userId,
        incidentId: dbRecord.id,
        state,
        commands: '[]',
        maxScore,
      },
      update: {
        state,
        commands: '[]',
        hintsUsed: 0,
        score: 0,
        qualityScore: 0,
        checksPassed: 0,
        maxScore,
        timeSpent: 0,
        completed: false,
        completedAt: null,
      },
    })

    res.json({
      attemptId: attempt.id,
      incident: slug,
      started: true,
      resumed: false,
      state: incState,
      commands: [],
      hintsUsed: 0,
      timeSpent: attempt.timeSpent,
    })
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

async function getAttempt(id: string, userId: string) {
  const attempt = await prisma.incidentAttempt.findUnique({
    where: { id },
    include: { incident: true },
  })
  if (!attempt || attempt.userId !== userId) return null
  return attempt as typeof attempt & { incident: { slug: string; title: string; xpReward: number; difficulty: string } }
}

// POST /api/incident/:id/exec — execute a command
protectedRouter.post('/:id/exec', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string
    const { command } = req.body
    const userId = (req as any).userId
    if (!userId) return res.status(401).json({ error: 'Unauthorized' })

    const attempt = await getAttempt(id, userId)
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' })

    if (attempt.completed) {
      return res.status(400).json({ error: 'Skenario sudah selesai' })
    }

    const state = JSON.parse(attempt.state)
    let incState: IncidentState = state.incidentState
    let labState: any = state.labState

    const result = executeIncidentCommand(command, incState, labState)
    incState = result.incState
    labState = result.labState

    const commands = JSON.parse(attempt.commands || '[]')
    commands.push(command)

    const scenarioDef = loadScenarios().find(s => s.slug === attempt.incident.slug)
    const checks = scenarioDef ? runIncidentChecks(incState, scenarioDef.checks) : []
    const allPassed = checks.length > 0 && checks.every(c => c.passed)

    await prisma.incidentAttempt.update({
      where: { id },
      data: {
        state: JSON.stringify({ incidentState: incState, labState }),
        commands: JSON.stringify(commands),
      },
    })

    res.json({ output: result.output, checks, commands: commands.length, allPassed })
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

// POST /api/incident/:id/finish — finish and score
protectedRouter.post('/:id/finish', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string
    const { timeSpent } = req.body
    const userId = (req as any).userId
    if (!userId) return res.status(401).json({ error: 'Unauthorized' })

    const attempt = await getAttempt(id, userId)
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' })
    if (attempt.completed) return res.status(400).json({ error: 'Already completed' })

    const state = JSON.parse(attempt.state)
    const incState: IncidentState = state.incidentState
    const commands = JSON.parse(attempt.commands || '[]')
    const scenarioDef = loadScenarios().find(s => s.slug === attempt.incident.slug)
    if (!scenarioDef) return res.status(404).json({ error: 'Scenario definition not found' })

    const checks = runIncidentChecks(incState, scenarioDef.checks)
    const totalScore = scenarioDef.checks.reduce((s, c) => s + c.score, 0)
    const earnedScore = checks.reduce((s, c) => s + c.earned, 0)
    const basePct = totalScore > 0 ? Math.round((earnedScore / totalScore) * 100) : 0
    const qualityScore = calculateQualityScore(commands, incState, attempt.hintsUsed)
    const timeBonus = timeSpent && scenarioDef.timeLimit
      ? (timeSpent < scenarioDef.timeLimit / 2 ? 10 : 0) : 0
    const finalScore = Math.min(100, Math.round(basePct * (0.7 + 0.3 * (qualityScore / 100)) + timeBonus))

    await prisma.incidentAttempt.update({
      where: { id },
      data: {
        completed: true,
        completedAt: new Date(),
        score: finalScore,
        qualityScore,
        checksPassed: checks.filter(c => c.passed).length,
        checksTotal: checks.length,
        timeSpent: timeSpent || 0,
      },
    })

    if (finalScore >= 50) {
      try {
        await rewardXpAndProgressQuests(
          userId, attempt.incident.xpReward, 'scenario',
          `Incident: ${attempt.incident.title}`,
          attempt.incidentId, 'incident',
        )
      } catch {}
    }

    res.json({
      score: finalScore, qualityScore, timeBonus, baseScore: basePct,
      hintsUsed: attempt.hintsUsed,
      checks, totalChecks: checks.length, passedChecks: checks.filter(c => c.passed).length,
      xpEarned: finalScore >= 50 ? attempt.incident.xpReward : 0,
      commands: commands.length, timeSpent: timeSpent || 0,
    })
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

// GET /api/incident/:id/state — get current state
protectedRouter.get('/:id/state', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string
    const userId = (req as any).userId
    if (!userId) return res.status(401).json({ error: 'Unauthorized' })

    const attempt = await getAttempt(id, userId)
    if (!attempt) return res.status(404).json({ error: 'Not found' })

    const state = JSON.parse(attempt.state)
    const commands = JSON.parse(attempt.commands || '[]')
    const scenarioDef = loadScenarios().find(s => s.slug === attempt.incident.slug)
    const checks = scenarioDef ? runIncidentChecks(state.incidentState, scenarioDef.checks) : []

    res.json({ checks, commands: commands.length, timeSpent: attempt.timeSpent })
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

// GET /api/incident/history — user history
protectedRouter.get('/history', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    if (!userId) return res.status(401).json({ error: 'Unauthorized' })

    const attempts = await prisma.incidentAttempt.findMany({
      where: { userId },
      include: { incident: true },
      orderBy: { startedAt: 'desc' },
      take: 50,
    })

    res.json({
      results: attempts.map(a => ({
        id: a.id,
        slug: a.incident.slug,
        title: a.incident.title,
        difficulty: a.incident.difficulty,
        score: a.score,
        qualityScore: a.qualityScore,
        passedChecks: a.checksPassed,
        totalChecks: a.checksTotal,
        commands: JSON.parse(a.commands || '[]').length,
        timeSpent: a.timeSpent,
        completed: a.completed,
        createdAt: a.startedAt,
      })),
    })
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

// POST /api/incident/:id/hint — get a hint
protectedRouter.post('/:id/hint', async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string
    const userId = (req as any).userId
    if (!userId) return res.status(401).json({ error: 'Unauthorized' })

    const attempt = await getAttempt(id, userId)
    if (!attempt) return res.status(404).json({ error: 'Not found' })

    const scenarioDef = loadScenarios().find(s => s.slug === attempt.incident.slug)
    if (!scenarioDef || scenarioDef.hints.length === 0) {
      return res.json({ hint: 'Tidak ada petunjuk untuk skenario ini' })
    }

    // Jika sudah mencapai hint terakhir, jangan increment lagi
    if (attempt.hintsUsed >= scenarioDef.hints.length) {
      const lastHint = scenarioDef.hints[scenarioDef.hints.length - 1]
      return res.json({ hint: `[Tidak ada petunjuk baru] ${lastHint}`, hintNumber: scenarioDef.hints.length, totalHints: scenarioDef.hints.length })
    }

    // Progressive hints: buka berdasarkan checks yg sudah lulus
    let maxUnlocked = 0
    try {
      const state = JSON.parse(attempt.state)
      const incState = state.incidentState
      const allChecks = runIncidentChecks(incState, scenarioDef.checks)
      const passed = allChecks.filter(c => c.passed).length
      const total = allChecks.length
      if (total > 0) {
        maxUnlocked = Math.min(Math.ceil((passed / total) * (scenarioDef.hints.length - 1)), scenarioDef.hints.length - 1)
      }
    } catch {}
    // Hint 0 selalu tersedia
    if (maxUnlocked < 0) maxUnlocked = 0

    const nextHintIdx = attempt.hintsUsed
    if (nextHintIdx > maxUnlocked) {
      return res.json({
        hint: 'Selesaikan langkah diagnosis terlebih dahulu untuk membuka petunjuk selanjutnya',
        hintNumber: attempt.hintsUsed + 1,
        totalHints: scenarioDef.hints.length,
      })
    }

    const hint = scenarioDef.hints[nextHintIdx]
    await prisma.incidentAttempt.update({
      where: { id },
      data: { hintsUsed: attempt.hintsUsed + 1 },
    })

    res.json({ hint, hintNumber: attempt.hintsUsed + 1, totalHints: scenarioDef.hints.length })
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

export { publicRouter, protectedRouter }
