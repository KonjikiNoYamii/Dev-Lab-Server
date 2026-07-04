import "dotenv/config"
import { prisma } from "../../src/db.js"

const SCENARIOS = [
  // ── Original 30 ──
  { title: "Cara Setup Docker Compose untuk Project Laravel", desc: "Panduan lengkap menggunakan Docker Compose untuk meng-containerize aplikasi Laravel dengan Nginx, MySQL, dan Redis.", type: "lesson", difficulty: "beginner", tags: ["docker","laravel","devops"] },
  { title: "Belajar Kubernetes: Deploy Aplikasi Node.js", desc: "Panduan step-by-step mendeploy aplikasi Node.js ke Kubernetes cluster.", type: "lesson-lab", difficulty: "intermediate", tags: ["kubernetes","nodejs","devops"] },
  { title: "SQL Injection: Cara Kerja dan Pencegahannya", desc: "Memahami teknik SQL injection dan bagaimana melindungi aplikasi.", type: "multiple-choice", difficulty: "intermediate", tags: ["security","sql","web"] },
  { title: "Monitoring dengan Prometheus dan Grafana", desc: "Implementasi monitoring menggunakan Prometheus dan Grafana.", type: "lab", difficulty: "advanced", tags: ["monitoring","prometheus","grafana","devops"] },
  { title: "Memahami TCP/IP dan OSI Layer", desc: "Penjelasan model OSI dan TCP/IP, fungsi setiap layer.", type: "lesson", difficulty: "beginner", tags: ["networking","tcpip","fundamental"] },
  { title: "Firewall Configuration dengan Iptables", desc: "Praktik konfigurasi firewall Linux menggunakan iptables.", type: "lab", difficulty: "intermediate", tags: ["security","firewall","linux"] },
  { title: "Git Branching Strategy untuk Tim", desc: "Panduan Git branching model untuk kolaborasi tim.", type: "lesson", difficulty: "beginner", tags: ["git","collaboration","devops"] },
  { title: "Belajar Terraform untuk Infrastruktur sebagai Kode", desc: "Pengenalan Terraform dan praktik HCL.", type: "lesson-lab", difficulty: "intermediate", tags: ["terraform","iac","cloud"] },
  { title: "Dasar-Dasar Cryptography untuk Developer", desc: "Konsep enkripsi simetris, asimetris, hashing.", type: "lesson", difficulty: "intermediate", tags: ["security","cryptography","fundamental"] },
  { title: "CI/CD Pipeline dengan GitHub Actions", desc: "Membuat pipeline automated test, build, deploy.", type: "lab", difficulty: "intermediate", tags: ["cicd","github","devops"] },
  { title: "Load Balancing dengan Nginx", desc: "Konfigurasi Nginx sebagai reverse proxy dan load balancer.", type: "lab", difficulty: "intermediate", tags: ["networking","nginx","devops"] },
  { title: "Penetration Testing dengan Metasploit", desc: "Panduan Metasploit Framework untuk pentest etis.", type: "lesson", difficulty: "advanced", tags: ["security","pentest","metasploit"] },
  { title: "Optimasi Docker Image: Dari 1GB ke 100MB", desc: "Teknik optimasi multi-stage build dan Alpine.", type: "lesson", difficulty: "intermediate", tags: ["docker","optimization","devops"] },
  { title: "Setup ELK Stack untuk Log Management", desc: "Implementasi Elasticsearch, Logstash, Kibana.", type: "lesson-lab", difficulty: "advanced", tags: ["elk","logging","devops"] },
  { title: "Memahami HTTP/2 dan HTTP/3", desc: "Perbedaan protokol HTTP dan keuntungan masing-masing.", type: "lesson", difficulty: "beginner", tags: ["networking","http","web"] },
  { title: "Setup VPN dengan WireGuard", desc: "Panduan instalasi dan konfigurasi WireGuard VPN.", type: "lab", difficulty: "intermediate", tags: ["networking","vpn","security"] },
  { title: "Dasar Bash Scripting untuk Otomasi", desc: "Menulis bash script untuk otomatisasi server.", type: "lesson-lab", difficulty: "beginner", tags: ["bash","linux","automation"] },
  { title: "Cloud Security Best Practices", desc: "Mengamankan infrastruktur cloud IAM, encryption, network.", type: "lesson", difficulty: "intermediate", tags: ["security","cloud","aws"] },
  { title: "ArgoCD: GitOps untuk Kubernetes", desc: "Implementasi GitOps dengan ArgoCD.", type: "lesson-lab", difficulty: "advanced", tags: ["gitops","argocd","kubernetes","devops"] },
  { title: "Redis: Caching dan Pub/Sub untuk Aplikasi Modern", desc: "Praktik Redis untuk caching, session, pub/sub.", type: "lesson", difficulty: "intermediate", tags: ["redis","database","backend"] },
  { title: "SSL/TLS dan HTTPS untuk Web Developer", desc: "Cara kerja SSL/TLS dan implementasi HTTPS.", type: "lesson", difficulty: "beginner", tags: ["security","ssl","web"] },
  { title: "Kubernetes Network Policies", desc: "Mengamankan traffic pod dengan NetworkPolicy.", type: "lab", difficulty: "advanced", tags: ["kubernetes","networking","security"] },
  { title: "Mikroservis dengan Node.js dan RabbitMQ", desc: "Membangun microservices dengan message broker.", type: "lesson", difficulty: "advanced", tags: ["microservices","nodejs","rabbitmq"] },
  { title: "Systemd: Mengelola Service Linux", desc: "Membuat dan mengelola systemd service unit.", type: "lab", difficulty: "intermediate", tags: ["linux","systemd","devops"] },
  { title: "Dasar-Dasar Ansible", desc: "Ansible untuk configuration management tanpa agent.", type: "lesson-lab", difficulty: "intermediate", tags: ["ansible","automation","devops"] },
  { title: "Debugging dengan Chrome DevTools", desc: "Tips debugging JavaScript, CSS, network.", type: "lesson", difficulty: "beginner", tags: ["debugging","frontend","web"] },
  { title: "Setup High Availability PostgreSQL", desc: "Cluster PostgreSQL HA dengan Patroni, etcd, HAProxy.", type: "lesson", difficulty: "advanced", tags: ["database","postgresql","devops"] },
  { title: "Belajar WebSocket untuk Aplikasi Real-time", desc: "Implementasi WebSocket dengan Socket.io.", type: "lesson", difficulty: "intermediate", tags: ["websocket","realtime","nodejs"] },
  { title: "Hardening Server Linux", desc: "SSH hardening, firewall, fail2ban, auditing.", type: "lesson", difficulty: "intermediate", tags: ["security","linux","hardening"] },
  { title: "Python untuk Otomasi Jaringan", desc: "Python Netmiko/NAPALM untuk otomatisasi network.", type: "lesson", difficulty: "intermediate", tags: ["python","network","automation"] },
  // ── 20 New Scenarios ──
  { title: "Docker Networking: Bridge, Host, dan Overlay", desc: "Memahami mode jaringan Docker dan cara menggunakannya.", type: "lesson", difficulty: "intermediate", tags: ["docker","networking","devops"] },
  { title: "Kubernetes Persistent Volume dan Stateful App", desc: "Mengelola penyimpanan persisten di Kubernetes.", type: "lesson-lab", difficulty: "advanced", tags: ["kubernetes","storage","devops"] },
  { title: "OWASP Top 10: Memahami Celah Keamanan Web", desc: "Pembahasan 10 celah keamanan web paling kritis.", type: "multiple-choice", difficulty: "beginner", tags: ["security","owasp","web"] },
  { title: "Grafana Loki: Logging untuk Cloud Native", desc: "Alternatif ELK dengan Grafana Loki untuk log management.", type: "lab", difficulty: "advanced", tags: ["grafana","logging","devops"] },
  { title: "Subnetting untuk Pemula", desc: "Memahami CIDR, subnet mask, dan pembagian IP.", type: "lesson", difficulty: "beginner", tags: ["networking","subnetting","fundamental"] },
  { title: "Setup IDS/IPS dengan Snort", desc: "Implementasi Intrusion Detection System menggunakan Snort.", type: "lab", difficulty: "advanced", tags: ["security","ids","ips","linux"] },
  { title: "Git Rebase vs Merge: Kapan Pakai yang Mana?", desc: "Perbedaan rebase dan merge serta best practices.", type: "lesson", difficulty: "beginner", tags: ["git","collaboration","devops"] },
  { title: "Pulumi: Alternatif Terraform dengan Bahasa Pemrograman", desc: "Infrastructure as Code menggunakan Python/TypeScript.", type: "lesson-lab", difficulty: "intermediate", tags: ["pulumi","iac","cloud"] },
  { title: "Implementasi JWT untuk Autentikasi API", desc: "Membuat dan memvalidasi JSON Web Token.", type: "lesson", difficulty: "intermediate", tags: ["security","jwt","api"] },
  { title: "GitLab CI/CD Pipeline Lengkap", desc: "Membuat pipeline di GitLab dari nol hingga deploy.", type: "lab", difficulty: "intermediate", tags: ["cicd","gitlab","devops"] },
  { title: "Traefik: Reverse Proxy untuk Microservices", desc: "Menggunakan Traefik sebagai edge router di Docker/K8s.", type: "lab", difficulty: "intermediate", tags: ["networking","traefik","devops"] },
  { title: "Belajar Burp Suite untuk Web Security Testing", desc: "Panduan menggunakan Burp Suite untuk penetration testing.", type: "lesson", difficulty: "advanced", tags: ["security","burpsuite","pentest"] },
  { title: "Multi-Architecture Docker Image", desc: "Membangun Docker image untuk ARM64 dan AMD64.", type: "lesson", difficulty: "intermediate", tags: ["docker","multiarch","devops"] },
  { title: "Fluentd vs Logstash: Log Processor Comparison", desc: "Perbandingan Fluentd dan Logstash untuk log pipeline.", type: "lesson", difficulty: "intermediate", tags: ["logging","fluentd","devops"] },
  { title: "Memahami DNS: Cara Kerja dan Troubleshooting", desc: "DNS resolution, record types, dan troubleshooting.", type: "lesson", difficulty: "beginner", tags: ["networking","dns","fundamental"] },
  { title: "Setup OpenVPN Server", desc: "Instalasi dan konfigurasi OpenVPN untuk akses remote aman.", type: "lab", difficulty: "intermediate", tags: ["networking","openvpn","security"] },
  { title: "Automation dengan Ansible Playbook", desc: "Studi kasus otomatisasi deploy aplikasi dengan Ansible.", type: "lab", difficulty: "intermediate", tags: ["ansible","automation","devops"] },
  { title: "Kubernetes Autoscaling: HPA dan VPA", desc: "Horizontal dan Vertical Pod Autoscaler di K8s.", type: "lesson", difficulty: "advanced", tags: ["kubernetes","autoscaling","devops"] },
  { title: "Implementasi Rate Limiting di API", desc: "Strategi rate limiting menggunakan Redis dan Express.", type: "lesson", difficulty: "intermediate", tags: ["security","api","nodejs"] },
  { title: "Service Mesh dengan Istio", desc: "Pengenalan service mesh dan implementasi Istio di K8s.", type: "lesson", difficulty: "advanced", tags: ["istio","servicemesh","kubernetes"] },
]

const COMMENTS = [
  "Materinya sangat membantu, terima kasih!",
  "Penjelasannya mudah dipahami untuk pemula.",
  "Ada rencana bikin part 2? Sangat menarik!",
  "Saya coba praktekkan dan berhasil. Mantap!",
  "Bisa ditambahkan contoh studi kasusnya?",
  "Sudah saya share ke teman-teman, keren banget!",
  "Step by step-nya jelas banget. Recommended!",
  "Mantap, langsung saya praktikkan di server produksi.",
  "Saran: ditambahkan bagian troubleshooting ya.",
  "Ini yang saya cari-cari selama ini!",
  "Kapan-kapan bikin tutorial tentang Docker Swarm dong.",
  "Penjelasan teknisnya akurat dan mendalam.",
  "Tolong tambahkan contoh konfigurasi real-nya.",
  "Saya mengalami error di step 3, ada yang bisa bantu?",
  "Akhirnya nemu tutorial yang lengkap!",
  "ScreenShotnya membantu banget buat visualisasi.",
  "Udah saya coba semua step, works perfectly!",
  "Materi ini cocok banget buat persiapan sertifikasi.",
  "Keren! Langsung saya bookmark.",
  "Bisa request topik tentang monitoring?",
]

const REPLIES = [
  "Sama-sama, semoga bermanfaat!",
  "Terima kasih apresiasinya!",
  "Senang bisa membantu!",
  "Silakan dicoba ya!",
  "Nanti saya buatkan part 2-nya!",
  "Bisa kok, nanti saya update artikelnya.",
]

function daysAgo(d: number) { return new Date(Date.now() - d * 86400000) }

async function main() {
  console.log("Seeding community content (50 scenarios)...")

  const users = await prisma.user.findMany()
  if (users.length === 0) {
    console.log("  No users found. Run seed-marketplace first.")
    return
  }

  const emailUserMap = new Map<string, typeof users[0]>()
  for (const u of users) emailUserMap.set(u.email, u)

  // Authors: spread across first 15 users
  const authorEmails = users.slice(0, 15).map(u => u.email)
  function getAuthor(idx: number) {
    const email = authorEmails[idx % authorEmails.length]
    return emailUserMap.get(email) || users[0]
  }

  // ── Create Scenarios with organic timestamps ──
  let scenarioCount = 0
  const createdScenarioIds: string[] = []

  for (let i = 0; i < SCENARIOS.length; i++) {
    const s = SCENARIOS[i]
    const author = getAuthor(i)
    const daysOld = 25 - Math.floor(i / 2)

    const exists = await prisma.communityScenario.findFirst({
      where: { title: s.title, userId: author.id },
    })
    if (exists) {
      createdScenarioIds.push(exists.id)
      scenarioCount++
      continue
    }

    const scenario = await prisma.communityScenario.create({
      data: {
        userId: author.id, title: s.title, desc: s.desc,
        instructions: `Ikuti panduan: ${s.title}`,
        type: s.type, config: "{}", tags: JSON.stringify(s.tags),
        published: true, language: "id", difficulty: s.difficulty, visibility: "public",
        createdAt: daysAgo(daysOld),
        viewCount: Math.floor(Math.random() * 200) + 10,
        likeCount: Math.floor(Math.random() * 40) + 1,
      },
    })
    createdScenarioIds.push(scenario.id)
    scenarioCount++
  }
  console.log(`  ${scenarioCount} community scenarios`)

  // ── Comments (200+) ──
  let commentCount = 0
  for (let i = 0; i < createdScenarioIds.length; i++) {
    const sid = createdScenarioIds[i]
    const numComments = Math.floor(Math.random() * 6) + 2 // 2-7 per scenario
    for (let c = 0; c < numComments; c++) {
      const cu = users[Math.floor(Math.random() * users.length)]
      const content = COMMENTS[Math.floor(Math.random() * COMMENTS.length)]
      const exists = await prisma.communityComment.findFirst({
        where: { scenarioId: sid, userId: cu.id, content },
      })
      if (exists) continue

      const comment = await prisma.communityComment.create({
        data: {
          scenarioId: sid, userId: cu.id, content,
          createdAt: daysAgo(Math.floor(Math.random() * 20) + 1),
        },
      })
      commentCount++

      // 40% chance of reply
      if (Math.random() < 0.4) {
        const replier = getAuthor(i)
        const replyExists = await prisma.communityComment.findFirst({
          where: { scenarioId: sid, parentId: comment.id },
        })
        if (!replyExists) {
          const replyDays = Math.floor(Math.random() * 3) + 1
          await prisma.communityComment.create({
            data: {
              scenarioId: sid, userId: replier.id,
              content: REPLIES[Math.floor(Math.random() * REPLIES.length)],
              parentId: comment.id,
              createdAt: daysAgo(replyDays),
            },
          })
          commentCount++
        }
      }
    }
  }
  console.log(`  ${commentCount} comments`)

  // ── Likes (400+) ──
  let likeCount = 0
  for (const sid of createdScenarioIds) {
    const numLikers = Math.floor(Math.random() * 10) + 3
    const used = new Set<string>()
    for (let i = 0; i < numLikers; i++) {
      const liker = users[Math.floor(Math.random() * users.length)]
      if (used.has(liker.id)) continue
      used.add(liker.id)
      const exists = await prisma.communityLike.findUnique({
        where: { userId_scenarioId: { userId: liker.id, scenarioId: sid } },
      })
      if (exists) continue
      await prisma.communityLike.create({ data: { userId: liker.id, scenarioId: sid } })
      likeCount++
    }
    // Sync viewCount
    const actualViews = await prisma.communityView.count({ where: { scenarioId: sid } })
    if (actualViews > 0) {
      await prisma.communityScenario.update({
        where: { id: sid },
        data: { viewCount: actualViews + Math.floor(Math.random() * 30) },
      })
    }
  }
  console.log(`  ${likeCount} likes`)

  // ── Views (unique) ──
  let viewCount = 0
  for (const sid of createdScenarioIds) {
    const numViewers = Math.floor(Math.random() * 12) + 5
    for (let i = 0; i < numViewers; i++) {
      const viewer = users[Math.floor(Math.random() * users.length)]
      const exists = await prisma.communityView.findUnique({
        where: { userId_scenarioId: { userId: viewer.id, scenarioId: sid } },
      })
      if (exists) continue
      await prisma.communityView.create({ data: { userId: viewer.id, scenarioId: sid } })
      viewCount++
    }
  }
  console.log(`  ${viewCount} views`)

  // ── Assignments (40+) ──
  let assignmentCount = 0
  const statuses = ["pending","in_progress","completed","reviewed"]
  for (let i = 0; i < createdScenarioIds.length && i < 40; i++) {
    const sid = createdScenarioIds[i]
    const assignee = users[Math.floor(Math.random() * users.length)]
    const creator = getAuthor(i)
    const exists = await prisma.communityAssignment.findUnique({
      where: { scenarioId_userId: { scenarioId: sid, userId: assignee.id } },
    })
    if (exists) continue

    const status = statuses[Math.floor(Math.random() * statuses.length)]
    const data: Record<string, unknown> = {
      scenarioId: sid, creatorId: creator.id, userId: assignee.id, status, maxScore: 100,
      createdAt: daysAgo(Math.floor(Math.random() * 15) + 2),
    }
    if (["completed","reviewed"].includes(status)) {
      data.score = Math.floor(50 + Math.random() * 50)
      data.completedAt = daysAgo(Math.floor(Math.random() * 5))
    }
    if (["in_progress","completed","reviewed"].includes(status)) {
      data.startedAt = daysAgo(Math.floor(Math.random() * 10) + 1)
    }
    await prisma.communityAssignment.create({ data: data as any })
    assignmentCount++
  }
  console.log(`  ${assignmentCount} assignments`)

  // ── Flags ──
  let flagCount = 0
  for (let i = 0; i < 5; i++) {
    const sid = createdScenarioIds[createdScenarioIds.length - 1 - i]
    if (!sid) continue
    const flaggers = new Set<string>()
    for (let f = 0; f < Math.floor(Math.random() * 3) + 1; f++) {
      const flagger = users[Math.floor(Math.random() * users.length)]
      if (flaggers.has(flagger.id)) continue
      flaggers.add(flagger.id)
      const reasons = ["Konten tidak akurat","Tautan rusak","Informasi usang","Konten duplikat","Spam"]
      const exists = await prisma.contentFlag.findFirst({ where: { scenarioId: sid, userId: flagger.id } })
      if (exists) continue
      await prisma.contentFlag.create({
        data: { scenarioId: sid, userId: flagger.id, reason: reasons[Math.floor(Math.random() * reasons.length)] },
      })
      flagCount++
    }
    const total = await prisma.contentFlag.count({ where: { scenarioId: sid, resolved: false } })
    await prisma.communityScenario.update({ where: { id: sid }, data: { flagsCount: total } })
  }
  console.log(`  ${flagCount} flags`)

  console.log(`\n✅ Community seed selesai!`)
  console.log(`  ${scenarioCount} scenarios · ${commentCount} comments · ${likeCount} likes · ${viewCount} views · ${assignmentCount} assignments · ${flagCount} flags`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
