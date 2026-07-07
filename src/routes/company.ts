import { Router, Request, Response } from "express"
import bcrypt from "bcryptjs"
import crypto from "crypto"
import jwt from "jsonwebtoken"
import { prisma } from "../db.js"
import { sendEmail, buildEmailHtml } from "../email.js"
import { emitCampaignUpdate } from "../socket.js"
import { sanitize, sanitizeOptional } from "../sanitize.js"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173"

const COMPANY_JWT_SECRET = process.env.JWT_SECRET
if (!COMPANY_JWT_SECRET) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable is required for company auth in production")
  }
  console.warn("[company] WARNING: JWT_SECRET not set — using insecure fallback for development only")
}
const COMPANY_SECRET = COMPANY_JWT_SECRET || "devlab-company-dev-fallback"

function createCompanyToken(companyId: string): string {
  return jwt.sign({ companyId, type: "company" }, COMPANY_SECRET, { expiresIn: "7d" })
}

// Position templates: higher powerLevel = more authority
export const POSITION_TEMPLATES = [
  { position: "CEO", powerLevel: 15 },
  { position: "VP / Direktur", powerLevel: 10 },
  { position: "Manager", powerLevel: 5 },
  { position: "Supervisor", powerLevel: 3 },
  { position: "Staff", powerLevel: 1 },
  { position: "Intern", powerLevel: 0 },
]

const router = Router()
const publicRouter = Router()

function generateToken(): string {
  return crypto.randomBytes(12).toString("hex")
}

// ── Company Auth ──

publicRouter.post("/api/company/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password, description, website, phone, industry, companySize, terms } = req.body
    if (!name || !email || !password) {
      res.status(400).json({ error: "Name, email, and password required" })
      return
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: "Format email tidak valid" })
      return
    }
    if (!terms) {
      res.status(400).json({ error: "You must agree to the terms" })
      return
    }
    const sanitizedName = sanitize(name)
    const sanitizedEmail = sanitize(email)
    const sanitizedDesc = sanitizeOptional(description)
    const sanitizedWebsite = sanitizeOptional(website)
    const sanitizedPhone = sanitizeOptional(phone)
    const sanitizedIndustry = sanitizeOptional(industry)
    const sanitizedCompanySize = sanitizeOptional(companySize)
    if (!sanitizedName || !sanitizedEmail) {
      res.status(400).json({ error: "Nama atau email tidak valid" })
      return
    }
    const existing = await prisma.company.findUnique({ where: { email: sanitizedEmail } })
    if (existing) {
      res.status(400).json({ error: "Email already registered" })
      return
    }
    const hashed = await bcrypt.hash(password, 12)
    const company = await prisma.company.create({
      data: {
        name: sanitizedName, email: sanitizedEmail, password: hashed,
        description: sanitizedDesc || "", website: sanitizedWebsite || "",
        phone: sanitizedPhone || "", industry: sanitizedIndustry || "", companySize: sanitizedCompanySize || "",
      },
    })

    // Auto-assign CEO to the creator if user account with same email exists
    const user = await prisma.user.findUnique({ where: { email } })
    if (user) {
      await prisma.companyMember.create({
        data: { companyId: company.id, userId: user.id, position: "CEO", powerLevel: 15, status: "accepted", invitedBy: company.id },
      })
    }

    res.json({
      success: true,
      company: { id: company.id, name: company.name, email: company.email, verified: company.verified },
    })
  } catch (e: any) {
    console.error("Company register error:", e)
    res.status(500).json({ error: e?.message || "Registration failed" })
  }
})

publicRouter.post("/api/company/login", async (req: Request, res: Response) => {
  const { email, password } = req.body
  if (!email || !password) {
    res.status(400).json({ error: "Email dan password wajib diisi" })
    return
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Format email tidak valid" })
    return
  }
  const company = await prisma.company.findUnique({ where: { email } })
  if (!company) {
    res.status(401).json({ error: "Invalid credentials" })
    return
  }
  const valid = await bcrypt.compare(password, company.password)
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" })
    return
  }
  const token = createCompanyToken(company.id)
  res.cookie("company_token", token, { httpOnly: true, maxAge: 604800000, sameSite: "lax" })
  res.json({
    success: true,
    company: { id: company.id, name: company.name, email: company.email, verified: company.verified },
  })
})

publicRouter.post("/api/company/logout", (_req: Request, res: Response) => {
  res.clearCookie("company_token")
  res.json({ success: true })
})

// ── Public exam access ──

publicRouter.get("/api/company/exam/:token", async (req: Request, res: Response) => {
  const token = req.params.token as string
  const campaign = await prisma.companyExamCampaign.findUnique({
    where: { token },
    include: { company: { select: { name: true, logo: true } } },
  })
  if (!campaign || !campaign.active) {
    res.status(404).json({ error: "Exam not found or inactive" })
    return
  }
  res.json({
    id: campaign.id,
    title: campaign.title,
    description: campaign.description,
    company: campaign.company,
    token: campaign.token,
    scenarioIds: JSON.parse(campaign.scenarioIds),
  })
})

publicRouter.post("/api/company/exam/:token/start", async (req: Request, res: Response) => {
  const token = req.params.token as string
  const { name, email } = req.body
  if (!name || !email) {
    res.status(400).json({ error: "Name and email required" })
    return
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Format email tidak valid" })
    return
  }
  const sanitizedName = sanitize(name)
  const sanitizedEmail = sanitize(email)
  if (!sanitizedName || !sanitizedEmail) {
    res.status(400).json({ error: "Nama atau email tidak valid" })
    return
  }
  const campaign = await prisma.companyExamCampaign.findUnique({
    where: { token, active: true },
  })
  if (!campaign) {
    res.status(404).json({ error: "Exam not found" })
    return
  }
  if (campaign.maxCandidates > 0) {
    const count = await prisma.companyExamCandidate.count({ where: { campaignId: campaign.id } })
    if (count >= campaign.maxCandidates) {
      res.status(403).json({ error: "Exam is full" })
      return
    }
  }
  let candidate = await prisma.companyExamCandidate.findFirst({
    where: { campaignId: campaign.id, email: sanitizedEmail },
  })
  if (!candidate) {
    candidate = await prisma.companyExamCandidate.create({
      data: { campaignId: campaign.id, name: sanitizedName, email: sanitizedEmail, status: "in_progress" },
    })
  } else if (candidate.status === "completed") {
    res.status(400).json({ error: "You have already completed this exam" })
    return
  } else {
    candidate = await prisma.companyExamCandidate.update({
      where: { id: candidate.id },
      data: { status: "in_progress" },
    })
  }
  emitCampaignUpdate(campaign.id, "candidate:status", {
    id: candidate.id,
    status: "in_progress",
    name: sanitizedName,
    email: sanitizedEmail,
  })
  res.json({
    candidateId: candidate.id,
    scenarioIds: JSON.parse(campaign.scenarioIds),
    title: campaign.title,
  })
})

publicRouter.post("/api/company/exam/session/:candidateId/submit", async (req: Request, res: Response) => {
  const candidateId = req.params.candidateId as string
  const { answers, focusLossCount } = req.body
  const candidate = await prisma.companyExamCandidate.findUnique({ where: { id: candidateId } })
  if (!candidate) {
    res.status(404).json({ error: "Session not found" })
    return
  }

  // Calculate score server-side from individual scenario results
  let realScore = 0
  let realMax = 0
  if (Array.isArray(answers) && answers.length > 0) {
    const total = answers.reduce((sum: number, a: any) => sum + (typeof a.score === 'number' ? a.score : 0), 0)
    realScore = Math.round(total / answers.length)
    realMax = 100
  }

  const updated = await prisma.companyExamCandidate.update({
    where: { id: candidateId },
    data: {
      status: "completed",
      answers: JSON.stringify(answers || []),
      score: realScore,
      maxScore: realMax,
      focusLossCount: focusLossCount || 0,
      completedAt: new Date(),
    },
  })
  // Notify company about completion
  const campaign = await prisma.companyExamCampaign.findUnique({
    where: { id: candidate.campaignId },
    include: { company: { select: { email: true, name: true } } },
  })
  if (campaign?.company.email) {
    const pct = realMax > 0 ? Math.round((realScore / realMax) * 100) : 0
    sendEmail(
      campaign.company.email,
      `[Rekrutmen] ${candidate.name} menyelesaikan ujian ${campaign.title}`,
      buildEmailHtml(
        `Hasil Ujian Kandidat`,
        `Kandidat <strong>${candidate.name}</strong> (${candidate.email}) telah menyelesaikan ujian <strong>${campaign.title}</strong>.<br><br>` +
        `Skor: <strong>${pct}%</strong> (${realScore}/${realMax})<br>` +
        `Kehilangan fokus: ${focusLossCount || 0}x<br><br>` +
        `Lihat detail kandidat di dashboard perusahaan.`,
        `Lihat Dashboard`,
        `${FRONTEND_URL}/company/dashboard`,
      ),
    ).catch(e => console.error('[email] Failed to send exam result notification:', e))
  }
  emitCampaignUpdate(candidate.campaignId, "candidate:completed", {
    id: candidateId,
    status: "completed",
    score: realScore,
    maxScore: realMax,
    focusLossCount: focusLossCount || 0,
    name: candidate.name,
    email: candidate.email,
  })
  res.json(updated)
})

publicRouter.patch("/api/company/exam/session/:candidateId/tab-lost", async (req: Request, res: Response) => {
  const candidateId = req.params.candidateId as string
  const candidate = await prisma.companyExamCandidate.findUnique({ where: { id: candidateId } })
  if (!candidate) {
    res.status(404).json({ error: "Session not found" })
    return
  }
  const updated = await prisma.companyExamCandidate.update({
    where: { id: candidateId },
    data: { focusLossCount: candidate.focusLossCount + 1 },
  })
  emitCampaignUpdate(candidate.campaignId, "candidate:tab-lost", {
    id: candidateId,
    focusLossCount: updated.focusLossCount,
  })
  res.json({ focusLossCount: updated.focusLossCount })
})

// ── Company Middleware ──

export async function companyMiddleware(req: Request, res: Response, next: any) {
  const token = req.cookies?.company_token
  if (!token) {
    res.status(401).json({ error: "Company not authenticated" })
    return
  }
  try {
    const payload = jwt.verify(token, COMPANY_SECRET) as { companyId: string; type: string }
    if (payload.type !== "company") {
      res.clearCookie("company_token")
      res.status(401).json({ error: "Invalid token" })
      return
    }
    ;(req as any).companyId = payload.companyId
    next()
  } catch {
    res.clearCookie("company_token")
    res.status(401).json({ error: "Session expired" })
  }
}

// ── Protected Company Routes ──

router.use(companyMiddleware)

router.get("/api/company/profile", async (req: Request, res: Response) => {
  const company = await prisma.company.findUnique({
    where: { id: (req as any).companyId },
    select: { id: true, name: true, email: true, description: true, website: true, phone: true, industry: true, companySize: true, logo: true, verified: true },
  })
  res.json(company)
})

router.patch("/api/company/profile", async (req: Request, res: Response) => {
  const { name, description, website, phone, industry, companySize } = req.body
  const updated = await prisma.company.update({
    where: { id: (req as any).companyId },
    data: {
      ...(name !== undefined && { name: sanitize(name) }),
      ...(description !== undefined && { description: sanitizeOptional(description) ?? "" }),
      ...(website !== undefined && { website: sanitizeOptional(website) ?? "" }),
      ...(phone !== undefined && { phone: sanitizeOptional(phone) ?? "" }),
      ...(industry !== undefined && { industry: sanitizeOptional(industry) ?? "" }),
      ...(companySize !== undefined && { companySize: sanitizeOptional(companySize) ?? "" }),
    },
  })
  res.json({ id: updated.id, name: updated.name, description: updated.description, website: updated.website })
})

router.patch("/api/company/logo", async (req: Request, res: Response) => {
  const { logo } = req.body
  if (!logo || typeof logo !== "string") {
    res.status(400).json({ error: "Logo data URL required" })
    return
  }
  const MAX_LOGO_BYTES = 1024 * 1024 // 1MB
  const raw = logo.replace(/^data:image\/\w+;base64,/, "")
  const size = Math.ceil((raw.length * 3) / 4)
  if (size > MAX_LOGO_BYTES) {
    res.status(400).json({ error: `Logo terlalu besar (maks ${Math.round(MAX_LOGO_BYTES / 1024)}KB)` })
    return
  }
  if (!/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,/.test(logo) && !/^[A-Za-z0-9+/=]+$/.test(raw)) {
    res.status(400).json({ error: "Format logo tidak valid" })
    return
  }
  await prisma.company.update({
    where: { id: (req as any).companyId },
    data: { logo },
  })
  res.json({ success: true })
})

router.post("/api/company/campaigns", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const { title, description, scenarioIds, maxCandidates, startsAt, endsAt } = req.body
  if (!title || !scenarioIds || scenarioIds.length === 0) {
    res.status(400).json({ error: "Title and at least one scenario required" })
    return
  }
  const campaign = await prisma.companyExamCampaign.create({
    data: {
      companyId,
      title: sanitize(title),
      description: sanitizeOptional(description) ?? "",
      token: generateToken(),
      scenarioIds: JSON.stringify(scenarioIds),
      maxCandidates: maxCandidates || 0,
      startsAt: startsAt ? new Date(startsAt) : null,
      endsAt: endsAt ? new Date(endsAt) : null,
    },
  })
  res.json(campaign)
})

router.get("/api/company/campaigns", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const campaigns = await prisma.companyExamCampaign.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { candidates: true } } },
  })
  res.json({ results: campaigns.map(c => ({ ...c, candidateCount: c._count.candidates })) })
})

router.get("/api/company/campaigns/:id", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const id = req.params.id as string
  const campaign = await prisma.companyExamCampaign.findFirst({
    where: { id, companyId },
    include: { candidates: { orderBy: { createdAt: "desc" } } },
  })
  if (!campaign) {
    res.status(404).json({ error: "Campaign not found" })
    return
  }
  const scenarioIds = JSON.parse(campaign.scenarioIds)
  const scenarios = await prisma.communityScenario.findMany({
    where: { id: { in: scenarioIds } },
    select: { id: true, title: true, type: true, difficulty: true },
  })
  res.json({ ...campaign, scenarioDetails: scenarios })
})

router.patch("/api/company/campaigns/:id", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const id = req.params.id as string
  const { active, title, description, startsAt, endsAt, maxCandidates } = req.body
  const campaign = await prisma.companyExamCampaign.findFirst({ where: { id, companyId } })
  if (!campaign) {
    res.status(404).json({ error: "Campaign not found" })
    return
  }
  const updated = await prisma.companyExamCampaign.update({
    where: { id },
    data: {
      ...(active !== undefined && { active }),
      ...(title !== undefined && { title: sanitize(title) }),
      ...(description !== undefined && { description: sanitizeOptional(description) ?? "" }),
      ...(startsAt !== undefined && { startsAt: startsAt ? new Date(startsAt) : null }),
      ...(endsAt !== undefined && { endsAt: endsAt ? new Date(endsAt) : null }),
      ...(maxCandidates !== undefined && { maxCandidates }),
    },
  })
  res.json(updated)
})

router.delete("/api/company/campaigns/:id", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const id = req.params.id as string
  const campaign = await prisma.companyExamCampaign.findFirst({ where: { id, companyId } })
  if (!campaign) {
    res.status(404).json({ error: "Campaign not found" })
    return
  }
  await prisma.companyExamCampaign.delete({ where: { id } })
  res.json({ success: true })
})

router.post("/api/company/campaigns/:id/invite", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const id = req.params.id as string
  const { emails } = req.body
  if (!emails || !Array.isArray(emails) || emails.length === 0) {
    res.status(400).json({ error: "Emails array required" })
    return
  }
  const campaign = await prisma.companyExamCampaign.findFirst({ where: { id, companyId } })
  if (!campaign) {
    res.status(404).json({ error: "Campaign not found" })
    return
  }
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { name: true } })
  const candidates = []
  for (const email of emails) {
    if (!email?.trim()) continue
    const sanitizedEmail = sanitize(email.trim())
    if (!sanitizedEmail || !EMAIL_RE.test(sanitizedEmail)) continue
    const existing = await prisma.companyExamCandidate.findFirst({
      where: { campaignId: id, email: sanitizedEmail },
    })
    if (existing) continue
    const candidate = await prisma.companyExamCandidate.create({
      data: { campaignId: id, name: sanitizedEmail.split("@")[0], email: sanitizedEmail },
    })
    candidates.push(candidate)
    emitCampaignUpdate(id, "candidate:new", {
      id: candidate.id, name: candidate.name, email: candidate.email,
      status: "pending", score: 0, maxScore: 0, focusLossCount: 0,
    })
    // Email invite
    sendEmail(
      sanitizedEmail,
      `Anda diundang mengikuti ujian rekrutmen ${company?.name || "Perusahaan"}`,
      buildEmailHtml(
        `Undangan Ujian Rekrutmen`,
        `Halo,<br><br>` +
        `Anda diundang untuk mengikuti ujian rekrutmen <strong>${campaign.title}</strong> oleh <strong>${company?.name || "Perusahaan"}</strong> di DevLab Academy.<br><br>` +
        `Ujian ini akan menguji kemampuan teknis Anda. Hasil ujian akan digunakan sebagai bahan pertimbangan rekrutmen.`,
        `Mulai Ujian`,
        `${FRONTEND_URL}/company/exam/${campaign.token}`,
      ),
    ).catch(e => console.error('[email] Failed to send campaign invite:', e))
  }
  res.json({ results: candidates, count: candidates.length })
})

router.get("/api/company/candidates/:candidateId", async (req: Request, res: Response) => {
  const candidateId = req.params.candidateId as string
  const candidate = await prisma.companyExamCandidate.findUnique({
    where: { id: candidateId },
    include: { campaign: { select: { title: true, scenarioIds: true, companyId: true } } },
  })
  if (!candidate || candidate.campaign.companyId !== (req as any).companyId) {
    res.status(404).json({ error: "Not found" })
    return
  }
  const answers = JSON.parse(candidate.answers || "[]")
  const scenarioIds = JSON.parse(candidate.campaign.scenarioIds)
  const scenarios = await prisma.communityScenario.findMany({
    where: { id: { in: scenarioIds } },
    select: { id: true, title: true, type: true },
  })
  res.json({ ...candidate, answers, scenarioDetails: scenarios })
})

// ── Company Member Management ──

// Helper: get current member info & check power
async function getCurrentMember(companyId: string, userId: string) {
  return prisma.companyMember.findUnique({
    where: { companyId_userId: { companyId, userId } },
  })
}

// List all members of the company
router.get("/api/company/members", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const members = await prisma.companyMember.findMany({
    where: { companyId },
    orderBy: { powerLevel: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true, avatar: true } },
    },
  })
  res.json({ results: members })
})

// Invite a user to the company (must have higher power level than target position)
router.post("/api/company/members/invite", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const { email, position, powerLevel } = req.body

  if (!email) {
    res.status(400).json({ error: "Email wajib diisi" })
    return
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Format email tidak valid" })
    return
  }

  const sanitizedEmail = sanitize(email)
  if (!sanitizedEmail) {
    res.status(400).json({ error: "Email tidak valid" })
    return
  }

  const user = await prisma.user.findUnique({ where: { email: sanitizedEmail } })
  if (!user) {
    res.status(404).json({ error: "User dengan email tersebut tidak ditemukan" })
    return
  }

  const existing = await prisma.companyMember.findUnique({
    where: { companyId_userId: { companyId, userId: user.id } },
  })
  if (existing) {
    res.status(400).json({ error: "User sudah menjadi anggota perusahaan ini" })
    return
  }

  const member = await prisma.companyMember.create({
    data: {
      companyId,
      userId: user.id,
      invitedBy: companyId,
      position: sanitizeOptional(position) || "Staff",
      powerLevel: powerLevel ?? 1,
      status: "accepted",
    },
    include: {
      user: { select: { id: true, name: true, email: true, avatar: true } },
    },
  })

  res.json(member)
})

// Update member position / power level
router.put("/api/company/members/:memberId", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const memberId = req.params.memberId as string
  const { position, powerLevel } = req.body

  const member = await prisma.companyMember.findFirst({
    where: { id: memberId, companyId },
  })
  if (!member) {
    res.status(404).json({ error: "Anggota tidak ditemukan" })
    return
  }

  // CEO cannot be demoted
  if (member.position === "CEO") {
    res.status(403).json({ error: "Tidak dapat mengubah posisi CEO" })
    return
  }

  const updated = await prisma.companyMember.update({
    where: { id: memberId },
    data: {
      ...(position !== undefined && { position: sanitize(position) }),
      ...(powerLevel !== undefined && { powerLevel }),
    },
    include: {
      user: { select: { id: true, name: true, email: true, avatar: true } },
    },
  })

  res.json(updated)
})

// Remove member from company
router.delete("/api/company/members/:memberId", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const memberId = req.params.memberId as string

  const member = await prisma.companyMember.findFirst({
    where: { id: memberId, companyId },
  })
  if (!member) {
    res.status(404).json({ error: "Anggota tidak ditemukan" })
    return
  }

  if (member.position === "CEO") {
    res.status(403).json({ error: "Tidak dapat menghapus CEO" })
    return
  }

  await prisma.companyMember.delete({ where: { id: memberId } })
  res.json({ success: true })
})

// ── Candidate Search ──

router.get("/api/company/candidates/search", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const { q, track, minXp, title, sort, page: pageStr, limit: limitStr } = req.query
  const page = Math.max(1, parseInt(pageStr as string) || 1)
  const limit = Math.min(50, Math.max(1, parseInt(limitStr as string) || 20))

  // Build where clause: only show users open to work
  const where: Record<string, unknown> = { openToWork: true, suspended: false }

  if (q && typeof q === "string" && q.trim().length >= 2) {
    where.OR = [
      { name: { contains: q.trim() } },
      { email: { contains: q.trim() } },
      { title: { contains: q.trim() } },
    ]
  }
  if (title && typeof title === "string" && title.trim()) {
    where.title = { contains: title.trim() }
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        id: true, name: true, email: true, avatar: true, title: true, openToWork: true,
        progress: {
          where: { completed: true },
          select: { scenario: { select: { xpReward: true, module: { select: { track: { select: { slug: true, name: true } } } } } } },
        },
        credentials: { select: { trackSlug: true, trackName: true, level: true, score: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ])

  // Calculate XP and filter by minXp
  let candidates = users.map(u => {
    const totalXp = u.progress.reduce((s, p) => s + p.scenario.xpReward, 0)
    const trackMap: Record<string, { name: string; completed: number }> = {}
    for (const p of u.progress) {
      const slug = p.scenario.module.track.slug
      if (!trackMap[slug]) trackMap[slug] = { name: p.scenario.module.track.name, completed: 0 }
      trackMap[slug].completed++
    }
    return {
      id: u.id, name: u.name, email: u.email, avatar: u.avatar, title: u.title,
      totalXp,
      credentials: u.credentials,
      trackSummary: Object.entries(trackMap).map(([slug, info]) => ({ slug, name: info.name, completed: info.completed })),
    }
  })

  // Filter by min XP
  if (minXp) {
    const minVal = parseInt(minXp as string) || 0
    if (minVal > 0) candidates = candidates.filter(c => c.totalXp >= minVal)
  }

  // Filter by track
  if (track && typeof track === "string" && track.trim()) {
    candidates = candidates.filter(c => c.trackSummary.some(t => t.slug === track))
  }

  // Sort
  if (sort === "xp") candidates.sort((a, b) => b.totalXp - a.totalXp)
  else if (sort === "name") candidates.sort((a, b) => a.name.localeCompare(b.name))
  else candidates.sort((a, b) => b.totalXp - a.totalXp)

  // Manual pagination after filters
  const totalFiltered = candidates.length
  const results = candidates.slice((page - 1) * limit, page * limit)

  res.json({
    results,
    pagination: { page, limit, total: totalFiltered, totalPages: Math.ceil(totalFiltered / limit) },
  })
})

// Get candidate detail for company (extended profile)
router.get("/api/company/candidates/:userId", async (req: Request, res: Response) => {
  const userId = req.params.userId as string

  const user = await prisma.user.findUnique({
    where: { id: userId, suspended: false },
    select: { id: true, name: true, email: true, avatar: true, title: true, openToWork: true },
  })
  if (!user) {
    res.status(404).json({ error: "Candidate not found" })
    return
  }

  const [xpResult, completedCount, badges, credentials, recentActivity, communityCount] = await Promise.all([
    prisma.xpEvent.aggregate({ where: { userId }, _sum: { amount: true } }),
    prisma.userProgress.count({ where: { userId, completed: true } }),
    prisma.badge.findMany({ where: { userId, unlocked: true } }),
    prisma.skillCredential.findMany({ where: { userId }, orderBy: { issuedAt: "desc" } }),
    prisma.xpEvent.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.communityScenario.count({ where: { userId, published: true } }),
  ])

  const totalXp = xpResult._sum?.amount ?? 0
  const level = Math.floor(totalXp / 500) + 1

  // Track progress
  const tracks = await prisma.track.findMany({
    include: {
      modules: {
        include: {
          scenarios: {
            include: {
              progress: { where: { userId, completed: true }, select: { score: true } },
            },
          },
        },
      },
    },
  })

  const trackProgress = tracks.map(t => {
    const total = t.modules.reduce((s, m) => s + m.scenarios.length, 0)
    const done = t.modules.reduce((s, m) => s + m.scenarios.filter(sc => sc.progress.length > 0).length, 0)
    const scores = t.modules.flatMap(m => m.scenarios.flatMap(sc => sc.progress.map(p => p.score).filter(Boolean)))
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a: number, b: any) => a + b, 0) / scores.length) : 0
    return { slug: t.slug, name: t.name, icon: t.icon, completed: done, total, avgScore }
  })

  res.json({ ...user, totalXp, level, completedCount, badges, credentials, trackProgress, recentActivity, communityCount })
})

export default router
export { publicRouter }
