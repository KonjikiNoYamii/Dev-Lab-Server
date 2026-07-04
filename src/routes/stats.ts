import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

// Public user listing (for simulator & candidate search)
router.get("/api/users", async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, name: true, title: true, avatar: true, openToWork: true },
      take: 100,
      orderBy: { createdAt: "desc" },
    })
    res.json({ results: users })
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

router.get("/api/stats", async (_req: Request, res: Response) => {
  try {
    const [users, companies, jobs, activeJobs, community, comments, applications, assignments] = await Promise.all([
      prisma.user.count(),
      prisma.company.count(),
      prisma.jobPosting.count(),
      prisma.jobPosting.count({ where: { active: true } }),
      prisma.communityScenario.count(),
      prisma.communityComment.count(),
      prisma.jobApplication.count(),
      prisma.communityAssignment.count(),
    ])

    // Recent activity (last 24h)
    const dayAgo = new Date(Date.now() - 86400000)
    const [newUsers24h, newApps24h, newJobs24h] = await Promise.all([
      prisma.user.count({ where: { createdAt: { gte: dayAgo } } }),
      prisma.jobApplication.count({ where: { createdAt: { gte: dayAgo } } }),
      prisma.jobPosting.count({ where: { createdAt: { gte: dayAgo } } }),
    ])

    // Top content by interaction
    const topScenarios = await prisma.communityScenario.findMany({
      where: { published: true },
      orderBy: { viewCount: "desc" },
      take: 5,
      select: { id: true, title: true, viewCount: true, likeCount: true },
    })

    // Enrich with comment count
    const topWithComments = await Promise.all(
      topScenarios.map(async s => ({
        ...s,
        commentCount: await prisma.communityComment.count({ where: { scenarioId: s.id } }),
      }))
    )

    // Job stats
    const jobsByType = await prisma.jobPosting.groupBy({
      by: ["type"],
      _count: { id: true },
    })

    // Application stats
    const appsByStatus = await prisma.jobApplication.groupBy({
      by: ["status"],
      _count: { id: true },
    })

    // Users with openToWork
    const openToWork = await prisma.user.count({ where: { openToWork: true } })

    res.json({
      timestamp: new Date(),
      uptime: process.uptime(),
      counts: {
        users,
        openToWork,
        companies,
        jobs,
        activeJobs,
        closedJobs: jobs - activeJobs,
        communityScenarios: community,
        comments,
        jobApplications: applications,
        assignments,
      },
      activity24h: {
        newUsers: newUsers24h,
        newApplications: newApps24h,
        newJobs: newJobs24h,
      },
      breakdowns: {
        jobsByType,
        applicationsByStatus: appsByStatus,
      },
      topContent: topWithComments,
    })
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

export default router
