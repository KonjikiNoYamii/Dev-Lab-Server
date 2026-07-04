import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { rewardXpAndProgressQuests } from "./questHelper.js"

const publicRouter = Router()
const protectedRouter = Router()

// Public: Get all tech articles (no auth required)
publicRouter.get("/api/tech-articles", async (req: Request, res: Response) => {
  const articles = await prisma.techArticle.findMany({
    orderBy: { createdAt: "desc" },
    include: { author: { select: { id: true, name: true, avatar: true } } },
  })

  const formatted = articles.map(art => {
    let options: string[] = []
    try { options = JSON.parse(art.quizOptions) } catch {}
    return {
      ...art,
      quizOptions: options,
      author: art.author || undefined,
      tags: art.tags ? art.tags.split(",").filter(Boolean) : [],
    }
  })

  res.json(formatted)
})

// Protected: Get current user's quiz results for all articles
protectedRouter.get("/api/tech-articles/my-results", async (req: Request, res: Response) => {
  const userId = req.userId!
  const results = await prisma.techArticleQuizResult.findMany({
    where: { userId },
    select: { articleId: true, correct: true },
  })
  const map: Record<string, boolean> = {}
  results.forEach(r => { map[r.articleId] = r.correct })
  res.json(map)
})

// Protected: Answer quiz on tech article to earn XP
protectedRouter.post("/api/tech-articles/:id/quiz", async (req: Request, res: Response) => {
  const userId = req.userId!
  const articleId = req.params.id as string
  const { answerIndex } = req.body

  if (typeof answerIndex !== "number") {
    res.status(400).json({ error: "answerIndex wajib berupa angka" })
    return
  }

  const article = await prisma.techArticle.findUnique({ where: { id: articleId } })
  if (!article) {
    res.status(404).json({ error: "Artikel tidak ditemukan" })
    return
  }

  // Cek existing result — kalau sudah benar, tolak
  const existing = await prisma.techArticleQuizResult.findUnique({
    where: { userId_articleId: { userId, articleId } },
  })
  if (existing && existing.correct) {
    res.json({
      correct: true,
      correctIndex: article.quizCorrectIndex,
      explanation: "Kamu sudah menjawab benar sebelumnya!",
      alreadyCompleted: true,
    })
    return
  }

  const isCorrect = answerIndex === article.quizCorrectIndex

  // Upsert result
  await prisma.techArticleQuizResult.upsert({
    where: { userId_articleId: { userId, articleId } },
    update: { correct: isCorrect },
    create: { userId, articleId, correct: isCorrect },
  })

  if (isCorrect) {
    await rewardXpAndProgressQuests(
      userId,
      20,
      "tech_hub",
      `Kuis: ${article.title}`,
      article.id,
      "multiple-choice"
    )
  }

  let explanation: string
  if (isCorrect) {
    explanation = article.quizExplanation || `✅ Benar! +20 XP diperoleh.`
  } else {
    const correctLetter = String.fromCharCode(65 + article.quizCorrectIndex)
    explanation = article.quizExplanation || `Jawaban yang benar adalah ${correctLetter}.`
  }

  res.json({
    correct: isCorrect,
    correctIndex: article.quizCorrectIndex,
    explanation,
    alreadyCompleted: false,
  })
})

export { publicRouter, protectedRouter }
