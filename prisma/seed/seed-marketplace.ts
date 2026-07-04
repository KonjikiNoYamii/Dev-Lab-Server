import "dotenv/config"
import { prisma } from "../../src/db.js"
import bcrypt from "bcryptjs"

const HASH = bcrypt.hashSync("password123", 12)

// ── 50 Users ──
const FIRST = ["Ahmad","Budi","Citra","Dedi","Eka","Fitri","Gilang","Hana","Irfan","Joko","Kartika","Lukman","Maya","Nina","Oscar","Putri","Qori","Rizky","Sari","Teguh","Umar","Vina","Wahyu","Xaverius","Yuli","Zaki","Agung","Bella","Chandra","Dian","Eko","Farah","Gita","Hendra","Intan","Jefri","Kurnia","Linda","Miftah","Nadia","Oka","Pramono","Ratna","Sigit","Tika","Usman","Vera","Wulan","Yoga","Zahra"]
const LAST = ["Fauzi","Santoso","Wijaya","Pratama","Anggraini","Hidayat","Putri","Nugroho","Kusuma","Saputra","Utami","Wibowo","Handayani","Gunawan","Setiawan","Lestari","Ramadhan","Permata","Siregar","Nasution"]
const TITLES_OPEN = [
  "Full Stack Developer","DevOps Engineer","Backend Developer","Frontend Developer","Mobile Developer",
  "Cloud Engineer","System Administrator","Network Engineer","Security Analyst","Site Reliability Engineer",
  "Data Engineer","QA Engineer","Solutions Architect","Platform Engineer","Database Administrator",
  "IT Support Specialist","Software Engineer","DevOps Lead","Technical Writer","Product Manager",
]
const TITLES_CLOSED = [
  "Junior Developer","Fresh Graduate","Mahasiswa","System Analyst","IT Manager",
  "Database Administrator","Technical Lead","Scrum Master","Business Analyst","IT Consultant",
]

function generateUsers() {
  const users: { name: string; email: string; title: string; openToWork: boolean }[] = []
  const usedEmails = new Set<string>()
  for (let i = 0; i < 50; i++) {
    const first = FIRST[i % FIRST.length]
    const last = LAST[Math.floor(Math.random() * LAST.length)]
    const name = `${first} ${last}`
    const email = `${first.toLowerCase()}.${last.toLowerCase()}${i > 25 ? i : ""}@example.com`
    if (usedEmails.has(email)) continue
    usedEmails.add(email)
    const openToWork = i < 35 // 35 open, 15 closed
    const titles = openToWork ? TITLES_OPEN : TITLES_CLOSED
    const title = titles[Math.floor(Math.random() * titles.length)]
    users.push({ name, email, title, openToWork })
  }
  return users
}

// ── 10 Companies ──
const COMPANIES = [
  { name: "PT Teknologi Cerdas", email: "hr@teknologicerdas.com", industry: "Teknologi", size: "201-500", verified: true, desc: "Perusahaan teknologi cloud-native dan platform digital untuk enterprise." },
  { name: "PT Finansial Kita", email: "hr@finansialkita.com", industry: "Fintech", size: "51-200", verified: true, desc: "Financial technology untuk pembayaran digital dan investasi." },
  { name: "PT Karya Bangun Teknologi", email: "hr@karyabangun.com", industry: "Teknologi & Properti", size: "501-1000", verified: false, desc: "Konstruksi dan properti yang bertransformasi digital." },
  { name: "PT Sejahtera Konsultan", email: "hr@sejahterakonsultan.com", industry: "IT Konsultan", size: "11-50", verified: true, desc: "Managed services, cloud migration, dan cybersecurity consulting." },
  { name: "PT Ecommerce Nusantara", email: "hr@ecomnusantara.com", industry: "E-commerce", size: "1000+", verified: true, desc: "Platform e-commerce terbesar di Indonesia." },
  { name: "PT Media Digital", email: "hr@mediadigital.com", industry: "Media & Teknologi", size: "51-200", verified: false, desc: "Perusahaan media digital dan content platform." },
  { name: "PT Solusi Kesehatan", email: "hr@solusisehat.com", industry: "Health Tech", size: "11-50", verified: true, desc: "Platform kesehatan digital dan telemedicine." },
  { name: "PT Data Analytics", email: "hr@dataanalytics.com", industry: "Big Data", size: "51-200", verified: true, desc: "Big data analytics dan AI untuk bisnis." },
  { name: "PT Game Studio", email: "hr@gamestudio.com", industry: "Gaming", size: "11-50", verified: false, desc: "Game development studio berbasis di Bandung." },
  { name: "PT Edukasi Teknologi", email: "hr@edukasitek.com", industry: "EdTech", size: "51-200", verified: true, desc: "Platform pendidikan dan pelatihan teknologi." },
]

// ── 30 Jobs (some closed) ──
const JOBS = [
  { c: 0, title: "Senior DevOps Engineer", loc: "Jakarta (Hybrid)", type: "full-time", min: 25000000, max: 40000000, track: ["devops"], active: true, req: ["3+ tahun DevOps","Docker & Kubernetes mahir","CI/CD tools","Terraform","Monitoring stack"] },
  { c: 0, title: "Full Stack Developer", loc: "Remote", type: "full-time", min: 15000000, max: 25000000, track: ["fundamentals","devops"], active: true, req: ["2+ tahun React & Node.js","TypeScript","Database relasional","Git"] },
  { c: 0, title: "Frontend Developer Intern", loc: "Jakarta (On-site)", type: "internship", min: 2000000, max: 4000000, track: ["fundamentals"], active: true, req: ["Mahasiswa aktif","HTML/CSS/JS dasar","Pernah pakai React"] },
  { c: 0, title: "Backend Developer", loc: "Jakarta (Hybrid)", type: "full-time", min: 12000000, max: 20000000, track: ["devops","fundamentals"], active: true, req: ["2+ tahun Node.js/Go","Microservices","PostgreSQL/Redis","Docker"] },
  { c: 0, title: "Junior DevOps Engineer", loc: "Jakarta (Hybrid)", type: "full-time", min: 6000000, max: 10000000, track: ["devops"], active: true, req: ["Fresh graduate max 1th","Linux dasar","Pernah pakai Docker"] },
  { c: 1, title: "Security Engineer", loc: "Jakarta (On-site)", type: "full-time", min: 20000000, max: 35000000, track: ["security"], active: true, req: ["3+ tahun cybersecurity","OWASP","Pentest tools","CEH/OSCP disukai"] },
  { c: 1, title: "Network Engineer", loc: "Jakarta (On-site)", type: "full-time", min: 12000000, max: 20000000, track: ["networking"], active: true, req: ["2+ tahun Network Engineer","TCP/IP, routing, switching","Firewall","Load balancing"] },
  { c: 1, title: "Part Time Security Analyst", loc: "Remote (Part Time)", type: "part-time", min: 5000000, max: 8000000, track: ["security"], active: true, req: ["ELK Stack / SIEM","Log analysis","20 jam/minggu"] },
  { c: 1, title: "Full Stack Developer - Fintech", loc: "Jakarta (Hybrid)", type: "full-time", min: 18000000, max: 30000000, track: ["fundamentals","security"], active: true, req: ["3+ tahun fullstack","Pengalaman fintech disukai","Keamanan aplikasi"] },
  { c: 2, title: "System Administrator", loc: "Bandung (On-site)", type: "full-time", min: 8000000, max: 13000000, track: ["fundamentals","devops"], active: false, req: ["1+ tahun SysAdmin","Linux mahir","Bash scripting","Bersedia on-call"] },
  { c: 2, title: "IT Support Engineer", loc: "Bandung (On-site)", type: "full-time", min: 5000000, max: 8000000, track: ["fundamentals"], active: true, req: ["D3/S1 Teknik Informatika","Jaringan dasar","Troubleshooting"] },
  { c: 3, title: "Cloud Engineer", loc: "Remote", type: "full-time", min: 15000000, max: 25000000, track: ["devops"], active: true, req: ["2+ tahun AWS/GCP/Azure","Terraform","Docker & K8s","Sertifikasi cloud disukai"] },
  { c: 3, title: "DevOps Consultant", loc: "Remote", type: "contract", min: 20000000, max: 35000000, track: ["devops"], active: true, req: ["5+ tahun DevOps","Multi-cloud","GitOps/ArgoCD","Consulting experience"] },
  { c: 3, title: "Security Consultant", loc: "Remote", type: "contract", min: 20000000, max: 40000000, track: ["security"], active: true, req: ["4+ tahun security","Audit & compliance","Pentest","Sertifikasi"] },
  { c: 4, title: "Lead Platform Engineer", loc: "Jakarta (On-site)", type: "full-time", min: 30000000, max: 50000000, track: ["devops"], active: true, req: ["5+ tahun platform engineering","Kubernetes expert","System design","Memimpin tim"] },
  { c: 4, title: "Database Administrator", loc: "Jakarta (Hybrid)", type: "full-time", min: 15000000, max: 25000000, track: ["fundamentals"], active: false, req: ["3+ tahun DBA","PostgreSQL/MySQL","Replication & backup","Performance tuning"] },
  { c: 4, title: "Software Engineer - Checkout", loc: "Jakarta (Hybrid)", type: "full-time", min: 15000000, max: 25000000, track: ["fundamentals","devops"], active: true, req: ["2+ tahun backend","Microservices","High traffic system"] },
  { c: 5, title: "Site Reliability Engineer", loc: "Jakarta (Hybrid)", type: "full-time", min: 20000000, max: 35000000, track: ["devops","networking"], active: true, req: ["3+ tahun SRE","Kubernetes","Observability stack","Incident management"] },
  { c: 5, title: "Frontend Developer - Media", loc: "Jakarta (Hybrid)", type: "full-time", min: 10000000, max: 18000000, track: ["fundamentals"], active: true, req: ["2+ tahun React/Next.js","SSR/SSG","Performance optimization"] },
  { c: 5, title: "DevOps Engineer - Media", loc: "Jakarta (Hybrid)", type: "full-time", min: 15000000, max: 25000000, track: ["devops"], active: false, req: ["2+ tahun DevOps","CI/CD","AWS/GCP","Terraform"] },
  { c: 6, title: "Backend Developer - Health Tech", loc: "Remote", type: "full-time", min: 12000000, max: 20000000, track: ["fundamentals","security"], active: true, req: ["2+ tahun Node.js/Python","PostgreSQL","API design","Security awareness"] },
  { c: 6, title: "Security Analyst - Health", loc: "Remote", type: "full-time", min: 10000000, max: 18000000, track: ["security"], active: true, req: ["2+ tahun security","Risk assessment","ISO 27001","Log analysis"] },
  { c: 7, title: "Data Platform Engineer", loc: "Jakarta (Hybrid)", type: "full-time", min: 20000000, max: 35000000, track: ["devops"], active: true, req: ["3+ tahun data engineering","Spark/Kafka","Kubernetes","Cloud native"] },
  { c: 7, title: "Infrastructure Engineer", loc: "Jakarta (Hybrid)", type: "full-time", min: 15000000, max: 25000000, track: ["devops","networking"], active: true, req: ["2+ tahun infra","Linux","Networking","Automation"] },
  { c: 8, title: "Game Backend Developer", loc: "Bandung (On-site)", type: "full-time", min: 10000000, max: 18000000, track: ["fundamentals"], active: true, req: ["2+ tahun backend","Golang/Node.js","WebSocket","Redis"] },
  { c: 8, title: "Game DevOps Engineer", loc: "Bandung (On-site)", type: "full-time", min: 12000000, max: 20000000, track: ["devops"], active: false, req: ["2+ tahun DevOps","Docker/K8s","CI/CD pipeline","Game server experience"] },
  { c: 9, title: "Backend Developer - EdTech", loc: "Remote", type: "full-time", min: 10000000, max: 18000000, track: ["fundamentals","devops"], active: true, req: ["2+ tahun backend","Node.js/Python","PostgreSQL","API"] },
  { c: 9, title: "Platform Engineer - EdTech", loc: "Remote", type: "full-time", min: 15000000, max: 25000000, track: ["devops"], active: true, req: ["3+ tahun platform","Kubernetes","Terraform","CI/CD"] },
  { c: 9, title: "Cloud Security Intern", loc: "Remote", type: "internship", min: 1500000, max: 3000000, track: ["security"], active: true, req: ["Mahasiswa aktif","Cloud computing dasar","Security awareness"] },
  { c: 9, title: "Full Stack Developer - EdTech", loc: "Remote", type: "full-time", min: 12000000, max: 20000000, track: ["fundamentals","devops"], active: true, req: ["2+ tahun fullstack","React & Node.js","Microservices","EdTech experience a plus"] },
]

// ── Application generators ──
const APP_MESSAGES = [
  "Saya sangat tertarik dengan posisi ini dan yakin dapat berkontribusi.",
  "Pengalaman saya relevan dengan kebutuhan tim ini.",
  "Saya ingin mengembangkan karir di bidang ini.",
  "Saya sudah mengikuti perkembangan perusahaan dan sangat antusias.",
  "Portofolio dan pengalaman saya sesuai dengan requirements yang diminta.",
  "Saya siap untuk tantangan baru dan belajar hal baru.",
  "Saya memiliki pengalaman yang sesuai dan siap berkontribusi.",
  "Saya percaya skill saya dapat membawa dampak positif bagi tim.",
  "Saya sangat termotivasi untuk bergabung dengan perusahaan ini.",
  "Dengan latar belakang yang saya miliki, saya yakin cocok untuk posisi ini.",
]

function daysAgo(d: number) { return new Date(Date.now() - d * 86400000) }

async function main() {
  console.log("Seeding marketplace (50 users, 10 companies, 30 jobs)...")

  const users = generateUsers()

  // ── 1. Users ──
  const userIds: string[] = []
  for (let i = 0; i < users.length; i++) {
    const u = users[i]
    const existing = await prisma.user.findUnique({ where: { email: u.email } })
    if (existing) { userIds.push(existing.id); continue }
    const user = await prisma.user.create({
      data: { ...u, password: HASH, onboarded: true, createdAt: daysAgo(30 - i) },
    })
    userIds.push(user.id)
  }
  console.log(`  ${userIds.length} users created`)

  // ── 2. Cache scenarios ──
  const allScenarios = await prisma.scenario.findMany({ take: 30, orderBy: { order: "asc" } })
  const scenarioIds = allScenarios.map(s => s.id)

  // ── 3. Companies ──
  const companyIds: string[] = []
  for (let i = 0; i < COMPANIES.length; i++) {
    const c = COMPANIES[i]
    const existing = await prisma.company.findUnique({ where: { email: c.email } })
    if (existing) { companyIds.push(existing.id); continue }
    const company = await prisma.company.create({
      data: {
        name: c.name, email: c.email, password: HASH, description: c.desc,
        website: `https://${c.name.toLowerCase().replace(/[^a-z]/g, "")}.com`,
        phone: `021-555${String(100 + i).padStart(4, "0")}`, industry: c.industry,
        companySize: c.size, verified: c.verified,
        createdAt: daysAgo(25 - i),
      },
    })
    companyIds.push(company.id)
  }
  console.log(`  ${companyIds.length} companies created`)

  // ── 4. Company Members ──
  let memberCount = 0
  for (let i = 0; i < 20; i++) {
    const uid = userIds[i]
    const cid = companyIds[i % companyIds.length]
    const positions = ["Staff","Supervisor","Manager","VP / Direktur","CEO"]
    const exists = await prisma.companyMember.findFirst({ where: { companyId: cid, userId: uid } })
    if (exists) continue
    await prisma.companyMember.create({
      data: {
        companyId: cid, userId: uid, status: "active",
        position: i < companyIds.length ? "CEO" : positions[Math.floor(Math.random() * 4)],
        powerLevel: i < companyIds.length ? 15 : Math.floor(Math.random() * 5) + 1,
      },
    })
    memberCount++
  }
  console.log(`  ${memberCount} company members`)

  // ── 5. Jobs ──
  const jobIds: string[] = []
  for (let i = 0; i < JOBS.length; i++) {
    const j = JOBS[i]
    const existing = await prisma.jobPosting.findFirst({
      where: { companyId: companyIds[j.c], title: j.title },
    })
    if (existing) { jobIds.push(existing.id); continue }
    const job = await prisma.jobPosting.create({
      data: {
        companyId: companyIds[j.c], title: j.title, description: `${j.title} di ${COMPANIES[j.c].name}.\n\nPersyaratan:\n${j.req.map(r => `- ${r}`).join("\n")}`,
        location: j.loc, type: j.type, salaryMin: j.min, salaryMax: j.max, currency: "IDR",
        requirements: JSON.stringify(j.req), trackSlugs: JSON.stringify(j.track), active: j.active,
        createdAt: daysAgo(20 - Math.floor(i / 2)),
        ...(j.active ? {} : { closedAt: daysAgo(Math.floor(Math.random() * 5) + 1) }),
      },
    })
    jobIds.push(job.id)
  }
  console.log(`  ${jobIds.length} jobs created (${JOBS.filter(j => !j.active).length} closed)`)

  // ── 6. Applications (120+) ──
  let appCount = 0
  for (let i = 0; i < jobIds.length; i++) {
    const jobId = jobIds[i]
    const numApplicants = Math.floor(Math.random() * 6) + 2 // 2-7 per job
    const usedUsers = new Set<string>()
    for (let a = 0; a < numApplicants; a++) {
      const userIdx = Math.floor(Math.random() * userIds.length)
      const uid = userIds[userIdx]
      if (usedUsers.has(uid)) continue
      usedUsers.add(uid)
      const exists = await prisma.jobApplication.findUnique({
        where: { jobPostingId_userId: { jobPostingId: jobId, userId: uid } },
      })
      if (exists) continue
      // Mix of statuses
      const statuses = ["pending","reviewed","shortlisted","rejected","accepted"]
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      const daysSinceJobPost = Math.floor(Math.random() * 14) + 1
      await prisma.jobApplication.create({
        data: {
          jobPostingId: jobId, userId: uid,
          message: APP_MESSAGES[Math.floor(Math.random() * APP_MESSAGES.length)],
          status, createdAt: daysAgo(Math.min(daysSinceJobPost, 14)),
        },
      })
      appCount++
    }
  }
  console.log(`  ${appCount} job applications`)

  // ── 7. Skill Credentials ──
  const TRACKS = [
    { slug: "fundamentals", name: "Fundamentals" },
    { slug: "devops", name: "DevOps" },
    { slug: "networking", name: "Networking" },
    { slug: "security", name: "Security" },
  ]
  let credCount = 0
  for (let i = 0; i < 35; i++) {
    const track = TRACKS[Math.floor(Math.random() * TRACKS.length)]
    const levels = ["bronze","silver","gold","platinum"]
    const level = levels[Math.floor(Math.random() * 4)]
    const score = level === "bronze" ? 40 + Math.floor(Math.random() * 20) : level === "silver" ? 60 + Math.floor(Math.random() * 20) : level === "gold" ? 80 + Math.floor(Math.random() * 15) : 95 + Math.floor(Math.random() * 5)
    const exists = await prisma.skillCredential.findUnique({
      where: { userId_trackSlug: { userId: userIds[i], trackSlug: track.slug } },
    })
    if (exists) continue
    await prisma.skillCredential.create({
      data: {
        userId: userIds[i], trackSlug: track.slug, trackName: track.name,
        level, score, issuedAt: daysAgo(Math.floor(Math.random() * 20) + 5),
        signedData: JSON.stringify({ iss: "devlab-academy", iat: Date.now(), track: track.slug }),
      },
    })
    credCount++
  }
  console.log(`  ${credCount} skill credentials`)

  // ── 8. User Progress ──
  let progCount = 0
  for (let i = 0; i < 35; i++) {
    const uid = userIds[i]
    const numCompleted = Math.floor(Math.random() * 5) + 1
    for (let s = 0; s < Math.min(numCompleted, scenarioIds.length); s++) {
      const exists = await prisma.userProgress.findUnique({
        where: { userId_scenarioId: { userId: uid, scenarioId: scenarioIds[s] } },
      })
      if (exists) continue
      await prisma.userProgress.create({
        data: {
          userId: uid, scenarioId: scenarioIds[s], completed: true,
          score: Math.floor(50 + Math.random() * 50),
          completedAt: daysAgo(Math.floor(Math.random() * 25) + 2),
        },
      })
      progCount++
    }
  }
  console.log(`  ${progCount} user progress records`)

  // ── 9. XP Events ──
  const xpSources = ["scenario_complete","daily_bonus","badge_earned","quiz_correct","streak_bonus"]
  const xpLabels = ["Menyelesaikan skenario","Bonus harian","Lencana diperoleh","Jawab kuis benar","Streak bonus"]
  const xpAmounts = [50, 100, 30, 150, 200]
  let xpCount = 0
  for (let i = 0; i < 30; i++) {
    const uid = userIds[i]
    const count = await prisma.xpEvent.count({ where: { userId: uid } })
    if (count > 0) continue
    for (let e = 0; e < 10; e++) {
      const idx = Math.floor(Math.random() * xpSources.length)
      await prisma.xpEvent.create({
        data: {
          userId: uid, amount: xpAmounts[idx], source: xpSources[idx],
          label: xpLabels[idx], createdAt: daysAgo(Math.floor(Math.random() * 28)),
        },
      })
      xpCount++
    }
  }
  console.log(`  ${xpCount} XP events`)

  // ── 10. Daily Activity (30 days) ──
  let actCount = 0
  for (let i = 0; i < 30; i++) {
    const uid = userIds[i]
    const existing = await prisma.dailyActivity.count({ where: { userId: uid } })
    if (existing > 0) continue
    for (let d = 0; d < 20; d++) {
      await prisma.dailyActivity.create({
        data: {
          userId: uid, date: daysAgo(d), xpEarned: Math.floor(30 + Math.random() * 250),
        },
      })
      actCount++
    }
  }
  console.log(`  ${actCount} daily activities`)

  // ── 11. Badges ──
  const badgeDefs = [
    { slug: "first-step", label: "Langkah Pertama", desc: "Menyelesaikan skenario pertama", icon: "star" },
    { slug: "streak-7", label: "Konsisten", desc: "Login 7 hari berturut-turut", icon: "flame" },
    { slug: "quiz-master", label: "Master Kuis", desc: "10 kuis benar berturut-turut", icon: "brain" },
    { slug: "community-contributor", label: "Kontributor Komunitas", desc: "Membuat konten komunitas", icon: "users" },
    { slug: "devops-enthusiast", label: "DevOps Enthusiast", desc: "Menyelesaikan 10 skenario DevOps", icon: "terminal" },
    { slug: "security-aware", label: "Security Aware", desc: "Menyelesaikan 5 skenario security", icon: "shield" },
    { slug: "social", label: "Sosial", desc: "Berkomentar di 5 konten", icon: "message-circle" },
    { slug: "networker", label: "Jaringan Kuat", desc: "Menyelesaikan semua skenario networking", icon: "wifi" },
  ]
  let badgeCount = 0
  for (let i = 0; i < 25; i++) {
    const badge = badgeDefs[Math.floor(Math.random() * badgeDefs.length)]
    const exists = await prisma.badge.findUnique({
      where: { userId_slug: { userId: userIds[i], slug: badge.slug } },
    })
    if (exists) continue
    await prisma.badge.create({
      data: {
        userId: userIds[i], ...badge, unlocked: true, unlockedAt: daysAgo(Math.floor(Math.random() * 20)),
      },
    })
    badgeCount++
  }
  console.log(`  ${badgeCount} badges`)

  console.log(`\n✅ Marketplace seed selesai!`)
  console.log(`  50 users · 10 companies · ${JOBS.length} jobs · ${appCount} applications · ${credCount} credentials`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
