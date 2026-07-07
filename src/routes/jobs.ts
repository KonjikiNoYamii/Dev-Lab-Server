import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { createNotification } from "./notifications.js"
import { sanitize, sanitizeOptional } from "../sanitize.js"

export const publicRouter = Router()
export const protectedRouter = Router()

// ── Public: List active job postings ──

publicRouter.get("/api/jobs", async (req: Request, res: Response) => {
  try {
    const { q, type, location, track, sort, page: pageStr, limit: limitStr } = req.query
    const page = Math.max(1, parseInt(pageStr as string) || 1)
    const limit = Math.min(50, Math.max(1, parseInt(limitStr as string) || 20))

    const where: Record<string, unknown> = { active: true }
    if (q && typeof q === "string" && q.trim()) {
      const sanitizedQ = sanitize(q.trim())
      where.OR = [
        { title: { contains: sanitizedQ } },
        { description: { contains: sanitizedQ } },
      ]
    }
    if (type && typeof type === "string" && type.trim()) where.type = type
    if (location && typeof location === "string" && location.trim()) where.location = { contains: sanitize(location.trim()) }

    const [total, jobs] = await Promise.all([
      prisma.jobPosting.count({ where }),
      prisma.jobPosting.findMany({
        where,
        include: {
          company: { select: { id: true, name: true, logo: true, industry: true, verified: true } },
          _count: { select: { applications: true } },
        },
        orderBy: sort === "oldest" ? { createdAt: "asc" } : { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ])

    let results = jobs

    if (track && typeof track === "string" && track.trim()) {
      results = results.filter(j => {
        const slugs: string[] = JSON.parse(j.trackSlugs || "[]")
        return slugs.includes(track)
      })
    }

    const totalFiltered = results.length
    results = results.slice((page - 1) * limit, page * limit)

    res.json({
      results,
      pagination: { page, limit, total: totalFiltered, totalPages: Math.ceil(totalFiltered / limit) },
    })
  } catch (e: any) {
    console.error("[jobs] list error:", e)
    res.status(500).json({ error: e?.message || "Gagal memuat lowongan" })
  }
})

// ── Public: Get job detail ──

publicRouter.get("/api/jobs/:id", async (req: Request, res: Response) => {
  try {
    const job = await prisma.jobPosting.findUnique({
      where: { id: req.params.id as string },
      include: {
        company: { select: { id: true, name: true, logo: true, description: true, website: true, industry: true, companySize: true, verified: true } },
        _count: { select: { applications: true } },
      },
    })
    if (!job || !job.active) {
      res.status(404).json({ error: "Lowongan tidak ditemukan" })
      return
    }
    res.json({
      ...job,
      requirements: JSON.parse(job.requirements || "[]"),
      trackSlugs: JSON.parse(job.trackSlugs || "[]"),
    })
  } catch (e: any) {
    console.error("[jobs] detail error:", e)
    res.status(500).json({ error: e?.message || "Gagal memuat detail lowongan" })
  }
})

// ── Student: Apply to a job ──

protectedRouter.post("/api/jobs/:id/apply", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const jobId = req.params.id as string
    const { message } = req.body

    const job = await prisma.jobPosting.findUnique({ where: { id: jobId } })
    if (!job || !job.active) {
      res.status(404).json({ error: "Lowongan tidak ditemukan atau sudah ditutup" })
      return
    }

    const existing = await prisma.jobApplication.findUnique({
      where: { jobPostingId_userId: { jobPostingId: jobId, userId } },
    })
    if (existing) {
      res.status(400).json({ error: "Anda sudah melamar ke lowongan ini" })
      return
    }

    const application = await prisma.jobApplication.create({
      data: { jobPostingId: jobId, userId, message: sanitizeOptional(message) || "" },
      include: {
        jobPosting: {
          include: { company: { select: { name: true, logo: true } } },
        },
        user: { select: { name: true } },
      },
    })

    // Notify company
    const userName = (application as any).user?.name || "Seseorang"
    createNotification({
      companyId: job.companyId,
      type: "job_application",
      title: "Lamaran Baru",
      body: `${userName} melamar ke "${job.title}"`,
      link: `/company/manage?tab=lowongan`,
    }).catch(() => {})

    // Notify applicant
    createNotification({
      userId,
      type: "application_submitted",
      title: "Lamaran Terkirim",
      body: `Lamaran Anda untuk "${job.title}" berhasil dikirim`,
      link: `/profile/applications`,
    }).catch(() => {})

    res.json(application)
  } catch (e: any) {
    console.error("[jobs] apply error:", e)
    res.status(500).json({ error: e?.message || "Gagal melamar" })
  }
})

// ── Student: Skill match for a job (authenticated) ──

protectedRouter.get("/api/jobs/:id/skill-match", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const jobId = req.params.id as string

    const job = await prisma.jobPosting.findUnique({ where: { id: jobId }, select: { trackSlugs: true } })
    if (!job) {
      res.status(404).json({ error: "Lowongan tidak ditemukan" })
      return
    }

    const jobSlugs: string[] = JSON.parse(job.trackSlugs || "[]")
    if (!jobSlugs.length) {
      res.json({ total: 0, matched: 0, matchPercent: 0, matchedSkills: [], missingSkills: [] })
      return
    }

    const credentials = await prisma.skillCredential.findMany({
      where: { userId },
      select: { trackSlug: true, trackName: true, level: true, score: true },
    })

    const userSlugs = new Set(credentials.map(c => c.trackSlug))
    const matched = credentials.filter(c => jobSlugs.includes(c.trackSlug))
    const missing = jobSlugs.filter(s => !userSlugs.has(s))

    const matchedSkills = matched.map(c => ({
      slug: c.trackSlug,
      name: c.trackName,
      level: c.level,
      score: c.score,
    }))

    const missingSkills = await Promise.all(
      missing.map(async slug => {
        const track = await prisma.track.findUnique({ where: { slug }, select: { name: true } })
        return { slug, name: track?.name || slug }
      })
    )

    res.json({
      total: jobSlugs.length,
      matched: matched.length,
      matchPercent: Math.round((matched.length / jobSlugs.length) * 100),
      matchedSkills,
      missingSkills,
    })
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Gagal menghitung skill match" })
  }
})

// ── Student: List my applications ──

protectedRouter.get("/api/user/applications", async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId
    const applications = await prisma.jobApplication.findMany({
      where: { userId },
      include: {
        jobPosting: {
          include: { company: { select: { id: true, name: true, logo: true, industry: true, verified: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    })
    res.json({ results: applications })
  } catch (e: any) {
    console.error("[jobs] my applications error:", e)
    res.status(500).json({ error: e?.message || "Gagal memuat lamaran" })
  }
})

// ── Company: CRUD job postings ──

export const companyRouter = Router()

companyRouter.get("/api/company/jobs", async (req: Request, res: Response) => {
  try {
    const companyId = (req as any).companyId
    const jobs = await prisma.jobPosting.findMany({
      where: { companyId },
      include: {
        _count: { select: { applications: true } },
        applications: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            user: { select: { id: true, name: true, email: true, avatar: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    })
    res.json({ results: jobs })
  } catch (e: any) {
    console.error("[jobs] company list error:", e)
    res.status(500).json({ error: e?.message || "Gagal memuat lowongan" })
  }
})

companyRouter.post("/api/company/jobs", async (req: Request, res: Response) => {
  try {
    const companyId = (req as any).companyId
    const { title, description, location, type, salaryMin, salaryMax, currency, requirements, trackSlugs } = req.body
    if (!title || !description) {
      res.status(400).json({ error: "Judul dan deskripsi wajib diisi" })
      return
    }
    const job = await prisma.jobPosting.create({
      data: {
        companyId,
        title: sanitize(title),
        description: sanitize(description),
        location: sanitizeOptional(location) || "Remote",
        type: type || "full-time",
        salaryMin: salaryMin ? parseInt(salaryMin) : null,
        salaryMax: salaryMax ? parseInt(salaryMax) : null,
        currency: currency || "IDR",
        requirements: JSON.stringify(requirements || []),
        trackSlugs: JSON.stringify(trackSlugs || []),
      },
    })
    res.json(job)
  } catch (e: any) {
    console.error("[jobs] create error:", e)
    res.status(500).json({ error: e?.message || "Gagal membuat lowongan" })
  }
})

companyRouter.get("/api/company/jobs/:id", async (req: Request, res: Response) => {
  try {
    const companyId = (req as any).companyId
    const job = await prisma.jobPosting.findFirst({
      where: { id: req.params.id as string, companyId },
      include: {
        _count: { select: { applications: true } },
      },
    })
    if (!job) {
      res.status(404).json({ error: "Lowongan tidak ditemukan" })
      return
    }
    res.json({
      ...job,
      requirements: JSON.parse(job.requirements || "[]"),
      trackSlugs: JSON.parse(job.trackSlugs || "[]"),
    })
  } catch (e: any) {
    console.error("[jobs] company detail error:", e)
    res.status(500).json({ error: e?.message || "Gagal memuat detail lowongan" })
  }
})

companyRouter.patch("/api/company/jobs/:id", async (req: Request, res: Response) => {
  try {
    const companyId = (req as any).companyId
    const job = await prisma.jobPosting.findFirst({ where: { id: req.params.id as string, companyId } })
    if (!job) {
      res.status(404).json({ error: "Lowongan tidak ditemukan" })
      return
    }
    const { title, description, location, type, salaryMin, salaryMax, currency, requirements, trackSlugs, active } = req.body
    const data: Record<string, unknown> = {}
    if (title !== undefined) data.title = sanitize(title)
    if (description !== undefined) data.description = sanitize(description)
    if (location !== undefined) data.location = sanitize(location)
    if (type !== undefined) data.type = type
    if (salaryMin !== undefined) data.salaryMin = salaryMin ? parseInt(salaryMin) : null
    if (salaryMax !== undefined) data.salaryMax = salaryMax ? parseInt(salaryMax) : null
    if (currency !== undefined) data.currency = currency
    if (requirements !== undefined) data.requirements = JSON.stringify(requirements)
    if (trackSlugs !== undefined) data.trackSlugs = JSON.stringify(trackSlugs)
    if (active !== undefined) {
      data.active = active
      if (!active) data.closedAt = new Date()
    }
    const updated = await prisma.jobPosting.update({ where: { id: job.id }, data })
    res.json(updated)
  } catch (e: any) {
    console.error("[jobs] update error:", e)
    res.status(500).json({ error: e?.message || "Gagal memperbarui lowongan" })
  }
})

companyRouter.delete("/api/company/jobs/:id", async (req: Request, res: Response) => {
  try {
    const companyId = (req as any).companyId
    const job = await prisma.jobPosting.findFirst({ where: { id: req.params.id as string, companyId } })
    if (!job) {
      res.status(404).json({ error: "Lowongan tidak ditemukan" })
      return
    }
    await prisma.jobPosting.update({ where: { id: job.id }, data: { active: false, closedAt: new Date() } })
    res.json({ success: true })
  } catch (e: any) {
    console.error("[jobs] delete error:", e)
    res.status(500).json({ error: e?.message || "Gagal menutup lowongan" })
  }
})

// ── Company: Manage applications ──

companyRouter.get("/api/company/jobs/:id/applications", async (req: Request, res: Response) => {
  try {
    const companyId = (req as any).companyId
    const job = await prisma.jobPosting.findFirst({ where: { id: req.params.id as string, companyId } })
    if (!job) {
      res.status(404).json({ error: "Lowongan tidak ditemukan" })
      return
    }
    const applications = await prisma.jobApplication.findMany({
      where: { jobPostingId: job.id },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
    })
    res.json({ results: applications })
  } catch (e: any) {
    console.error("[jobs] applications list error:", e)
    res.status(500).json({ error: e?.message || "Gagal memuat pelamar" })
  }
})

companyRouter.patch("/api/company/jobs/:jobId/applications/:applicationId", async (req: Request, res: Response) => {
  try {
    const companyId = (req as any).companyId
    const { jobId, applicationId } = req.params as { jobId: string; applicationId: string }
    const { status } = req.body

    const validStatuses = ["pending", "reviewed", "shortlisted", "rejected", "accepted"]
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: "Status tidak valid" })
      return
    }

    const job = await prisma.jobPosting.findFirst({ where: { id: jobId, companyId } })
    if (!job) {
      res.status(404).json({ error: "Lowongan tidak ditemukan" })
      return
    }

    const application = await prisma.jobApplication.findFirst({
      where: { id: applicationId, jobPostingId: jobId },
    })
    if (!application) {
      res.status(404).json({ error: "Lamaran tidak ditemukan" })
      return
    }

    const updated = await prisma.jobApplication.update({
      where: { id: applicationId },
      data: { status },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true, title: true } },
        jobPosting: { select: { title: true } },
      },
    })

    // Notify applicant about status change
    const statusLabels: Record<string, string> = {
      reviewed: "Ditinjau", shortlisted: "Masuk Kandidat",
      rejected: "Ditolak", accepted: "Diterima",
    }
    const label = statusLabels[status] || status
    createNotification({
      userId: application.userId,
      type: "application_status",
      title: "Status Lamaran Berubah",
      body: `Lamaran untuk "${updated.jobPosting.title}" sekarang: ${label}`,
      link: `/profile/applications`,
    }).catch(() => {})

    res.json(updated)
  } catch (e: any) {
    console.error("[jobs] update application error:", e)
    res.status(500).json({ error: e?.message || "Gagal memperbarui status lamaran" })
  }
})
