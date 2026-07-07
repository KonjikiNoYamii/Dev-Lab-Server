import { PrismaClient } from "@prisma/client"

export const prisma = new PrismaClient()

export interface LabStep {
  id: string
  instruction: string
  why: string
  hint: string
  expectedOutput: string
  explanation: string
  validation: { type: "file_exists" | "file_contains" | "dir_exists" | "command_history" | "command_exact" | "output_contains" | "docker_image" | "docker_container" | "docker_container_running" | "iptables_rule" | "custom"; path?: string; contains?: string; command?: string }[]
}

export function lesson(title: string, desc: string, sections: any[], order: number, xp = 100, difficulty = "beginner") {
  return { title, desc, order, type: "lesson", xpReward: xp, difficulty, instructions: `Baca materi: ${title}`, config: JSON.stringify({ sections }) }
}

export function quiz(title: string, desc: string, question: string, options: string[], correctIndex: number, explanation: string, order: number, xp = 150, difficulty = "beginner") {
  return { title, desc, order, type: "multiple-choice", xpReward: xp, difficulty, instructions: "Jawab pertanyaan berikut dengan tepat.", config: JSON.stringify({ questions: [{ question, options, correctIndex, explanation }] }) }
}

export interface QuizQuestion {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

export function quizSet(title: string, desc: string, questions: QuizQuestion[], order: number, xp = 150, difficulty = "beginner") {
  return { title, desc, order, type: "multiple-choice", xpReward: xp, difficulty, instructions: "Jawab semua pertanyaan berikut dengan tepat.", config: JSON.stringify({ questions }) }
}

export function exam(title: string, desc: string, options: { questions?: QuizQuestion[]; steps?: LabStep[]; initialCwd?: string; seedFiles?: Record<string, string> }, order: number, xp = 300, difficulty = "advanced") {
  const instr = (options.steps?.length ? "Selesaikan lab praktek, lalu jawab semua pertanyaan ujian." : "Kerjakan ujian akhir dengan teliti. Jawab semua pertanyaan untuk menyelesaikan modul.")
  return { title, desc, order, type: "exam", xpReward: xp, difficulty, instructions: instr, config: JSON.stringify(options) }
}

export function lab(title: string, desc: string, steps: LabStep[], order: number, xp = 200, initialCwd = "/root", real = false, seedFiles?: Record<string, string>, difficulty = "beginner") {
  const extras: any = {}
  if (real) extras.real = true
  if (seedFiles) extras.seedFiles = seedFiles
  return { title, desc, order, type: "terminal-lab", xpReward: xp, difficulty, instructions: `Praktek: ${title}`, config: JSON.stringify({ initialCwd, steps, ...extras }) }
}

export function lessonLab(title: string, desc: string, sections: any[], steps: any[], order: number, xp = 200, difficulty = "beginner") {
  return { title, desc, order, type: "lesson-lab", xpReward: xp, difficulty, instructions: `Materi dan praktek: ${title}`, config: JSON.stringify({ sections, steps }) }
}

export type S = ReturnType<typeof lesson> | ReturnType<typeof exam>

export async function createModule(trackId: string, title: string, desc: string, order: number, xpReward: number, scenarios: S[]) {
  // Upsert module by title+trackId so re-seed is idempotent
  const existing = await prisma.module.findFirst({ where: { trackId, title } })
  const mod = existing
    ? await prisma.module.update({ where: { id: existing.id }, data: { desc, order, xpReward } })
    : await prisma.module.create({ data: { trackId, title, desc, order, xpReward } })

  for (let i = 0; i < scenarios.length; i++) {
    const s = scenarios[i]
    const existingScenario = await prisma.scenario.findFirst({ where: { moduleId: mod.id, title: s.title } })
    if (existingScenario) {
      await prisma.scenario.update({
        where: { id: existingScenario.id },
        data: { ...s, moduleId: mod.id, order: i + 1 },
      })
    } else {
      await prisma.scenario.create({ data: { ...s, moduleId: mod.id, order: i + 1 } })
    }
  }
}

export interface ModuleDef {
  title: string
  desc: string
  order: number
  xpReward: number
  scenarios: S[]
}
