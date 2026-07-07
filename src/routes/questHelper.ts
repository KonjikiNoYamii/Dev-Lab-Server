import { prisma } from "../db.js"

export async function rewardXpAndProgressQuests(
  userId: string,
  xpAmount: number,
  source: string,
  label: string,
  scenarioId?: string,
  contentType?: string
) {
  // 1. Record daily activity (for streaks)
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const existingActivity = await prisma.dailyActivity.findUnique({
    where: { userId_date: { userId, date: today } },
  })
  if (existingActivity) {
    await prisma.dailyActivity.update({
      where: { id: existingActivity.id },
      data: { xpEarned: existingActivity.xpEarned + xpAmount },
    })
  } else {
    await prisma.dailyActivity.create({
      data: { userId, date: today, xpEarned: xpAmount },
    })
  }

  // 2. Create XpEvent if xpAmount > 0
  if (xpAmount > 0) {
    await prisma.xpEvent.create({
      data: { userId, amount: xpAmount, source, label, scenarioId },
    })
  }

  // 3. Find active daily quests for today
  const tomorrow = new Date(today)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)

  const activeQuests = await prisma.dailyQuest.findMany({
    where: { userId, date: { gte: today, lt: tomorrow }, completed: false },
  })

  // Map contentType to questType
  let questType: string | null = null
  if (contentType === "terminal-lab" || contentType === "lesson-lab") {
    questType = "complete_labs"
  } else if (contentType === "multiple-choice") {
    questType = "complete_quizzes"
  } else if (contentType === "lesson") {
    questType = "complete_lessons"
  }

  // Update specific quest type (e.g. complete_labs, complete_quizzes, complete_lessons)
  if (questType) {
    const match = activeQuests.find(q => q.type === questType)
    if (match) {
      const newProgress = match.progress + 1
      await prisma.dailyQuest.update({
        where: { id: match.id },
        data: { progress: newProgress, completed: newProgress >= match.target },
      })
    }
  }

  // Update earn_xp quest
  if (xpAmount > 0) {
    const xpQuest = activeQuests.find(q => q.type === "earn_xp")
    if (xpQuest) {
      const newProgress = Math.min(xpQuest.progress + xpAmount, xpQuest.target)
      await prisma.dailyQuest.update({
        where: { id: xpQuest.id },
        data: { progress: newProgress, completed: newProgress >= xpQuest.target },
      })
    }
  }

  // Auto-complete streak_maintain if active
  const streakQuest = activeQuests.find(q => q.type === "streak_maintain")
  if (streakQuest) {
    await prisma.dailyQuest.update({
      where: { id: streakQuest.id },
      data: { progress: 1, completed: true },
    })
  }

  // complete_scenario: any scenario completion counts
  if (scenarioId) {
    const scenarioQuest = activeQuests.find(q => q.type === "complete_scenario")
    if (scenarioQuest) {
      await prisma.dailyQuest.update({
        where: { id: scenarioQuest.id },
        data: { progress: scenarioQuest.progress + 1, completed: true },
      })
    }
  }

  // debug_streak: complete a scenario whose title contains "bug" or "debug"
  if (scenarioId) {
    const debugQuest = activeQuests.find(q => q.type === "debug_streak")
    if (debugQuest) {
      const scenario = await prisma.scenario.findUnique({
        where: { id: scenarioId },
        select: { title: true },
      })
      if (scenario) {
        const isDebug = /bug|debug/i.test(scenario.title)
        if (isDebug) {
          const newProgress = debugQuest.progress + 1
          await prisma.dailyQuest.update({
            where: { id: debugQuest.id },
            data: { progress: newProgress, completed: newProgress >= debugQuest.target },
          })
        }
      }
    }
  }
}
