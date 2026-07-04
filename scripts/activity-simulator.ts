/**
 * Activity Simulator — Mensimulasikan user aktif berkelanjutan
 *
 * Usage:   npm run simulate
 * Config:  USERS=40  ACTIONS_PER_MIN=30  npm run simulate
 *
 * Setiap user login dan melakukan actions secara random.
 * Dashboard real-time menampilkan metrik langsung di terminal.
 *
 * Actions tersedia (14 jenis):
 *   Read: Browse/View Jobs, Browse/View Community, Profile, Applications,
 *         Tracks, Trending, View User Profile, Search Candidates, Health
 *   Write: Apply Job, Like, Comment, Create Scenario, Publish Scenario,
 *          Update Profile, Toggle OpenToWork, Complete Progress,
 *          Answer Tech Quiz, Claim Quest, Unlock Badge, Flag Content
 */

import "dotenv/config"

const BASE = process.env.BASE_URL || "http://127.0.0.1:3001"
const MAX_USERS = Math.min(parseInt(process.env.USERS || "40", 10), 50)
const TARGET_APM = parseInt(process.env.ACTIONS_PER_MIN || "30", 10)
const SIM_PASSWORD = process.env.SIM_PASSWORD || "password123"

// ── Types ──
interface Session {
  email: string
  cookie: string
  active: boolean
  lastAction: number
  actions: number
}

interface Metric {
  ts: number
  ok: boolean
  ms: number
  ep: string
  user: string
  action: string
}

// ── State ──
const sessions: Session[] = []
const recentMetrics: Metric[] = []
let totalActions = 0
let successCount = 0
let failCount = 0
let rateLimited = 0
let startTime = Date.now()
let dashboardInterval: ReturnType<typeof setInterval> | null = null

// ── HTTP helper ──
async function req(s: Session, method: string, path: string, body?: unknown): Promise<{ ok: boolean; status: number; data?: any }> {
  const start = Date.now()
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (s.cookie) headers["Cookie"] = s.cookie
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    })
    const ms = Date.now() - start
    const ok = res.ok
    let data: any = undefined
    try { data = await res.json() } catch {}

    recentMetrics.push({ ts: Date.now(), ok, ms, ep: path.replace(/\?.*$/, ""), user: s.email, action: "" })
    if (recentMetrics.length > 2000) recentMetrics.splice(0, recentMetrics.length - 2000)

    totalActions++
    if (ok) successCount++
    else if (res.status === 429) { rateLimited++; failCount++ }
    else failCount++

    return { ok, status: res.status, data }
  } catch (e: any) {
    recentMetrics.push({ ts: Date.now(), ok: false, ms: 0, ep: path, user: s.email, action: "" })
    totalActions++
    failCount++
    return { ok: false, status: 0 }
  }
}

// ── Cached Data ──
let cachedJobs: any[] = []
let cachedCommunity: any[] = []
let cachedUsers: { id: string; email: string; name: string }[] = []
let cachedTechArticles: any[] = []
let lastCacheRefresh = 0
let emailsDiscovered = false

async function discoverEmails() {
  if (emailsDiscovered) return
  emailsDiscovered = true
  try {
    const r = await fetch(`${BASE}/api/users`, { signal: AbortSignal.timeout(5000) })
    if (!r.ok) return
    const data = await r.json()
    const results = data.results || data.data || []
    cachedUsers = results.map((u: any) => ({ id: u.id, email: u.email, name: u.name }))
    if (cachedUsers.length > 0) console.log(`   Discovered ${cachedUsers.length} users from server`)
  } catch {}
}

async function refreshCache() {
  if (Date.now() - lastCacheRefresh < 60000) return
  lastCacheRefresh = Date.now()
  try {
    const [jr, cr, tr] = await Promise.all([
      fetch(`${BASE}/api/jobs?limit=30`, { signal: AbortSignal.timeout(5000) }).then(r => r.ok ? r.json() : { results: [] }),
      fetch(`${BASE}/api/community?sort=newest&limit=50`, { signal: AbortSignal.timeout(5000) }).then(r => r.ok ? r.json() : { results: [] }),
      fetch(`${BASE}/api/tech-articles`, { signal: AbortSignal.timeout(5000) }).then(r => r.ok ? r.json() : []),
    ])
    cachedJobs = jr.results || []
    cachedCommunity = cr.results || []
    cachedTechArticles = Array.isArray(tr) ? tr : tr.results || []
  } catch {}
}

// ── Helpers ──
function pick<T>(arr: T[]): T | undefined {
  if (!arr.length) return undefined
  return arr[Math.floor(Math.random() * arr.length)]
}

function userEmails(): string[] {
  return cachedUsers.map(u => u.email)
}

// ── Action: Browse Jobs ──
async function actionBrowseJobs(s: Session) {
  const sort = ["newest","oldest","popular"][Math.floor(Math.random() * 3)]
  const type = ["","full-time","part-time","internship","contract"][Math.floor(Math.random() * 5)]
  await req(s, "GET", `/api/jobs?sort=${sort}${type ? `&type=${type}` : ""}&limit=10`)
}

// ── Action: View Job ──
async function actionViewJob(s: Session) {
  const job = pick(cachedJobs)
  if (!job) { await actionBrowseJobs(s); return }
  await req(s, "GET", `/api/jobs/${job.id}`)
}

// ── Action: Apply Job ──
async function actionApplyJob(s: Session) {
  const job = pick(cachedJobs)
  if (!job) return
  const msgs = [
    "Saya tertarik dengan posisi ini.","Pengalaman saya sesuai.",
    "Saya ingin bergabung dengan tim Anda.","Mohon pertimbangkan lamaran saya.",
    "Saya sangat antusias dengan opportunity ini.","Skillset saya cocok dengan requirement."
  ]
  await req(s, "POST", `/api/jobs/${job.id}/apply`, { message: pick(msgs) })
}

// ── Action: Browse Community ──
async function actionBrowseCommunity(s: Session) {
  const sort = ["newest","hot","popular","oldest"][Math.floor(Math.random() * 4)]
  await req(s, "GET", `/api/community?sort=${sort}&limit=10`)
}

// ── Action: View Community ──
async function actionViewCommunity(s: Session) {
  const sc = pick(cachedCommunity)
  if (!sc) { await actionBrowseCommunity(s); return }
  await req(s, "GET", `/api/community/${sc.id}`)
}

// ── Action: Like Content ──
async function actionLike(s: Session) {
  const sc = pick(cachedCommunity)
  if (!sc) return
  await req(s, "POST", `/api/community/${sc.id}/like`)
}

// ── Action: Comment ──
async function actionComment(s: Session) {
  const sc = pick(cachedCommunity)
  if (!sc) return
  const comments = [
    "Mantap!","Keren banget!","Terima kasih!","Sangat membantu!",
    "Recommended!","Nice tutorial!","Luar biasa!","Tolong buat part 2!",
    "Saya baru belajar dan ini sangat berguna.","Penjelasannya jelas dan terstruktur."
  ]
  await req(s, "POST", `/api/community/${sc.id}/comments`, { content: pick(comments) })
}

// ── Action: Create Community Scenario ──
async function actionCreateScenario(s: Session) {
  const titles = [
    "Cara deploy aplikasi Node.js di AWS EC2",
    "Tutorial Docker Compose untuk pemula",
    "Belajar CI/CD dengan GitHub Actions",
    "Tips & trik menggunakan Kubernetes",
    "Monitoring server dengan Prometheus dan Grafana",
    "Optimasi performa database PostgreSQL",
    "Pengenalan Infrastructure as Code dengan Terraform",
    "Setup logging ELK Stack lengkap",
    "Automasi deployment dengan Ansible",
    "Belajar Golang untuk backend engineer",
    "Membangun REST API dengan Express.js",
    "Panduan lengkap Microservices",
    "Testing otomatis dengan Jest",
    "Belajar GraphQL untuk pemula",
    "Implementasi Redis untuk caching",
  ]
  const descs = [
    "Panduan step-by-step untuk memulai.",
    "Tutorial lengkap dengan contoh kode.",
    "Artikel ini membahas konsep dasar dan implementasi.",
    "Pengalaman saya belajar teknologi ini selama 3 bulan.",
    "Best practices yang perlu diketahui setiap engineer.",
  ]
  const types = ["lesson","terminal-lab","lesson-lab","multiple-choice"]
  const difficulties = ["beginner","intermediate","advanced"]
  await req(s, "POST", "/api/community", {
    title: pick(titles),
    desc: pick(descs),
    instructions: "Ikuti langkah-langkah di bawah ini dengan teliti.",
    type: pick(types),
    difficulty: pick(difficulties),
    visibility: "public",
  })
}

// ── Action: Publish Scenario (toggle) ──
async function actionPublishScenario(s: Session) {
  // Find own scenarios by calling profile or using cached community
  if (!cachedCommunity.length) return
  // Use the same community cache to find user's own scenarios
  const isOwn = (sc: any) => sc.email === s.email || sc.user?.email === s.email
  const own = cachedCommunity.filter(isOwn)
  // If none found, just pick a random one
  const sc = own.length > 0 ? pick(own) : pick(cachedCommunity)
  if (!sc) return
  await req(s, "POST", `/api/community/${sc.id}/publish`)
}

// ── Action: Update Profile ──
async function actionUpdateProfile(s: Session) {
  const titles = [
    "Full Stack Developer","DevOps Engineer","Backend Developer",
    "Frontend Developer","Cloud Engineer","System Administrator",
    "Security Analyst","Data Engineer","Solutions Architect",
  ]
  await req(s, "PATCH", "/api/user/profile", {
    title: pick(titles),
  })
}

// ── Action: Toggle Open To Work ──
async function actionToggleOpenToWork(s: Session) {
  await req(s, "PATCH", "/api/user/open-to-work", {
    openToWork: Math.random() > 0.5,
  })
}

// ── Action: Complete Progress ──
async function actionCompleteProgress(s: Session) {
  // Get a random published scenario from tracks
  try {
    const tr = await fetch(`${BASE}/api/tracks`, {
      headers: { Cookie: s.cookie },
      signal: AbortSignal.timeout(5000),
    })
    if (!tr.ok) return
    const tracks = await tr.json()
    const allScenarios: any[] = []
    for (const t of tracks.results || tracks.data || tracks) {
      for (const m of t.modules || []) {
        for (const sc of m.scenarios || []) {
          allScenarios.push(sc)
        }
      }
    }
    const sc = pick(allScenarios)
    if (!sc) return
    const score = Math.floor(Math.random() * 41) + 60 // 60-100
    await req(s, "POST", "/api/progress", { scenarioId: sc.id, score })
  } catch {}
}

// ── Action: Answer Tech Quiz ──
async function actionAnswerTechQuiz(s: Session) {
  const article = pick(cachedTechArticles)
  if (!article || !article.quizCorrectIndex === undefined) return
  const answerIndex = Math.random() > 0.6 ? article.quizCorrectIndex : Math.floor(Math.random() * 4)
  await req(s, "POST", `/api/tech-articles/${article.id}/quiz`, { answerIndex })
}

// ── Action: Claim Quest ──
async function actionClaimQuest(s: Session) {
  // Fetch user's quests first (authenticated)
  const r = await req(s, "GET", "/api/quests")
  if (!r.ok || !r.data) return
  const quests = Array.isArray(r.data) ? r.data : r.data.results || r.data.quests || []
  const completed = quests.filter((q: any) => q.completed && !q.claimed)
  const quest = pick(completed.length > 0 ? completed : quests)
  if (!quest) return
  await req(s, "POST", `/api/quests/${quest.id}/claim`)
}

// ── Action: Unlock Badge ──
async function actionUnlockBadge(s: Session) {
  const slugs = ["first_complete","streak_3","xp_100","all_fundamentals"]
  await req(s, "POST", `/api/badges/${pick(slugs)}/unlock`)
}

// ── Action: Flag Content ──
async function actionFlagContent(s: Session) {
  const sc = pick(cachedCommunity)
  if (!sc) return
  const reasons = [
    "Konten tidak sesuai","Informasi kadaluarsa","Spam",
    "Tidak relevan","Konten duplikat",
  ]
  await req(s, "POST", `/api/community/${sc.id}/flag`, { reason: pick(reasons) })
}

// ── Existing read actions ──
async function actionProfile(s: Session) {
  await req(s, "GET", "/api/user/profile")
}

async function actionApplications(s: Session) {
  await req(s, "GET", "/api/user/applications")
}

async function actionTracks(s: Session) {
  await req(s, "GET", "/api/tracks")
}

async function actionTrending(s: Session) {
  await req(s, "GET", "/api/community/trending")
}

async function actionViewUserProfile(s: Session) {
  const user = pick(cachedUsers)
  if (!user) return
  await req(s, "GET", `/api/profile/${user.id}`)
}

async function actionSearchCandidates(s: Session) {
  const qs = ["devops","frontend","backend","security","cloud","network","","fullstack","data","mobile"]
  await req(s, "GET", `/api/company/candidates/search?q=${pick(qs)}&limit=5`)
}

async function actionHealth(s: Session) {
  await req(s, "GET", "/api/health")
}

// ── Action Registry ──
const ACTION_REGISTRY: { name: string; weight: number; fn: (s: Session) => Promise<void> }[] = [
  // Read actions
  { name: "Browse Jobs", weight: 14, fn: actionBrowseJobs },
  { name: "View Job", weight: 8, fn: actionViewJob },
  { name: "Browse Community", weight: 12, fn: actionBrowseCommunity },
  { name: "View Community", weight: 8, fn: actionViewCommunity },
  { name: "Profile", weight: 6, fn: actionProfile },
  { name: "Applications", weight: 4, fn: actionApplications },
  { name: "Tracks", weight: 5, fn: actionTracks },
  { name: "Trending", weight: 5, fn: actionTrending },
  { name: "View User Profile", weight: 4, fn: actionViewUserProfile },
  { name: "Search Candidates", weight: 3, fn: actionSearchCandidates },
  { name: "Health", weight: 2, fn: actionHealth },
  // Write actions
  { name: "Apply Job", weight: 4, fn: actionApplyJob },
  { name: "Like", weight: 6, fn: actionLike },
  { name: "Comment", weight: 4, fn: actionComment },
  { name: "Create Scenario", weight: 3, fn: actionCreateScenario },
  { name: "Publish Scenario", weight: 2, fn: actionPublishScenario },
  { name: "Update Profile", weight: 3, fn: actionUpdateProfile },
  { name: "Toggle OpenToWork", weight: 2, fn: actionToggleOpenToWork },
  { name: "Complete Progress", weight: 3, fn: actionCompleteProgress },
  { name: "Answer Tech Quiz", weight: 3, fn: actionAnswerTechQuiz },
  { name: "Claim Quest", weight: 2, fn: actionClaimQuest },
  { name: "Unlock Badge", weight: 2, fn: actionUnlockBadge },
  { name: "Flag Content", weight: 1, fn: actionFlagContent },
]

function pickAction() {
  const totalWeight = ACTION_REGISTRY.reduce((a, b) => a + b.weight, 0)
  let r = Math.random() * totalWeight
  for (const a of ACTION_REGISTRY) {
    r -= a.weight
    if (r <= 0) return a
  }
  return ACTION_REGISTRY[0]
}

// ── Dashboard ──
function renderDashboard() {
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(0)
  const rps = totalActions / Math.max(1, parseInt(elapsed))
  const activeSessions = sessions.filter(s => s.active).length

  const now = Date.now()
  const recent = recentMetrics.filter(m => now - m.ts < 10000)
  const avgMs = recent.length ? Math.round(recent.reduce((a, b) => a + b.ms, 0) / recent.length) : 0
  const recentOk = recent.filter(m => m.ok).length
  const recentTotal = recent.length
  const successRate = recentTotal > 0 ? Math.round((recentOk / recentTotal) * 100) : 100

  // Error endpoints in last 60s
  const lastMin = recentMetrics.filter(m => now - m.ts < 60000 && !m.ok)
  const errorCounts: Record<string, number> = {}
  for (const m of lastMin) {
    if (m.ep) errorCounts[m.ep] = (errorCounts[m.ep] || 0) + 1
  }

  const last5 = recentMetrics.slice(-5).reverse()

  const lines: string[] = []
  const totalWeight = ACTION_REGISTRY.reduce((a, b) => a + b.weight, 0)

  lines.push("")
  lines.push("╔══════════════════════════════════════════════════════════════╗")
  lines.push("║         DevLab Academy — Activity Simulator (Ctrl+C)        ║")
  lines.push("╠══════════════════════════════════════════════════════════════╣")
  lines.push(`║  Runtime: ${elapsed.padStart(6)}s        Users: ${String(activeSessions).padStart(2)}/${MAX_USERS}               ║`)
  lines.push(`║  Actions: ${String(totalActions).padStart(6)} total   ${rps.toFixed(1).padStart(5)}/detik               ║`)
  lines.push("╠══════════════════════════════════════════════════════════════╣")
  lines.push(`║  ✅ Success:  ${String(successCount).padStart(5)}           ❌ Fail: ${String(failCount).padStart(4)}          ║`)
  lines.push(`║  🚫 Rate Ltd: ${String(rateLimited).padStart(4)}           ⏱ Latency: ${String(avgMs).padStart(4)}ms      ║`)
  lines.push(`║  📊 Success Rate (10s): ${String(successRate).padStart(2)}%                             ║`)
  lines.push("╠══════════════════════════════════════════════════════════════╣")

  if (Object.keys(errorCounts).length > 0) {
    lines.push("║  Recent errors (60s):                                   ║")
    for (const [ep, count] of Object.entries(errorCounts).slice(0, 3)) {
      lines.push(`║    ${(ep + " ".repeat(45)).slice(0, 45)} ${String(count).padStart(3)}x        ║`)
    }
    lines.push("╠══════════════════════════════════════════════════════════════╣")
  }

  lines.push("║  Latest Actions:                                          ║")
  for (const m of last5) {
    const icon = m.ok ? "✅" : "❌"
    const name = m.action || m.ep.split("/").pop() || ""
    const shortName = name.length > 30 ? name.slice(0, 27) + "..." : name
    const email = m.user.split("@")[0]
    lines.push(`║  ${icon} ${(shortName + " ".repeat(30)).slice(0, 30)} ${(email + " ".repeat(16)).slice(0, 16)} ${String(m.ms).padStart(4)}ms ║`)
  }
  lines.push("╚══════════════════════════════════════════════════════════════╝")

  const output = "\x1B[?25l" + lines.join("\n")
  console.log(output)
}

// ── Simulator Loop ──
async function simulatorLoop() {
  const activeSessions = sessions.filter(s => s.active)
  if (!activeSessions.length) return

  const session = activeSessions[Math.floor(Math.random() * activeSessions.length)]
  await refreshCache()

  const action = pickAction()

  const thinkTime = 200 + Math.random() * 1500
  await new Promise(r => setTimeout(r, thinkTime))

  const metricBefore = recentMetrics.length
  await action.fn(session)
  const metricAfter = recentMetrics.length

  if (metricAfter > metricBefore) {
    const newMetrics = recentMetrics.slice(metricBefore - recentMetrics.length)
    for (const m of newMetrics) m.action = action.name
  }

  session.lastAction = Date.now()
  session.actions++
}

// ── Login ──
async function loginUser(email: string, password: string): Promise<Session | null> {
  try {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    const raw = res.headers.get("set-cookie")
    if (!raw) return null
    const cookie = raw.split(";")[0]
    return { email, cookie, active: true, lastAction: Date.now(), actions: 0 }
  } catch {
    return null
  }
}

async function initSessions() {
  await discoverEmails()

  // Try discovered emails first, then fallback to curriculum seed emails
  const emails = new Set<string>()
  for (const u of cachedUsers) emails.add(u.email)

  // Also try curriculum seed emails
  for (const name of ["ahmad","budi","citra","dedi","eka","fitri","gilang","hana"]) {
    emails.add(`${name}@example.com`)
  }

  const emailList = [...emails].slice(0, MAX_USERS)

  console.log(`\nLogging in ${emailList.length} users...`)

  let loggedIn = 0
  for (const email of emailList) {
    const session = await loginUser(email, SIM_PASSWORD)
    if (session) {
      sessions.push(session)
      loggedIn++
      if (loggedIn % 10 === 0) process.stdout.write(".")
    }
    await new Promise(r => setTimeout(r, 100))
  }

  console.log(`\n${loggedIn}/${emailList.length} users online`)
}

// ── Main ──
async function main() {
  console.log(`\n🔧 Activity Simulator`)
  console.log(`   Server:   ${BASE}`)
  console.log(`   Users:    ${MAX_USERS}`)
  console.log(`   Password: ${SIM_PASSWORD}`)
  console.log(`   Target:   ${TARGET_APM} actions/min`)
  console.log(`   Actions:  ${ACTION_REGISTRY.length} types`)

  try {
    const h = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(3000) })
    if (!h.ok) { console.log("❌ Server not healthy"); process.exit(1) }
  } catch {
    console.log("❌ Cannot reach server at " + BASE)
    process.exit(1)
  }

  await initSessions()
  if (sessions.length === 0) {
    console.log("❌ No sessions could be created")
    process.exit(1)
  }

  await refreshCache()
  startTime = Date.now()

  dashboardInterval = setInterval(renderDashboard, 2000)
  renderDashboard()

  const intervalMs = Math.max(200, Math.round(60000 / TARGET_APM))

  // eslint-disable-next-line no-constant-condition
  while (true) {
    await simulatorLoop()
    const expectedActions = ((Date.now() - startTime) / 60000) * TARGET_APM
    const actualActions = totalActions
    const adjustment = Math.max(0.3, Math.min(3, actualActions / Math.max(1, expectedActions)))
    const wait = Math.round(intervalMs * adjustment)
    await new Promise(r => setTimeout(r, wait))
  }
}

process.on("SIGINT", () => {
  if (dashboardInterval) clearInterval(dashboardInterval)
  console.log("\x1B[?25h\n")
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log("╔════════════════════════════════════════════╗")
  console.log("║         Simulator Stopped                  ║")
  console.log("╠════════════════════════════════════════════╣")
  console.log(`║  Runtime:    ${elapsed.padStart(6)}s                ║`)
  console.log(`║  Actions:    ${String(totalActions).padStart(5)}                   ║`)
  console.log(`║  Sukses:     ${String(successCount).padStart(5)}                   ║`)
  console.log(`║  Gagal:      ${String(failCount).padStart(5)}                   ║`)
  console.log(`║  Rate Ltd:   ${String(rateLimited).padStart(5)}                   ║`)
  if (totalActions > 0) {
    console.log(`║  Rata-rata:  ${Math.round((successCount / totalActions) * 100)}% success rate          ║`)
  }
  console.log("╚════════════════════════════════════════════╝")
  process.exit(0)
})

main().catch(e => {
  if (dashboardInterval) clearInterval(dashboardInterval)
  console.error(e)
  process.exit(1)
})
