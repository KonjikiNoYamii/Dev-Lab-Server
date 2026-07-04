import { LabState, LabStep } from "./types.js"

const GEMINI_ENDPOINT = process.env.GEMINI_ENDPOINT || "http://localhost:8000/v1/chat/completions"
const GEMINI_API_SECRET = process.env.GEMINI_API_SECRET || ""
const AI_MODEL = process.env.AI_MODEL || "nvidia/nemotron-3-ultra-550b-a55b"

interface AIConfig {
  scenarioTitle: string
  scenarioDesc: string
  scenarioInstructions: string
  currentStep: LabStep | null
  stepIndex: number
  totalSteps: number
  commandHistory: { command: string; output: string }[]
  labCompleted: boolean
}

export async function getAIHint(config: AIConfig): Promise<string> {
  const prompt = `Kamu adalah tutor lab untuk platform belajar DevLab Academy. 
User sedang mengerjakan lab dengan detail berikut:

Judul Lab: ${config.scenarioTitle}
Deskripsi: ${config.scenarioDesc}
Instruksi: ${config.scenarioInstructions}

Progress: Step ${config.stepIndex + 1}/${config.totalSteps}

Step saat ini: ${config.currentStep ? config.currentStep.instruction : "Lab selesai"}
Hint default: ${config.currentStep ? config.currentStep.hint : ""}

Command history user:
${config.commandHistory.map(h => `  $ ${h.command}`).join("\n")}

Beri hint yang membantu dalam 1-2 kalimat dalam Bahasa Indonesia. Jangan kasih jawaban langsung, tapi bimbing user untuk menemukan solusi sendiri. Jangan gunakan format markdown atau simbol berlebihan. Cukup teks biasa.`

  return await callGemini(prompt)
}

export async function evaluateAnswer(config: AIConfig, userCommand: string, expectedContext: string): Promise<{ correct: boolean; feedback: string }> {
  const prompt = `Kamu adalah evaluator lab untuk DevLab Academy.

User mengerjakan: ${config.scenarioTitle}
Step saat ini: ${config.currentStep ? config.currentStep.instruction : "N/A"}

Yang dilakukan user: ${userCommand}

Konteks yang diharapkan: ${expectedContext}

Apakah jawaban user sudah benar secara konsep? Jawab dengan format JSON:
{"correct": true/false, "feedback": "Penjelasan dalam 1-2 kalimat Bahasa Indonesia"}
Feedback harus teks biasa tanpa markdown.`

  const response = await callGemini(prompt)
  try {
    return JSON.parse(response)
  } catch {
    return { correct: false, feedback: "Maaf, sedang tidak bisa mengevaluasi jawaban. Coba lagi." }
  }
}

export async function evaluateCommunityContent(params: {
  title: string; desc: string; instructions: string; type: string; difficulty: string
}): Promise<{ score: number; feedback: string }> {
  const prompt = `Kamu adalah evaluator konten DevLab Academy. Evaluasi kualitas materi pembelajaran berikut dan beri skor XP (0-500):

Judul: ${params.title}
Deskripsi: ${params.desc}
Tipe: ${params.type}
Sulit: ${params.difficulty}

Konten:
${params.instructions.slice(0, 2000)}

Beri skor berdasarkan:
- Kelengkapan materi (0-150)
- Kejelasan penjelasan (0-150)
- Struktur dan kerapian (0-100)
- Nilai edukasi (0-100)

Jawab dengan format JSON:
{"score": angka_0_500, "feedback": "Penjelasan singkat dalam 1-2 kalimat Bahasa Indonesia"}

Gunakan teks biasa tanpa markdown. Pastikan score adalah angka integer.`

  const response = await callGemini(prompt)
  try {
    return JSON.parse(response)
  } catch {
    return { score: 50, feedback: "Konten telah dievaluasi. Skor dasar diberikan." }
  }
}

export async function chatWithAI(config: AIConfig, userMessage: string): Promise<string> {
  const prompt = `Kamu adalah AI tutor untuk platform belajar DevLab Academy. Bantu user yang sedang mengerjakan lab.

Judul Lab: ${config.scenarioTitle}
Deskripsi: ${config.scenarioDesc}
Step saat ini (${config.stepIndex + 1}/${config.totalSteps}): ${config.currentStep ? config.currentStep.instruction : "Lab selesai"}

Command history user:
${config.commandHistory.map(h => `  $ ${h.command}`).join("\n")}

Pertanyaan user: ${userMessage}

Jawab dengan bahasa Indonesia yang ramah dan membantu. Jika user bertanya tentang jawaban, bimbing mereka, jangan berikan jawaban langsung. Gunakan teks biasa tanpa markdown. Pisahkan paragraf dengan baris kosong. Jika perlu menampilkan perintah, gunakan tanda kutip biasa.`

  return await callGemini(prompt)
}

export async function generateContent(prompt: string, difficulty?: string, language?: string): Promise<{
  title: string
  desc: string
  instructions: string
  type: string
  tags: string[]
  difficulty: string
  steps: any[]
  questions: any[]
  files: Record<string, string>
  envVars: Record<string, string>
  dockerImages: string[]
  settings: Record<string, number>
  explanation: string
}> {
  const langInstruction = language === 'en' ? 'English' : 'Bahasa Indonesia'
  const diffMap: Record<string, string> = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan' }
  const diffHint = difficulty ? `\nTingkat kesulitan: ${diffMap[difficulty] || difficulty}` : ''

  const systemPrompt = `Kamu adalah asisten yang membuat materi pembelajaran DevLab Academy.
Generate konten pembelajaran dalam ${langInstruction}.${diffHint}
Jawab HANYA dengan JSON valid (tanpa markdown, tanpa format lain):

{
  "title": "Judul konten",
  "desc": "Deskripsi singkat 1-2 kalimat",
  "instructions": "Materi/instruksi dalam markdown (kosongkan jika type lab/quiz)",
  "type": "lesson | terminal-lab | lesson-lab | multiple-choice",
  "tags": ["tag1", "tag2"],
  "difficulty": "beginner | intermediate | advanced",
  "steps": [
    {
      "instruction": "perintah yang harus diketik user",
      "hint": "Hint jika user kesulitan",
      "why": "Penjelasan mengapa step ini penting",
      "validation": [{"type": "command_history", "command": "perintah"}]
    }
  ],
  "questions": [
    {
      "question": "Pertanyaan",
      "options": ["Opsi A", "Opsi B", "Opsi C", "Opsi D"],
      "correctIndex": 0,
      "explanation": "Penjelasan jawaban"
    }
  ],
  "files": { "/path/file": "content" },
  "envVars": { "KEY": "value" },
  "dockerImages": ["image:tag"],
  "settings": { "timeLimit": 30, "maxAttempts": 3, "passingScore": 60 },
  "explanation": "Penjelasan apa yang dibuat dalam 1-2 kalimat Bahasa Indonesia"
}

Aturan:
- Jika type lab: isi steps (array of step objects). WAJIB isi validation tiap step agar user tidak bisa skip.
- Jika type quiz: isi questions (array of question objects)
- Jika type lesson: isi instructions (markdown)
- Judul harus menarik dan deskriptif
- Steps harus relevan dan progresif
- File path absolut, konten realistis dan lengkap
- tags: relevan dengan topik
- HANYA JSON, tidak boleh ada teks lain
- Gunakan ${langInstruction}

Contoh validation yang WAJIB diisi untuk lab step:
- Cek command pernah dijalankan: {"type":"command_history","command":"docker pull nginx"}
- Cek file ada: {"type":"file_exists","path":"/home/project/docker-compose.yml"}
- Cek direktori ada: {"type":"dir_exists","path":"/home/project"}
- Cek file berisi teks: {"type":"file_contains","path":"/home/project/index.html","contains":"<h1>"}
- Cek container running: {"type":"docker_container_running","command":"my-nginx"}`

  let userPrompt = `Buat konten pembelajaran untuk: ${prompt}`
  if (difficulty) userPrompt += `\nTingkat kesulitan: ${difficulty}`
  if (language) userPrompt += `\nBahasa: ${language}`
  const response = await callGeminiRaw(systemPrompt, userPrompt, 120000)

  const parsed: any = extractJSON(response)

  if (!parsed) {
    return {
      title: "Konten Baru",
      desc: "",
      instructions: "",
      type: "lesson",
      tags: [],
      difficulty: "beginner",
      steps: [],
      questions: [],
      files: {},
      envVars: {},
      dockerImages: [],
      settings: { timeLimit: 30, maxAttempts: 3, passingScore: 60 },
      explanation: "Maaf, gagal memproses response AI. Coba lagi dengan deskripsi yang lebih spesifik.",
    }
  }

  return {
    title: parsed.title || "Judul",
    desc: parsed.desc || "",
    instructions: parsed.instructions || "",
    type: parsed.type || "lesson",
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    difficulty: parsed.difficulty || "beginner",
    steps: Array.isArray(parsed.steps) ? parsed.steps : [],
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
    files: parsed.files || {},
    envVars: parsed.envVars || {},
    dockerImages: Array.isArray(parsed.dockerImages) ? parsed.dockerImages : [],
    settings: parsed.settings || { timeLimit: 30, maxAttempts: 3, passingScore: 60 },
    explanation: parsed.explanation || "Konten berhasil dibuat.",
  }
}

function extractJSON(text: string): any {
  try {
    return JSON.parse(text)
  } catch {}

  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0])
    } catch {}
  }

  const codeBlockMatch = text.match(/```(?:json|text)[\s\S]*?\n([\s\S]*?)```/)
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim())
    } catch {}
  }

  return null
}

async function callGemini(prompt: string): Promise<string> {
  try {
    return await callGeminiRaw(
      "Kamu adalah AI tutor DevLab Academy. Jawab dengan bahasa Indonesia. Gunakan teks biasa, jangan markdown atau simbol berlebihan.",
      prompt,
      15000,
    )
  } catch {
    return getFallbackHint()
  }
}

async function callGeminiRaw(systemPrompt: string, userPrompt: string, timeoutMs = 30000): Promise<string> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), timeoutMs)

    const response = await fetch(GEMINI_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(GEMINI_API_SECRET ? { Authorization: `Bearer ${GEMINI_API_SECRET}` } : {}),
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        stream: false,
      }),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!response.ok) {
      console.warn(`Gemini API error: ${response.status}`)
      throw new Error(`API error: ${response.status}`)
    }

    const data = await response.json() as any
    return data.choices?.[0]?.message?.content || ""
  } catch (error) {
    console.warn("Gemini call failed:", error)
    throw error
  }
}

function getFallbackHint(): string {
  return "Coba cek instruksi step lagi, atau lihat hint yang sudah tersedia. Pastikan command yang kamu ketik sesuai dengan yang diminta."
}
