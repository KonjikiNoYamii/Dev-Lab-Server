import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

const QUEST_TYPES = [
  { type: "complete_labs", target: 3, reward: 100 },
  { type: "earn_xp", target: 200, reward: 100 },
  { type: "complete_quizzes", target: 2, reward: 100 },
  { type: "complete_lessons", target: 2, reward: 100 },
  { type: "streak_maintain", target: 1, reward: 100 },
  { type: "complete_scenario", target: 1, reward: 100 },
  { type: "debug_streak", target: 3, reward: 150 },
]

router.get("/api/quests", async (req: Request, res: Response) => {
  const userId = req.userId!
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)

  let quests = await prisma.dailyQuest.findMany({
    where: { userId, date: { gte: today, lt: tomorrow } },
  })

  if (quests.length === 0) {
    const shuffled = [...QUEST_TYPES].sort(() => Math.random() - 0.5)
    const selected = shuffled.slice(0, 3)

    const created = await Promise.all(
      selected.map((q) =>
        prisma.dailyQuest.create({
          data: { userId, type: q.type, target: q.target, reward: q.reward, date: today },
        })
      )
    )
    quests = created
  }

  // Auto-complete streak_maintain if the user had activity today
  const hasActivityToday = await prisma.dailyActivity.findUnique({
    where: { userId_date: { userId, date: today } },
  })

  if (hasActivityToday) {
    const streakQuest = quests.find(q => q.type === "streak_maintain" && !q.completed)
    if (streakQuest) {
      const updatedStreak = await prisma.dailyQuest.update({
        where: { id: streakQuest.id },
        data: { progress: 1, completed: true },
      })
      quests = quests.map(q => q.id === streakQuest.id ? updatedStreak : q)
    }
  }

  res.json(quests)
})

router.post("/api/quests/:id/progress", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string
  const { amount = 1 } = req.body

  const quest = await prisma.dailyQuest.findUnique({ where: { id } })
  if (!quest) {
    res.status(404).json({ error: "Quest not found" })
    return
  }
  if (quest.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }
  if (quest.completed) {
    res.json({ message: "Already completed", quest })
    return
  }

  const capped = Math.max(0, Math.min(amount, quest.target - quest.progress))
  const newProgress = quest.progress + capped
  const completed = newProgress >= quest.target

  const updated = await prisma.dailyQuest.update({
    where: { id },
    data: { progress: newProgress, completed },
  })

  res.json(updated)
})

router.post("/api/quests/:id/claim", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const quest = await prisma.dailyQuest.findUnique({ where: { id } })
  if (!quest) {
    res.status(404).json({ error: "Quest not found" })
    return
  }
  if (quest.userId !== userId) {
    res.status(403).json({ error: "Not authorized" })
    return
  }
  if (!quest.completed) {
    res.status(400).json({ error: "Quest not completed" })
    return
  }
  if (quest.claimed) {
    res.json({ message: "Already claimed", quest })
    return
  }

  await prisma.$transaction([
    prisma.dailyQuest.update({
      where: { id },
      data: { claimed: true },
    }),
    prisma.xpEvent.create({
      data: { userId, amount: quest.reward, source: "quest", label: `Reward ${quest.type}` },
    }),
  ])

  const updated = await prisma.dailyQuest.findUnique({ where: { id } })
  res.json(updated)
})

export default router
