import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { rewardXpAndProgressQuests } from "./questHelper.js"
import { defaultState, executeCommand, validateStep } from "../engine/index.js"
import { LabState, LabStep } from "../engine/types.js"

const protectedRouter = Router()

// ── My assignments (candidate) ──
protectedRouter.get("/api/assignments", async (req: Request, res: Response) => {
  const userId = req.userId!

  const assignments = await prisma.communityAssignment.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      scenario: {
        select: { id: true, title: true, desc: true, type: true, difficulty: true, xpReward: true, visibility: true },
      },
      creator: { select: { id: true, name: true } },
    },
  })

  res.json({ assignments })
})

protectedRouter.get("/api/assignments/:id", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const assignment = await prisma.communityAssignment.findUnique({
    where: { id },
    include: {
      scenario: {
        include: { user: { select: { id: true, name: true } } },
      },
      creator: { select: { id: true, name: true } },
    },
  })

  if (!assignment) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (assignment.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  res.json(assignment)
})

// ── Start assignment ──
protectedRouter.post("/api/assignments/:id/start", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const assignment = await prisma.communityAssignment.findUnique({
    where: { id },
    include: { scenario: true },
  })

  if (!assignment) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (assignment.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }
  if (assignment.status !== "pending") {
    res.status(400).json({ error: "Already started" })
    return
  }

  await prisma.communityAssignment.update({
    where: { id },
    data: { status: "in_progress", startedAt: new Date() },
  })

  res.json({ success: true })
})

// ── Reset assignment (for preview/retry) ──
protectedRouter.post("/api/assignments/:id/reset", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const assignment = await prisma.communityAssignment.findUnique({ where: { id } })
  if (!assignment) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (assignment.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  const updated = await prisma.communityAssignment.update({
    where: { id },
    data: {
      status: "pending",
      score: null,
      maxScore: null,
      answers: "[]",
      completedAt: null,
      startedAt: null,
    },
  })
  res.json(updated)
})

// ── Execute command in lab (simulated) ──
protectedRouter.post("/api/assignments/:id/exec", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string
  const { command } = req.body

  if (!command?.trim()) {
    res.status(400).json({ error: "Command is required" })
    return
  }

  const assignment = await prisma.communityAssignment.findUnique({
    where: { id },
    include: { scenario: true },
  })

  if (!assignment) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (assignment.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }
  if (assignment.status === "completed" || assignment.status === "reviewed") {
    res.status(400).json({ error: "Already completed" })
    return
  }

  const config = tryParse(assignment.scenario.config) || {}
  const steps: LabStep[] = (config.steps || []) as LabStep[]
  const envConf = config.environment || {}

  let state: LabState
  let stepResults: Record<string, unknown> = {}
  let answers: any[] = []
  let stepIndex = 0

  let saved: any = null
  if (assignment.status === "in_progress") {
    saved = tryParse(assignment.answers)
  }

  if (saved?.labState) {
    state = saved.labState as LabState
    stepResults = saved.stepResults || {}
    answers = saved.answers || []
    stepIndex = saved.stepIndex || 0
  } else {
    state = defaultState()
    state = applyEnvironment(state, envConf)
  }

  const result = executeCommand(command.trim(), state)

  answers.push({
    stepIndex,
    command: command.trim(),
    output: result.output,
    timestamp: new Date().toISOString(),
  })

  const stepResult = validateStep(result.state, steps, stepIndex)
  if (stepResult.valid && stepIndex < steps.length) {
    const stepId = (steps[stepIndex] as any).id || String(stepIndex)
    stepResults[stepId] = {
      passed: true,
      checks: stepResult.checks,
      command: command.trim(),
    }
    stepIndex++
  }

  const totalSteps = steps.length
  const labComplete = totalSteps > 0 && stepIndex >= totalSteps

  if (labComplete) {
    const passedSteps = Object.values(stepResults).filter((r: any) => r.passed).length
    const score = Math.round((passedSteps / totalSteps) * 100)

    await prisma.communityAssignment.update({
      where: { id },
      data: {
        status: "completed",
        score,
        maxScore: 100,
        answers: JSON.stringify({ answers, labState: result.state, stepResults, stepIndex }),
        completedAt: new Date(),
      },
    })

    const xpReward = assignment.scenario.aiScore || assignment.scenario.xpReward || 100
    await rewardXpAndProgressQuests(
      userId,
      xpReward,
      "community_assignment",
      assignment.scenario.title,
      assignment.scenario.id,
      assignment.scenario.type
    )
  } else {
    await prisma.communityAssignment.update({
      where: { id },
      data: {
        status: "in_progress",
        answers: JSON.stringify({ answers, labState: result.state, stepResults, stepIndex }),
      },
    })
  }

  res.json({
    output: result.output,
    state: { cwd: result.state.cwd, prompt: result.state.prompt },
    stepComplete: stepResult.valid && !labComplete,
    labComplete,
    stepIndex,
    totalSteps,
    currentStep: stepIndex < totalSteps ? steps[stepIndex] : null,
    stepChecks: stepResult.checks,
    validationErrors: stepResult.errors,
    isLab: assignment.scenario.type === "terminal-lab" || assignment.scenario.type === "lesson-lab",
  })
})

// ── Submit quiz answers ──
protectedRouter.post("/api/assignments/:id/submit-quiz", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string
  const { answers: userAnswers } = req.body

  const assignment = await prisma.communityAssignment.findUnique({
    where: { id },
    include: { scenario: true },
  })

  if (!assignment) {
    res.status(404).json({ error: "Not found" })
    return
  }
  if (assignment.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  const config = tryParse(assignment.scenario.config) || {}
  const questions: any[] = (config.questions || []) as any[]
  const results = questions.map((q: any, idx: number) => ({
    question: q.question,
    correct: (userAnswers?.[idx] ?? -1) === q.correctIndex,
    userAnswer: userAnswers?.[idx] ?? null,
    correctAnswer: q.correctIndex,
  }))
  const correctCount = results.filter((r: any) => r.correct).length
  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0

  await prisma.communityAssignment.update({
    where: { id },
    data: {
      status: "completed",
      score,
      maxScore: 100,
      answers: JSON.stringify({ results, userAnswers }),
      completedAt: new Date(),
    },
  })

  const xpReward = assignment.scenario.aiScore || assignment.scenario.xpReward || 100
  await rewardXpAndProgressQuests(
    userId,
    xpReward,
    "community_assignment",
    assignment.scenario.title,
    assignment.scenario.id,
    assignment.scenario.type
  )

  res.json({ score, maxScore: 100, results, correctCount, totalCount: questions.length })
})

// ── Preview exec (no persistence — for inline debugging) ──
protectedRouter.post("/api/community/preview-exec", async (req: Request, res: Response) => {
  const { config, command, state: currentState, stepIndex: currentStepIndex, stepResults: currentStepResults, answers: currentAnswers } = req.body

  if (!command?.trim()) {
    res.status(400).json({ error: "Command is required" })
    return
  }

  const steps: LabStep[] = (config?.steps || []) as LabStep[]
  const envConf = config?.environment || {}

  let state: LabState = currentState ? { ...currentState } : defaultState()
  state = applyEnvironment(state, envConf)

  let stepResults: Record<string, unknown> = currentStepResults || {}
  let answers: any[] = currentAnswers || []
  let stepIndex = currentStepIndex || 0

  const result = executeCommand(command.trim(), state)

  answers.push({
    stepIndex,
    command: command.trim(),
    output: result.output,
    timestamp: new Date().toISOString(),
  })

  const stepResult = validateStep(result.state, steps, stepIndex)
  if (stepResult.valid && stepIndex < steps.length) {
    const stepId = (steps[stepIndex] as any).id || String(stepIndex)
    stepResults[stepId] = {
      passed: true,
      checks: stepResult.checks,
      command: command.trim(),
    }
    stepIndex++
  }

  const totalSteps = steps.length
  const labComplete = totalSteps > 0 && stepIndex >= totalSteps

  res.json({
    output: result.output,
    state: result.state,
    stepComplete: stepResult.valid && !labComplete,
    labComplete,
    stepIndex,
    totalSteps,
    currentStep: stepIndex < totalSteps ? steps[stepIndex] : null,
    stepChecks: stepResult.checks,
    validationErrors: stepResult.errors,
    isLab: true,
  })
})

// ── Preview submit quiz (no persistence — for inline debugging) ──
protectedRouter.post("/api/community/preview-submit-quiz", async (req: Request, res: Response) => {
  const { questions, answers: userAnswers } = req.body

  if (!Array.isArray(questions)) {
    res.status(400).json({ error: "Questions required" })
    return
  }

  const results = questions.map((q: any, idx: number) => ({
    question: q.question,
    correct: (userAnswers?.[idx] ?? -1) === q.correctIndex,
    userAnswer: userAnswers?.[idx] ?? null,
    correctAnswer: q.correctIndex,
  }))
  const correctCount = results.filter((r: any) => r.correct).length
  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0

  res.json({ score, maxScore: 100, results, correctCount, totalCount: questions.length })
})

// ── Creator: assign test to user ──
protectedRouter.post("/api/community/:scenarioId/assign", async (req: Request, res: Response) => {
  const creatorId = req.userId!
  const scenarioId = req.params.scenarioId as string
  const { userId: assigneeId } = req.body

  const scenario = await prisma.communityScenario.findUnique({ where: { id: scenarioId } })
  if (!scenario) {
    res.status(404).json({ error: "Scenario not found" })
    return
  }
  if (scenario.userId !== creatorId) {
    res.status(403).json({ error: "Not your content" })
    return
  }

  const assignee = await prisma.user.findUnique({ where: { id: assigneeId } })
  if (!assignee) {
    res.status(404).json({ error: "User not found" })
    return
  }

  const existing = await prisma.communityAssignment.findUnique({
    where: { scenarioId_userId: { scenarioId, userId: assigneeId } },
  })
  if (existing) {
    res.status(400).json({ error: "Already assigned" })
    return
  }

  const assignment = await prisma.communityAssignment.create({
    data: {
      scenarioId,
      creatorId,
      userId: assigneeId,
      maxScore: scenario.type === "multiple-choice" ? 100 : 0,
    },
  })

  res.json(assignment)
})

// ── Creator: list submissions for a scenario ──
protectedRouter.get("/api/community/:scenarioId/submissions", async (req: Request, res: Response) => {
  const creatorId = req.userId!
  const scenarioId = req.params.scenarioId as string

  const scenario = await prisma.communityScenario.findUnique({ where: { id: scenarioId } })
  if (!scenario || scenario.userId !== creatorId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  const assignments = await prisma.communityAssignment.findMany({
    where: { scenarioId },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  })

  res.json({ submissions: assignments })
})

// ── Creator: get specific submission detail ──
protectedRouter.get("/api/community/:scenarioId/submissions/:userId", async (req: Request, res: Response) => {
  const creatorId = req.userId!
  const scenarioId = req.params.scenarioId as string
  const targetUserId = req.params.userId as string

  const scenario = await prisma.communityScenario.findUnique({ where: { id: scenarioId } })
  if (!scenario || scenario.userId !== creatorId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  const assignment = await prisma.communityAssignment.findUnique({
    where: { scenarioId_userId: { scenarioId, userId: targetUserId } },
    include: { user: { select: { id: true, name: true, email: true } } },
  })

  if (!assignment) {
    res.status(404).json({ error: "No submission" })
    return
  }

  res.json(assignment)
})

// ── Creator: review & set score ──
protectedRouter.post("/api/community/:scenarioId/submissions/:userId/review", async (req: Request, res: Response) => {
  const creatorId = req.userId!
  const scenarioId = req.params.scenarioId as string
  const targetUserId = req.params.userId as string
  const { score, status, feedback } = req.body

  const scenario = await prisma.communityScenario.findUnique({ where: { id: scenarioId } })
  if (!scenario || scenario.userId !== creatorId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }

  const assignment = await prisma.communityAssignment.findUnique({
    where: { scenarioId_userId: { scenarioId, userId: targetUserId } },
  })
  if (!assignment) {
    res.status(404).json({ error: "No submission" })
    return
  }

  const updated = await prisma.communityAssignment.update({
    where: { id: assignment.id },
    data: {
      ...(score !== undefined && { score }),
      ...(status !== undefined && { status }),
      ...(feedback !== undefined && { feedback }),
    },
  })

  res.json(updated)
})

function tryParse(json: string): Record<string, unknown> | null {
  try { return JSON.parse(json) } catch { return null }
}

function applyEnvironment(state: LabState, env: any): LabState {
  if (!env) return state
  const s = { ...state, files: { ...state.files }, docker: { ...state.docker, images: [...state.docker.images] } }

  if (env.files) {
    for (const [path, content] of Object.entries(env.files as Record<string, string>)) {
      s.files[path] = { type: "file", content }
    }
  }

  if (env.dockerImages) {
    for (const img of env.dockerImages as string[]) {
      s.docker.images.push({
        id: img.replace(/[^a-z0-9]/g, ""),
        repository: img,
        tag: "latest",
        size: "128MB",
        created: new Date().toISOString(),
      })
    }
  }

  if (env.envVars) {
    s.environment = { ...s.environment, ...(env.envVars as Record<string, string>) }
  }

  return s
}

export { protectedRouter }
