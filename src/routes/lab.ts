import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { executeCommand, defaultState, validateStep, getPrompt } from "../engine/index.js"
import { LabState, LabStep, LabScenarioConfig, CheckResult } from "../engine/types.js"
import { createWorkspace, destroyWorkspace, workspacePath, allowedCommand, execReal, realPrompt } from "../engine/real-executor.js"
import fs from "fs"
import path from "path"

const router = Router()

async function nextScenarioId(scenarioId: string, moduleId: string, order: number): Promise<string | null> {
  const next = await prisma.scenario.findFirst({
    where: { moduleId, order: { gt: order } },
    orderBy: { order: "asc" },
    select: { id: true },
  })
  return next?.id || null
}

function applyScenarioInitializer(state: LabState, config: string): LabState {
  try {
    const parsed = JSON.parse(config)
    if (parsed.initialState) {
      const initState = parsed.initialState as Partial<LabState>
      if (initState.files) Object.assign(state.files, initState.files)
      if (initState.cwd) state.cwd = initState.cwd
      if (initState.docker) Object.assign(state.docker, initState.docker)
      if (initState.network) Object.assign(state.network, initState.network)
      if (initState.hostname) state.hostname = initState.hostname
      if (initState.environment) Object.assign(state.environment, initState.environment)
    }
  } catch {}
  return state
}

// GET /api/lab/:id — Get lab session
router.get("/api/lab/:id", async (req: Request, res: Response) => {
  const userId = req.userId!
  const scenarioId = req.params.id as string

  const s = await prisma.scenario.findUnique({
    where: { id: scenarioId },
    include: {
      module: { select: { track: { select: { slug: true } } } },
      progress: { where: { userId } },
    },
  }) as any

  if (!s) {
    res.status(404).json({ error: "Scenario not found" })
    return
  }

  let session = await prisma.labSession.findUnique({
    where: { userId_scenarioId: { userId, scenarioId } },
  })

  const config = (() => {
    try { return JSON.parse(s.config) }
    catch { return {} }
  })()

  const steps: LabStep[] = config.steps || []
  const isTerminalLab = s.type === "terminal-lab" || s.type === "lesson-lab" || (s.type === "exam" && steps.length > 0)
  const alreadyCompleted = s.progress?.[0]?.completed || false

  // Lesson-only: no lab session needed
  if (s.type === "lesson") {
    const nextId = await nextScenarioId(s.id, s.moduleId, s.order)
    res.json({
      id: s.id,
      moduleId: s.moduleId,
      scenarioOrder: s.order,
      nextScenarioId: nextId,
      title: s.title,
      desc: s.desc,
      instructions: s.instructions,
      type: s.type,
      config: config,
      xpReward: s.xpReward,
      completed: alreadyCompleted,
      trackSlug: s.module.track.slug,
      terminalLab: false,
    })
    return
  }

  if (!session) {
    if (isTerminalLab) {
      const isReal = config.real === true

      if (isReal) {
        const ws = createWorkspace(`${userId}-${scenarioId}`, config.seedFiles)
        session = await prisma.labSession.create({
          data: {
            userId,
            scenarioId,
            state: JSON.stringify({ workspace: ws, stepIndex: 0 }),
            stepIndex: alreadyCompleted ? steps.length : 0,
            completed: alreadyCompleted,
          },
        })
      } else {
        const defaultState_ = defaultState()
        const initializedState = applyScenarioInitializer(defaultState_, s.config)
        session = await prisma.labSession.create({
          data: {
            userId,
            scenarioId,
            state: JSON.stringify(initializedState),
            stepIndex: alreadyCompleted ? steps.length : 0,
            completed: alreadyCompleted,
          },
        })
      }
    } else {
      const nextId = await nextScenarioId(s.id, s.moduleId, s.order)
      res.json({
        id: s.id,
        moduleId: s.moduleId,
        scenarioOrder: s.order,
        nextScenarioId: nextId,
        title: s.title,
        desc: s.desc,
        instructions: s.instructions,
        type: s.type,
        config: config,
        xpReward: s.xpReward,
        completed: alreadyCompleted,
        trackSlug: s.module.track.slug,
        terminalLab: false,
      })
      return
    }
  }

  const isReal = config.real === true
  const sessionState = session ? JSON.parse(session.state) : null
  const nextId = await nextScenarioId(s.id, s.moduleId, s.order)

  res.json({
    id: s.id,
    moduleId: s.moduleId,
    scenarioOrder: s.order,
    nextScenarioId: nextId,
    title: s.title,
    desc: s.desc,
    instructions: s.instructions,
    type: s.type,
    config: config,
    xpReward: s.xpReward,
    completed: alreadyCompleted,
    trackSlug: s.module.track.slug,
    terminalLab: isTerminalLab,
    isReal,
    state: {
      prompt: isReal && sessionState?.workspace
        ? realPrompt(sessionState.workspace)
        : getPrompt(sessionState || defaultState()),
      stepIndex: session?.stepIndex || 0,
      totalSteps: steps.length,
      currentStep: steps[session?.stepIndex || 0] || null,
      completed: session?.completed || alreadyCompleted,
    },
    stepResults: sessionState?.stepResults || {},
  })
})

// POST /api/lab/:id/exec — Execute command
router.post("/api/lab/:id/exec", async (req: Request, res: Response) => {
  const userId = req.userId!
  const scenarioId = req.params.id as string
  const { command } = req.body

  if (!command) {
    res.status(400).json({ error: "Command is required" })
    return
  }

  const scenario = await prisma.scenario.findUnique({
    where: { id: scenarioId },
    select: { config: true, type: true, module: { select: { track: { select: { slug: true } } } } },
  })

  if (!scenario || (scenario.type !== "terminal-lab" && scenario.type !== "lesson-lab" && scenario.type !== "exam")) {
    res.status(400).json({ error: "Not a terminal lab scenario" })
    return
  }

  let session = await prisma.labSession.findUnique({
    where: { userId_scenarioId: { userId, scenarioId } },
  })

  if (!session) {
    res.status(400).json({ error: "Session not initialized. Load the lab first." })
    return
  }

  if (session.completed) {
    res.json({
      output: "Lab already completed. You can reset to try again.",
      prompt: "",
      stepComplete: false,
      labComplete: true,
    })
    return
  }

  const config = JSON.parse(scenario.config)
  const steps: LabStep[] = config.steps || []
  const isReal = config.real === true
  const sessionState = JSON.parse(session.state)

  let output: string
  let newState: any

  let currentStepIndex = session.stepIndex
  let stepValid = false
  let validationErrors: string[] = []
  let currentStepChecks: CheckResult[] = []

  if (isReal) {
    const ws: string = sessionState.workspace
    if (!ws || !fs.existsSync(ws)) {
      output = 'Error: workspace tidak ditemukan. Coba reset lab.'
      newState = sessionState
      res.json({ output, prompt: '', stepComplete: false, stepIndex: currentStepIndex, totalSteps: steps.length, currentStep: steps[currentStepIndex] || null, labComplete: false, validationErrors: [] })
      return
    }
    if (!allowedCommand(command)) {
      output = `Error: perintah tidak diizinkan di real mode`
    } else {
      output = execReal(command, ws)
    }
    const history: Array<{ command: string; output: string }> = sessionState.history || []
    history.push({ command, output })
    newState = { ...sessionState, workspace: ws, history }

    if (currentStepIndex < steps.length) {
      const step = steps[currentStepIndex]
      const errs: string[] = []
      let checks: any[] = step.validation || []
      if (typeof checks === 'string') {
        try { checks = JSON.parse(checks) } catch { checks = [] }
      }

      // Compute per-check results for display
      const rChecks: CheckResult[] = checks.map((check: any) => {
        if (check.type === "file_exists" || check.type === "dir_exists") {
          const normalizedPath = (check.path || "").replace(/^~/, "root").replace(/^\//, "")
          const fullPath = path.join(ws, normalizedPath)
          const exists = fs.existsSync(fullPath)
          return { type: check.type, label: check.path, passed: exists, error: exists ? undefined : `${check.type === "dir_exists" ? "Direktori" : "File"} '${check.path}' belum ada` }
        }
        if (check.type === "file_contains") {
          const normalizedPath = (check.path || "").replace(/^~/, "root").replace(/^\//, "")
          const fp = path.join(ws, normalizedPath)
          if (!fs.existsSync(fp)) return { type: check.type, label: `${check.path} → ${check.contains}`, passed: false, error: `File '${check.path}' belum ada` }
          const content = fs.readFileSync(fp, "utf-8")
          const ok = content.includes(check.contains || "")
          return { type: check.type, label: `${check.path} → ${check.contains}`, passed: ok, error: ok ? undefined : `File '${check.path}' belum berisi: '${check.contains}'` }
        }
        if (check.type === "command_history") {
          const pattern = (check.command || "").trim()
          const found = history.some((h: any) => {
            const cmd = h.command.trim()
            const matchCmd = cmd === pattern || cmd.startsWith(pattern + " ") || cmd.includes(pattern)
            const noError = !h.output.startsWith("Error:") && !h.output.includes("Permission denied") && !h.output.includes("command not found") && !h.output.includes("No such file")
            return matchCmd && noError
          })
          return { type: check.type, label: pattern, passed: found, error: found ? undefined : `Belum menjalankan: '${pattern}'` }
        }
        if (check.type === "command_exact") {
          const exactPattern = (check.command || "").trim()
          const exactFound = history.some((h: any) => {
            const cmd = h.command.trim()
            const noError = !h.output.startsWith("Error:") && !h.output.includes("Permission denied") && !h.output.includes("command not found") && !h.output.includes("No such file")
            return cmd === exactPattern && noError
          })
          return { type: check.type, label: exactPattern, passed: exactFound, error: exactFound ? undefined : `Belum menjalankan perintah persis: '${exactPattern}'` }
        }
        return { type: check.type, label: check.command || check.path || "-", passed: true }
      })
      currentStepChecks = rChecks

      const allValid = rChecks.length === 0 || rChecks.every(c => c.passed)
      rChecks.forEach(c => { if (!c.passed && c.error) errs.push(c.error) })
      stepValid = allValid
      validationErrors = errs

      if (stepValid) {
        if (!newState.stepResults) newState.stepResults = {}
        newState.stepResults[step.id] = {
          total: rChecks.length,
          passed: rChecks.filter(c => c.passed).length,
          checks: rChecks,
        }
        currentStepIndex++
      }
    }
  } else {
    const state: LabState = sessionState
    const result = executeCommand(command, state)
    output = result.output
    newState = state
    const vResult = validateStep(newState, steps, currentStepIndex)
    stepValid = vResult.valid
    validationErrors = vResult.errors
    currentStepChecks = vResult.checks
    if (stepValid && currentStepIndex < steps.length) {
      if (!newState.stepResults) newState.stepResults = {}
      const completedStep = steps[currentStepIndex]
      newState.stepResults[completedStep.id] = {
        total: vResult.checks.length,
        passed: vResult.checks.filter(c => c.passed).length,
        checks: vResult.checks,
      }
      currentStepIndex++
    }
  }

  const labComplete = currentStepIndex >= steps.length

  // Update session
  session = await prisma.labSession.update({
    where: { id: session.id },
    data: {
      state: JSON.stringify(newState),
      stepIndex: currentStepIndex,
      completed: labComplete,
    },
  })

  // If lab complete, also mark UserProgress (skip exam type — frontend handles full exam completion)
  if (labComplete && scenario.type !== "exam") {
    const existing = await prisma.userProgress.findUnique({
      where: { userId_scenarioId: { userId, scenarioId } },
    })
    if (existing) {
      if (!existing.completed) {
        await prisma.userProgress.update({
          where: { id: existing.id },
          data: { completed: true, completedAt: new Date(), attempts: existing.attempts + 1 },
        })
      }
    } else {
      await prisma.userProgress.create({
        data: { userId, scenarioId, completed: true, completedAt: new Date(), attempts: 1 },
      })
    }
  }

  // Check next step for hints after validation
  const nextStep = currentStepIndex < steps.length ? steps[currentStepIndex] : null

  res.json({
    output,
    prompt: isReal && sessionState?.workspace ? realPrompt(sessionState.workspace) : getPrompt(newState),
    stepComplete: stepValid,
    stepIndex: currentStepIndex,
    totalSteps: steps.length,
    currentStep: nextStep,
    labComplete,
    validationErrors,
    stepResults: newState?.stepResults || {},
    stepChecks: currentStepChecks,
  })
})

// POST /api/lab/:id/reset — Reset lab session
router.post("/api/lab/:id/reset", async (req: Request, res: Response) => {
  const userId = req.userId!
  const scenarioId = req.params.id as string

  const scenario = await prisma.scenario.findUnique({
    where: { id: scenarioId },
    select: { config: true },
  })

  const config = scenario ? (() => { try { return JSON.parse(scenario.config) } catch { return {} } })() : {}
  const isReal = config.real === true

  // Destroy old workspace
  destroyWorkspace(`${userId}-${scenarioId}`)

  let newState: string

  if (isReal) {
    const ws = createWorkspace(`${userId}-${scenarioId}`, config.seedFiles)
    newState = JSON.stringify({ workspace: ws })
  } else {
    newState = JSON.stringify(defaultState())
  }

  const session = await prisma.labSession.upsert({
    where: { userId_scenarioId: { userId, scenarioId } },
    update: {
      state: newState,
      stepIndex: 0,
      completed: false,
    },
    create: {
      userId,
      scenarioId,
      state: newState,
      stepIndex: 0,
      completed: false,
    },
  })

  res.json({ success: true, state: { stepIndex: 0, completed: false } })
})

// POST /api/lab/:id/go-to-step/:stepIndex — Go back to specific step
router.post("/api/lab/:id/go-to-step/:stepIndex", async (req: Request, res: Response) => {
  const userId = req.userId!
  const scenarioId = req.params.id as string
  const targetStep = parseInt(req.params.stepIndex as string)

  const session = await prisma.labSession.findUnique({
    where: { userId_scenarioId: { userId, scenarioId } },
  })

  if (!session) {
    res.status(400).json({ error: "Session not found" })
    return
  }

  const sessionState = JSON.parse(session.state)
  // Remove stepResults for steps at or after target
  if (sessionState.stepResults) {
    const scenario = await prisma.scenario.findUnique({
      where: { id: scenarioId },
      select: { config: true },
    })
    if (scenario) {
      const config = (() => { try { return JSON.parse(scenario.config) } catch { return {} } })()
      const steps = config.steps || []
      for (let i = targetStep; i < steps.length; i++) {
        const step = steps[i]
        if (step && sessionState.stepResults[step.id]) {
          delete sessionState.stepResults[step.id]
        }
      }
    }
  }

  await prisma.labSession.update({
    where: { id: session.id },
    data: {
      state: JSON.stringify(sessionState),
      stepIndex: targetStep,
      completed: false,
    },
  })

  res.json({ success: true, stepIndex: targetStep, completed: false })
})

// POST /api/terminal/exec — Practice terminal command execution
router.post("/api/terminal/exec", async (req: Request, res: Response) => {
  const { command } = req.body
  if (!command) { res.status(400).json({ error: "Command diperlukan" }); return }

  const state = defaultState()
  const result = executeCommand(command, state)
  res.json({
    output: result.output,
    prompt: getPrompt(result.state),
    exitCode: result.exitCode,
  })
})

// POST /api/lab/:id/submit-quiz — Server-side quiz grading
router.post("/api/lab/:id/submit-quiz", async (req: Request, res: Response) => {
  const userId = req.userId!
  const scenarioId = req.params.id as string
  const { answers } = req.body

  if (!Array.isArray(answers)) {
    res.status(400).json({ error: "Answers array required" })
    return
  }

  const scenario = await prisma.scenario.findUnique({ where: { id: scenarioId } })
  if (!scenario) { res.status(404).json({ error: "Scenario not found" }); return }

  let config: any = {}
  try { config = JSON.parse(scenario.config) } catch {}

  const questions: any[] = config.questions || (config.question ? [{ question: config.question, options: config.options, correctIndex: config.correctIndex, explanation: config.explanation }] : [])

  if (questions.length === 0) {
    res.status(400).json({ error: "No questions found in scenario" })
    return
  }

  const results: Record<number, boolean> = {}
  let correctCount = 0
  for (let i = 0; i < questions.length; i++) {
    const ans = answers[i]
    const isCorrect = ans !== undefined && ans === questions[i].correctIndex
    results[i] = isCorrect
    if (isCorrect) correctCount++
  }

  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0
  res.json({ score, results, correctCount, total: questions.length })
})

// GET /api/search — Global search for scenarios
router.get("/api/search", async (req: Request, res: Response) => {
  const q = (req.query.q as string || '').toLowerCase()
  if (q.length < 2) { res.json({ results: [] }); return }

  const scenarios = await prisma.scenario.findMany({
    include: {
      module: { select: { title: true, track: { select: { slug: true } } } },
    },
    take: 20,
    orderBy: { order: 'asc' },
  })

  const results = scenarios
    .filter(s => s.title.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q))
    .map(s => ({
      id: s.id,
      title: s.title,
      type: s.type,
      moduleTitle: s.module.title,
      trackSlug: s.module.track.slug,
    }))

  res.json({ results })
})

// GET /api/profile — User profile with stats
router.get("/api/profile", async (req: Request, res: Response) => {
  const userId = req.userId!

  const progress = await prisma.userProgress.findMany({
    where: { userId, completed: true },
    include: {
      scenario: { select: { xpReward: true } },
    },
  })

  const totalXp = progress.reduce((sum, p) => sum + p.scenario.xpReward, 0)
  const completedScenarios = progress.length

  const tracks = await prisma.track.findMany({
    include: {
      modules: {
        include: { scenarios: { select: { id: true } } },
      },
    },
  })

  const trackProgress = tracks.map(t => ({
    name: t.name,
    slug: t.slug,
    total: t.modules.reduce((s, m) => s + m.scenarios.length, 0),
    completed: t.modules.reduce((s, m) => s + m.scenarios.filter(sc => progress.some(p => p.scenarioId === sc.id)).length, 0),
  }))

  const totalScenarios = tracks.reduce((s, t) => s + t.modules.reduce((s2, m) => s2 + m.scenarios.length, 0), 0)

  const fundamentalsScenarios = trackProgress.find(t => t.slug === 'fundamentals')
  const totalFundamentals = fundamentalsScenarios?.total ?? 0
  const completedFundamentals = fundamentalsScenarios?.completed ?? 0

  const achievements = [
    { label: 'Pertama Selesai', icon: 'check', unlocked: completedScenarios > 0 },
    { label: '100 XP', icon: 'star', unlocked: totalXp >= 100 },
    { label: '500 XP', icon: 'trophy', unlocked: totalXp >= 500 },
    { label: '1000 XP', icon: 'trophy', unlocked: totalXp >= 1000 },
    { label: 'Semua Track', icon: 'award', unlocked: completedScenarios >= totalScenarios },
    { label: 'Halo, Dunia!', icon: 'terminal', unlocked: completedFundamentals >= 1 },
    { label: 'Git Initiate', icon: 'git-branch', unlocked: completedFundamentals >= 3 },
    { label: 'Pemburu Bug', icon: 'bug', unlocked: completedFundamentals >= 20 },
    { label: 'Arsitek OOP', icon: 'layers', unlocked: completedFundamentals >= 30 },
    { label: 'Panggilan Pertama', icon: 'globe', unlocked: completedFundamentals >= 35 },
    { label: 'Lolos Checkpoint', icon: 'check-circle', unlocked: completedFundamentals >= 45 },
    { label: 'Lulusan Fondasi', icon: 'graduation-cap', unlocked: totalFundamentals > 0 && completedFundamentals >= totalFundamentals },
  ]

  let currentStreak = 0
  try {
    const activities = await prisma.dailyActivity.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      select: { date: true },
    })
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const uniqueDates = [...new Set(activities.map(a => { const d = new Date(a.date); d.setHours(0, 0, 0, 0); return d.getTime() }))].sort((a, b) => b - a)
    if (uniqueDates.length > 0 && Math.floor((today.getTime() - uniqueDates[0]) / 86400000) <= 1) {
      currentStreak = 1
      for (let i = 1; i < uniqueDates.length; i++) {
        if (Math.floor((uniqueDates[i - 1] - uniqueDates[i]) / 86400000) === 1) currentStreak++
        else break
      }
    }
  } catch {}

  res.json({ totalXp, completedScenarios, totalScenarios, streak: currentStreak, trackProgress, achievements })
})

// GET /api/certificates/status — Check certificate eligibility per track
router.get("/api/certificates/status", async (req: Request, res: Response) => {
  const userId = req.userId!

  const progress = await prisma.userProgress.findMany({
    where: { userId, completed: true },
    select: { scenarioId: true },
  })
  const completedIds = new Set(progress.map(p => p.scenarioId))

  const allTracks = await prisma.track.findMany({
    include: {
      modules: {
        include: { scenarios: { select: { id: true } } },
      },
    },
  })

  const certificates = allTracks.map(t => {
    const ids = t.modules.flatMap(m => m.scenarios.map(s => s.id))
    const done = ids.filter(id => completedIds.has(id)).length
    return { slug: t.slug, name: t.name, completed: done, total: ids.length, eligible: done >= ids.length }
  })

  res.json({ certificates })
})

// GET /api/certificate/:trackSlug — Generate completion certificate PDF
router.get("/api/certificate/:trackSlug", async (req: Request, res: Response) => {
  const userId = req.userId!
  const trackSlug = req.params.trackSlug as string

  const track = await prisma.track.findUnique({
    where: { slug: trackSlug },
    include: {
      modules: {
        include: {
          scenarios: { select: { id: true, title: true } },
        },
      },
    },
  })

  if (!track) { res.status(404).json({ error: "Track not found" }); return }

  const allIds = track.modules.flatMap(m => m.scenarios.map(s => s.id))
  const completed = await prisma.userProgress.count({
    where: { userId, scenarioId: { in: allIds }, completed: true },
  })
  const total = allIds.length

  if (completed < total) {
    res.status(400).json({ error: `Selesaikan semua skenario (${completed}/${total}) untuk mendapat sertifikat` })
    return
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } })

  const PDFDocument = require('pdfkit')
  const doc = new PDFDocument({ layout: 'landscape', size: 'A4' })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="sertifikat-${trackSlug}.pdf"`)
  doc.pipe(res)

  const w = doc.page.width
  const h = doc.page.height

  // Background border
  doc.rect(20, 20, w - 40, h - 40).stroke('#3b82f6', 3)
  doc.rect(25, 25, w - 50, h - 50).stroke('#8b5cf6', 1.5)

  // Decorative lines
  doc.moveTo(40, 80).lineTo(w - 40, 80).stroke('#3b82f6', 0.5)
  doc.moveTo(40, h - 80).lineTo(w - 40, h - 80).stroke('#3b82f6', 0.5)

  // Title
  doc.fontSize(36).fillColor('#3b82f6').text('SERTIFIKAT', w / 2, 100, { align: 'center' })
  doc.fontSize(14).fillColor('#8888a0').text('PENCAPAIAN', w / 2, 145, { align: 'center' })

  // Body
  doc.fontSize(14).fillColor('#333').text('Diberikan kepada', w / 2, 190, { align: 'center' })
  doc.fontSize(28).fillColor('#111').text(user?.name || '', w / 2, 220, { align: 'center' })

  doc.fontSize(13).fillColor('#555').text(`Telah menyelesaikan seluruh skenario pada track`, w / 2, 270, { align: 'center' })
  doc.fontSize(20).fillColor('#8b5cf6').text(track.name, w / 2, 300, { align: 'center' })

  doc.fontSize(11).fillColor('#888').text(`Dengan total ${total} skenario yang diselesaikan`, w / 2, 340, { align: 'center' })

  const dateStr = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })
  doc.fontSize(11).fillColor('#888').text(`${dateStr}`, w / 2, 370, { align: 'center' })

  // Footer
  doc.fontSize(10).fillColor('#aaa').text('DevLab Academy — Platform Belajar Interaktif', w / 2, h - 60, { align: 'center' })
  doc.fontSize(8).fillColor('#ccc').text('devlab.academy', w / 2, h - 45, { align: 'center' })

  doc.end()
})

export default router