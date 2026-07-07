import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { sanitize } from "../sanitize.js"

const router = Router()

// ── Official scenario comments ──

router.get("/api/scenarios/:scenarioId/comments", async (req: Request, res: Response) => {
  const scenarioId = req.params.scenarioId as string
  const comments = await prisma.comment.findMany({
    where: { scenarioId, parentId: null },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true } } },
      },
    },
  })
  res.json(comments)
})

router.post("/api/scenarios/:scenarioId/comments", async (req: Request, res: Response) => {
  const userId = req.userId!
  const scenarioId = req.params.scenarioId as string
  const { content, parentId } = req.body
  if (!content?.trim()) { res.status(400).json({ error: "Content is required" }); return }

  const comment = await prisma.comment.create({
    data: { scenarioId, userId, content: sanitize(content), parentId: parentId ?? undefined },
    include: { user: { select: { id: true, name: true } } },
  })
  res.json(comment)
})

// ── Community content comments ──

router.get("/api/community/:scenarioId/comments", async (req: Request, res: Response) => {
  const scenarioId = req.params.scenarioId as string
  const comments = await prisma.communityComment.findMany({
    where: { scenarioId, parentId: null },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true } } },
      },
    },
  })
  res.json(comments)
})

router.post("/api/community/:scenarioId/comments", async (req: Request, res: Response) => {
  const userId = req.userId!
  const scenarioId = req.params.scenarioId as string
  const { content, parentId } = req.body
  if (!content?.trim()) { res.status(400).json({ error: "Content is required" }); return }

  const scenario = await prisma.communityScenario.findUnique({ where: { id: scenarioId } })
  if (!scenario || !scenario.published) {
    res.status(404).json({ error: "Scenario not found" })
    return
  }

  const comment = await prisma.communityComment.create({
    data: { scenarioId, userId, content: sanitize(content), parentId: parentId ?? undefined },
    include: { user: { select: { id: true, name: true } } },
  })
  res.json(comment)
})

// ── Delete (works for both, by id) ──

router.delete("/api/comments/:id", async (req: Request, res: Response) => {
  const userId = req.userId!
  const id = req.params.id as string

  const comment = await prisma.comment.findUnique({ where: { id } })
  const communityComment = !comment ? await prisma.communityComment.findUnique({ where: { id } }) : null

  const target = comment || communityComment
  if (!target) { res.status(404).json({ error: "Comment not found" }); return }
  if (target.userId !== userId) { res.status(403).json({ error: "Not authorized" }); return }

  if (comment) await prisma.comment.delete({ where: { id } })
  else await prisma.communityComment.delete({ where: { id } })

  res.json({ success: true })
})

export default router
