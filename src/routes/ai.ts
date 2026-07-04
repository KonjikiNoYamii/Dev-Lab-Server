import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { getAIHint, evaluateAnswer, chatWithAI } from "../engine/ai.js"
import { LabStep } from "../engine/types.js"

const router = Router()

// POST /api/ai/hint — Get AI-generated hint
router.post("/api/ai/hint", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { scenarioId } = req.body

  if (!scenarioId) {
    res.status(400).json({ error: "scenarioId required" })
    return
  }

  const scenario = await prisma.scenario.findUnique({
    where: { id: scenarioId },
  })

  if (!scenario) {
    res.status(404).json({ error: "Scenario not found" })
    return
  }

  const session = await prisma.labSession.findUnique({
    where: { userId_scenarioId: { userId, scenarioId } },
  })

  const config = JSON.parse(scenario.config)
  const steps: LabStep[] = config.steps || []
  const stepIndex = session?.stepIndex || 0
  const state = session ? JSON.parse(session.state) : null

  const hint = await getAIHint({
    scenarioTitle: scenario.title,
    scenarioDesc: scenario.desc,
    scenarioInstructions: scenario.instructions,
    currentStep: steps[stepIndex] || null,
    stepIndex,
    totalSteps: steps.length,
    commandHistory: state?.commandHistory?.map((h: any) => ({ command: h.command, output: h.output })) || [],
    labCompleted: session?.completed || false,
  })

  res.json({ hint })
})

// POST /api/ai/chat — Chat with AI tutor
router.post("/api/ai/chat", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { scenarioId, message } = req.body

  if (!scenarioId || !message) {
    res.status(400).json({ error: "scenarioId and message required" })
    return
  }

  const scenario = await prisma.scenario.findUnique({
    where: { id: scenarioId },
  })

  if (!scenario) {
    res.status(404).json({ error: "Scenario not found" })
    return
  }

  const session = await prisma.labSession.findUnique({
    where: { userId_scenarioId: { userId, scenarioId } },
  })

  const config = JSON.parse(scenario.config)
  const steps: LabStep[] = config.steps || []
  const stepIndex = session?.stepIndex || 0
  const state = session ? JSON.parse(session.state) : null

  const reply = await chatWithAI({
    scenarioTitle: scenario.title,
    scenarioDesc: scenario.desc,
    scenarioInstructions: scenario.instructions,
    currentStep: steps[stepIndex] || null,
    stepIndex,
    totalSteps: steps.length,
    commandHistory: state?.commandHistory?.map((h: any) => ({ command: h.command, output: h.output })) || [],
    labCompleted: session?.completed || false,
  }, message)

  res.json({ reply })
})

// POST /api/ai/evaluate — Evaluate free-form answer
router.post("/api/ai/evaluate", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { scenarioId, userCommand, expectedContext } = req.body

  if (!scenarioId || !userCommand) {
    res.status(400).json({ error: "scenarioId and userCommand required" })
    return
  }

  const scenario = await prisma.scenario.findUnique({
    where: { id: scenarioId },
  })

  if (!scenario) {
    res.status(404).json({ error: "Scenario not found" })
    return
  }

  const session = await prisma.labSession.findUnique({
    where: { userId_scenarioId: { userId, scenarioId } },
  })

  const config = JSON.parse(scenario.config)
  const steps: LabStep[] = config.steps || []
  const stepIndex = session?.stepIndex || 0
  const state = session ? JSON.parse(session.state) : null

  const result = await evaluateAnswer({
    scenarioTitle: scenario.title,
    scenarioDesc: scenario.desc,
    scenarioInstructions: scenario.instructions,
    currentStep: steps[stepIndex] || null,
    stepIndex,
    totalSteps: steps.length,
    commandHistory: state?.commandHistory?.map((h: any) => ({ command: h.command, output: h.output })) || [],
    labCompleted: session?.completed || false,
  }, userCommand, expectedContext || "")

  res.json(result)
})

export default router
