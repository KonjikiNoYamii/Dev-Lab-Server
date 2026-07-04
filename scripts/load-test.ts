/**
 * Load test — simulasi traffic production
 *
 * Usage:
 *   1. Jalankan server: cd backend && npm run dev
 *   2. Jalankan load test: npx tsx scripts/load-test.ts
 *
 * Mensimulasikan:
 *   - Login user (10 akun)
 *   - Browse lowongan, komunitas, tracks
 *   - Lihat detail lowongan & detail komunitas
 *   - Apply ke lowongan
 *   - Like konten komunitas
 *
 * Setiap siklus = 1 user melakukan ~8 request secara berurutan.
 * Concurrency diatur via --concurrent (default 5).
 */

const BASE = process.env.BASE_URL || "http://localhost:3001"
const CONCURRENT = parseInt(process.env.CONCURRENT || "5", 10)
const CYCLES = parseInt(process.env.CYCLES || "3", 10)

const USERS = [
  { email: "ahmad@example.com", password: "password123" },
  { email: "sinta@example.com", password: "password123" },
  { email: "budi@example.com", password: "password123" },
  { email: "rina@example.com", password: "password123" },
  { email: "dimas@example.com", password: "password123" },
  { email: "maya@example.com", password: "password123" },
  { email: "rizky@example.com", password: "password123" },
  { email: "lestari@example.com", password: "password123" },
  { email: "adi@example.com", password: "password123" },
  { email: "fitri@example.com", password: "password123" },
]

interface Stats {
  total: number
  success: number
  failed: number
  errors: Record<string, number>
  durations: number[]
}

const stats: Stats = { total: 0, success: 0, failed: 0, errors: {}, durations: [] }
const errorsLock = new Set<string>()

function record(endpoint: string, ok: boolean, ms: number) {
  stats.total++
  stats.durations.push(ms)
  if (ok) stats.success++
  else {
    stats.failed++
    const key = endpoint.replace(/\?.*$/, "").replace(/\/[a-z0-9]{20,}/, "/:id")
    stats.errors[key] = (stats.errors[key] || 0) + 1
  }
}

function log(msg: string) {
  process.stdout.write(msg + "\n")
}

async function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms))
}

async function req(method: string, path: string, body?: unknown, cookie?: string): Promise<{ ok: boolean; status: number; data?: any; cookie?: string }> {
  const start = Date.now()
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (cookie) headers["Cookie"] = cookie

  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      redirect: "manual",
    })
    const ms = Date.now() - start
    let setCookie: string | undefined = undefined
    const raw = res.headers.get("set-cookie")
    if (raw) setCookie = raw.split(";")[0] // just name=value, strip attributes
    let data: any = undefined
    try { data = await res.json() } catch {}

    const ok = res.status < 500 && res.status !== 429
    record(path, ok, ms)
    if (!ok && !errorsLock.has(path)) {
      errorsLock.add(path)
      log(`  ⚠ ${method} ${path} → ${res.status} ${data?.error || ""}`)
    }
    return { ok, status: res.status, data, cookie: setCookie }
  } catch (e: any) {
    const ms = Date.now() - start
    record(path, false, ms)
    log(`  ✗ ${method} ${path} → NETWORK ERROR: ${e.message}`)
    return { ok: false, status: 0 }
  }
}

async function userSession(userIdx: number): Promise<void> {
  const user = USERS[userIdx]

  // 1. Login
  const login = await req("POST", "/api/auth/login", { email: user.email, password: user.password })
  if (!login.ok || !login.cookie) {
    log(`  ✗ User ${user.email} login → ${login.status} ${login.data?.error || ""} — skip`)
    return
  }
  const c = login.cookie

  // 2. Browse jobs
  await req("GET", "/api/jobs?limit=10", undefined, c)

  // 3. Browse community
  await req("GET", "/api/community?sort=hot&limit=10", undefined, c)

  // 4. Trending
  await req("GET", "/api/community/trending", undefined, c)

  // 5. Get tracks
  await req("GET", "/api/tracks", undefined, c)

  // 6. Get my profile
  await req("GET", "/api/user/profile", undefined, c)

  // 7. Get one job detail
  const jobs = await req("GET", "/api/jobs?limit=1", undefined, c)
  if (jobs.ok && jobs.data?.results?.[0]) {
    const jobId = jobs.data.results[0].id
    await req("GET", `/api/jobs/${jobId}`, undefined, c)

    // 8. Apply (might fail if already applied — that's OK)
    await req("POST", `/api/jobs/${jobId}/apply`, { message: "Saya tertarik dengan lowongan ini." }, c)
  }

  // 9. Get one community detail
  const comm = await req("GET", "/api/community?limit=1&sort=newest", undefined, c)
  if (comm.ok && comm.data?.results?.[0]) {
    const commId = comm.data.results[0].id
    await req("GET", `/api/community/${commId}`, undefined, c)

    // 10. Like toggle
    await req("POST", `/api/community/${commId}/like`, undefined, c)
  }

  // 11. Get my applications
  await req("GET", "/api/user/applications", undefined, c)

  // 12. Health check
  await req("GET", "/api/health", undefined, c)
}

async function main() {
  log(`\n🔧 Load Test Configuration:`)
  log(`   BASE_URL:   ${BASE}`)
  log(`   CONCURRENT: ${CONCURRENT} users at a time`)
  log(`   CYCLES:     ${CYCLES} iterations`)
  log(`   USERS:      ${USERS.length} accounts\n`)

  const startTime = Date.now()

  for (let cycle = 1; cycle <= CYCLES; cycle++) {
    log(`\n── Cycle ${cycle}/${CYCLES} ──`)

    const batches: Promise<void>[] = []
    for (let u = 0; u < USERS.length; u++) {
      batches.push(userSession(u))
      if (batches.length >= CONCURRENT) {
        await Promise.all(batches)
        batches.length = 0
        await sleep(100) // cooldown
      }
    }
    if (batches.length > 0) await Promise.all(batches)

    await sleep(500)
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)
  const avg = stats.durations.length > 0
    ? (stats.durations.reduce((a, b) => a + b, 0) / stats.durations.length).toFixed(0)
    : "0"

  log(`\n═══════════ HASIL LOAD TEST ═══════════`)
  log(`   Durasi:     ${elapsed}s`)
  log(`   Total req:  ${stats.total}`)
  log(`   Sukses:     ${stats.success}`)
  log(`   Gagal:      ${stats.failed}`)
  log(`   Rata-rata:  ${avg}ms per request`)
  log(`   Req/detik:  ${(stats.total / parseFloat(elapsed)).toFixed(1)}`)
  log(`═══════════════════════════════════════`)

  if (Object.keys(stats.errors).length > 0) {
    log(`\n⚠ Errors by endpoint:`)
    for (const [ep, count] of Object.entries(stats.errors).sort((a, b) => b[1] - a[1])) {
      log(`   ${ep}: ${count}x`)
    }
  }

  process.exit(stats.failed === 0 ? 0 : 1)
}

main()
