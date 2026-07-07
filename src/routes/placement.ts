import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

const PLACEMENT_QUESTIONS = [
  {
    id: "coding_experience",
    question: "Pernahkah Anda menulis kode sebelumnya?",
    options: [
      { value: "never", label: "Belum pernah" },
      { value: "tried", label: "Pernah coba-coba" },
      { value: "courses", label: "Pernah kursus singkat" },
    ],
  },
  {
    id: "terminal_familiarity",
    question: "Apakah Anda familiar dengan command line / terminal?",
    options: [
      { value: "yes", label: "Ya" },
      { value: "no", label: "Tidak" },
      { value: "dont_know", label: "Tidak tahu apa itu" },
    ],
  },
  {
    id: "git_familiarity",
    question: "Pernah menggunakan Git / GitHub?",
    options: [
      { value: "yes", label: "Ya" },
      { value: "no", label: "Tidak" },
    ],
  },
  {
    id: "type_coercion",
    question: 'Coba tebak: apa hasil dari `5 + "3"` jika dijalankan sebagai kode?',
    options: [
      { value: "8", label: "8 (angka)" },
      { value: "53", label: '"53" (string)' },
      { value: "error", label: "Error" },
      { value: "undefined", label: "undefined" },
    ],
  },
  {
    id: "goal",
    question: "Apa tujuan belajar Anda?",
    options: [
      { value: "career", label: "Ganti karier jadi programmer" },
      { value: "personal", label: "Proyek pribadi / hobi" },
      { value: "academic", label: "Persiapan kuliah atau kerja" },
    ],
  },
]

function computeRecommendation(answers: Record<string, string>): { startModule: number; message: string } {
  const codingExp = answers.coding_experience
  const terminalFam = answers.terminal_familiarity
  const gitFam = answers.git_familiarity

  const beginner = codingExp === "never" || terminalFam === "dont_know"
  const experienced = (codingExp === "courses" || codingExp === "tried") && terminalFam === "yes" && gitFam === "yes"

  if (experienced) {
    return {
      startModule: 3,
      message: "Anda sudah cukup familiar! Kami sarankan mulai dari Modul 3 (Version Control dengan Git). Anda tetap bisa mengakses modul sebelumnya kapan saja.",
    }
  }

  if (beginner) {
    return {
      startModule: 1,
      message: "Tenang, semua pernah mulai dari nol! Kami akan mulai dari dasar sekali — Modul 1 (Computational Thinking).",
    }
  }

  return {
    startModule: 2,
    message: "Anda sudah punya sedikit bayangan tentang programming. Mulai dari Modul 2 (Setup Environment & Command Line) agar fondasi makin kuat.",
  }
}

const GOAL_MESSAGES: Record<string, string> = {
  career: "Semangat! Ganti karier memang butuh usaha, tapi kami di sini untuk membantu setiap langkah.",
  personal: "Asyik! Belajar untuk proyek pribadi biasanya yang paling menyenangkan.",
  academic: "Mantap! Persiapan akademik yang matang akan membantu Anda percaya diri nantinya.",
}

router.get("/api/placement", async (req: Request, res: Response) => {
  const userId = req.userId!

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { placementDone: true, placementAnswers: true, recommendedModule: true },
  })

  res.json({
    done: user?.placementDone ?? false,
    answers: user?.placementAnswers,
    recommendedModule: user?.recommendedModule ?? 1,
    questions: user?.placementDone ? [] : PLACEMENT_QUESTIONS,
  })
})

router.post("/api/placement", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { answers } = req.body as { answers: Record<string, string> }

  if (!answers || typeof answers !== "object") {
    res.status(400).json({ error: "Answers required" })
    return
  }

  const required = PLACEMENT_QUESTIONS.map(q => q.id)
  const missing = required.filter(id => !answers[id])
  if (missing.length > 0) {
    res.status(400).json({ error: `Jawaban belum lengkap: ${missing.join(", ")}` })
    return
  }

  const { startModule, message } = computeRecommendation(answers)
  const goalMsg = GOAL_MESSAGES[answers.goal] || ""

  await prisma.user.update({
    where: { id: userId },
    data: {
      placementDone: true,
      placementAnswers: answers,
      recommendedModule: startModule,
    },
  })

  res.json({ done: true, recommendedModule: startModule, message, goalMessage: goalMsg })
})

export default router
