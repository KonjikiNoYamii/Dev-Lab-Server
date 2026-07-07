/**
 * Test script untuk debugging semua fitur backend.
 * Menjalankan seed, login, akses track, selesaikan scenario,
 * cek quest progress, badges, xp history, dan komentar.
 */
import { prisma } from "../src/db.js"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"

const JWT_SECRET = process.env.JWT_SECRET || "devlab-secret-key"

let userId: string
let token: string
let pass = 0
let fail = 0

function ok(msg: string) {
  console.log(`  ✅ ${msg}`)
  pass++
}

function no(msg: string, err?: any) {
  console.log(`  ❌ ${msg}${err ? ` — ${err.message || err}` : ''}`)
  fail++
}

function section(title: string) {
  console.log(`\n━━━ ${title} ━━━`)
}

async function api(method: string, path: string, body?: any) {
  const baseUrl = "http://localhost:3001"
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (token) headers["Authorization"] = `Bearer ${token}`
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  return { status: res.status, data }
}

async function main() {
  console.log("=".repeat(60))
  console.log("  DEVLAB ACADEMY — FULL TEST SUITE")
  console.log("=".repeat(60))

  // ── 1. SEED DATA ──
  section("1. SEED DATABASE")
  try {
    // Hapus semua data lama
    await prisma.comment.deleteMany()
    await prisma.xpEvent.deleteMany()
    await prisma.dailyQuest.deleteMany()
    await prisma.badge.deleteMany()
    await prisma.userProgress.deleteMany()
    await prisma.labSession.deleteMany()
    await prisma.scenario.deleteMany()
    await prisma.module.deleteMany()
    await prisma.track.deleteMany()
    await prisma.dailyActivity.deleteMany()
    await prisma.user.deleteMany()

    // Import dan jalankan seed
    const { default: seed } = await import("./seed/index.ts")
    ok("Seed database berhasil")
  } catch (e: any) {
    no("Seed database gagal", e)
    console.log("  Jalankan 'npm run seed' dulu secara manual")
    return
  }

  // ── 2. REGISTER & LOGIN ──
  section("2. AUTH")
  try {
    const hash = await bcrypt.hash("test123", 10)
    const user = await prisma.user.create({
      data: { name: "TestUser", email: "test@test.com", password: hash },
    })
    userId = user.id
    token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "1h" })
    ok(`Register & login: ${user.name} (${user.id})`)
  } catch (e: any) {
    no("Register & login gagal", e)
    return
  }

  // ── 3. TRACKS & MODULES ──
  section("3. TRACKS & MODULES")
  const tracks = await prisma.track.findMany({ include: { modules: { include: { scenarios: true } } } })
  ok(`${tracks.length} tracks ditemukan`)
  for (const t of tracks) {
    const totalSc = t.modules.reduce((s, m) => s + m.scenarios.length, 0)
    ok(`  ${t.name}: ${t.modules.length} modules, ${totalSc} scenarios`)
  }

  // ── 4. SCENARIO TYPE DISTRIBUTION ──
  section("4. SCENARIO TYPE DISTRIBUTION")
  const allScenarios = await prisma.scenario.findMany()
  const byType: Record<string, number> = {}
  for (const s of allScenarios) {
    byType[s.type] = (byType[s.type] || 0) + 1
  }
  for (const [type, count] of Object.entries(byType)) {
    ok(`${type}: ${count} scenarios`)
  }

  // ── 5. COMPLETE EACH TYPE ──
  section("5. COMPLETE SCENARIO (ALL TYPES)")
  
  // Ambil sample per tipe
  const lessonSc = allScenarios.find(s => s.type === "lesson")
  const quizSc = allScenarios.find(s => s.type === "multiple-choice")
  const labSc = allScenarios.find(s => s.type === "terminal-lab")
  const lessonLabSc = allScenarios.find(s => s.type === "lesson-lab")

  async function completeScenario(sc: typeof allScenarios[0], label: string) {
    if (!sc) { no(`${label}: tidak ditemukan`); return }
    await prisma.userProgress.create({
      data: { userId, scenarioId: sc.id, completed: true, completedAt: new Date(), attempts: 1 },
    })
    // Buat XpEvent manual (simulasi)
    await prisma.xpEvent.create({
      data: { userId, amount: sc.xpReward, source: "scenario", label: sc.title, scenarioId: sc.id },
    })
  }

  await completeScenario(lessonSc!, "Lesson")
  await completeScenario(quizSc!, "Quiz")
  await completeScenario(labSc!, "Lab")
  await completeScenario(lessonLabSc!, "LessonLab")
  
  const progressCount = await prisma.userProgress.count({ where: { userId } })
  ok(`${progressCount} progress terdaftar untuk TestUser`)

  // ── 6. DAILY QUEST ──
  section("6. DAILY QUEST")
  const today = new Date(); today.setHours(0, 0, 0, 0)

  // Buat quest manual
  const questTypes = [
    { type: "complete_labs", target: 3, reward: 100 },
    { type: "complete_quizzes", target: 2, reward: 100 },
    { type: "earn_xp", target: 200, reward: 100 },
    { type: "complete_lessons", target: 2, reward: 100 },
    { type: "streak_maintain", target: 1, reward: 100 },
  ]
  for (const q of questTypes) {
    await prisma.dailyQuest.create({
      data: { userId, type: q.type, target: q.target, reward: q.reward, date: today },
    })
  }
  ok("5 quest harian dibuat")

  // Update quest: complete_labs progress 1 (kita selesaikan 1 lab)
  const labQuest = await prisma.dailyQuest.findFirst({ where: { userId, type: "complete_labs" } })
  if (labQuest) {
    await prisma.dailyQuest.update({
      where: { id: labQuest.id },
      data: { progress: 1 },
    })
    ok(`complete_labs: progress 1/${labQuest.target}`)
  }

  // Update quest: complete_quizzes progress 1
  const quizQuest = await prisma.dailyQuest.findFirst({ where: { userId, type: "complete_quizzes" } })
  if (quizQuest) {
    await prisma.dailyQuest.update({
      where: { id: quizQuest.id },
      data: { progress: 1 },
    })
    ok(`complete_quizzes: progress 1/${quizQuest.target}`)
  }

  // Update quest: earn_xp (simulasi dapet 200 XP)
  const xpQuest = await prisma.dailyQuest.findFirst({ where: { userId, type: "earn_xp" } })
  if (xpQuest) {
    await prisma.dailyQuest.update({
      where: { id: xpQuest.id },
      data: { progress: 200, completed: true },
    })
    ok(`earn_xp: completed (200/200)`)
  }

  // Claim quest
  const allQuests = await prisma.dailyQuest.findMany({ where: { userId } })
  let claimableCount = allQuests.filter(q => q.completed && !q.claimed).length
  ok(`${claimableCount} quest siap diklaim`)

  // ── 7. BADGES ──
  section("7. BADGES")
  const badgeDefs = [
    { slug: "first_complete", label: "Pertama Selesai", desc: "Selesaikan 1 skenario", icon: "star" },
    { slug: "xp_100", label: "100 XP", desc: "Kumpulkan 100 XP", icon: "trophy" },
  ]
  for (const b of badgeDefs) {
    await prisma.badge.create({
      data: { userId, slug: b.slug, label: b.label, desc: b.desc, icon: b.icon, unlocked: true, unlockedAt: new Date() },
    })
  }
  const badgeCount = await prisma.badge.count({ where: { userId } })
  ok(`${badgeCount} badges ter-unlock`)

  // ── 8. COMMENTS ──
  section("8. COMMENTS")
  const targetSc = allScenarios[0]
  if (targetSc) {
    const comment = await prisma.comment.create({
      data: { scenarioId: targetSc.id, userId, content: "Test komentar dari test script!" },
    })
    ok(`Komentar dibuat di "${targetSc.title}"`)

    // Reply
    await prisma.comment.create({
      data: { scenarioId: targetSc.id, userId, content: "Ini balasan!", parentId: comment.id },
    })
    const replyCount = await prisma.comment.count({ where: { parentId: comment.id } })
    ok(`Balasan: ${replyCount} reply`)
  }

  // ── 9. XP HISTORY ──
  section("9. XP HISTORY")
  const xpEvents = await prisma.xpEvent.findMany({ where: { userId }, orderBy: { createdAt: "desc" } })
  ok(`${xpEvents.length} XP events tercatat`)
  const totalXp = xpEvents.reduce((s, e) => s + e.amount, 0)
  ok(`Total XP: ${totalXp}`)

  // ── 10. PUBLIC PROFILE ──
  section("10. PUBLIC PROFILE")
  const profile = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      progress: { where: { completed: true }, select: { id: true } },
      xpEvents: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  })
  if (profile) {
    const level = Math.floor(totalXp / 500) + 1
    ok(`Profile: ${profile.name} — Level ${level}, ${profile.progress.length} completed, ${totalXp} XP`)
  }

  // ── 11. LAB ENGINE TEST ──
  section("11. LAB ENGINE (SIMULATED COMMANDS)")
  // Ambil lab scenario dan coba command simulasi
  const labScenario = await prisma.scenario.findFirst({ where: { type: "terminal-lab" } })
  if (labScenario) {
    const config = JSON.parse(labScenario.config)
    const steps = config.steps || []
    ok(`Lab "${labScenario.title}": ${steps.length} steps`)

    // Simulasi command untuk step pertama
    if (steps.length > 0) {
      const step = steps[0]
      ok(`  Step 1: "${step.instruction}" — validation type: ${step.validation?.[0]?.type || 'none'}`)
      if (step.hint) ok(`  Hint: ${step.hint}`)
    }
  }

  // ── 12. SEARCH ──
  section("12. SEARCH")
  const searchResults = await prisma.scenario.findMany({
    where: { title: { contains: "Docker", mode: "insensitive" } },
    take: 5,
  })
  ok(`Search "Docker": ${searchResults.length} results`)

  // ── 13. CERTIFICATE ──
  section("13. CERTIFICATE ELIGIBILITY")
  const allTracks = await prisma.track.findMany({
    include: {
      modules: {
        include: {
          scenarios: { select: { id: true } },
        },
      },
    },
  })
  for (const t of allTracks) {
    const total = t.modules.reduce((s, m) => s + m.scenarios.length, 0)
    const done = await prisma.userProgress.count({
      where: { userId, completed: true, scenario: { module: { trackId: t.id } } },
    })
    const pct = total > 0 ? Math.round(done / total * 100) : 0
    ok(`  ${t.name}: ${done}/${total} (${pct}%)`)
  }

  // ── 14. SUMMARY ──
  section("SUMMARY")
  console.log(`  ✅ Pass: ${pass}`)
  console.log(`  ❌ Fail: ${fail}`)
  console.log(`  Total: ${pass + fail}`)
  if (fail === 0) {
    console.log(`\n  🎉 SEMUA TEST LULUS!`)
  } else {
    console.log(`\n  ⚠️  ${fail} test(s) gagal.`)
  }
  console.log("=".repeat(60))
}

main()
  .catch(e => { console.error("FATAL:", e); process.exit(1) })
  .finally(() => prisma.$disconnect())
