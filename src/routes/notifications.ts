import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { sanitize } from "../sanitize.js"

const router = Router()
const companyRouter = Router()

// ── Helper to create notifications ──
export async function createNotification(data: {
  userId?: string
  companyId?: string
  type: string
  title: string
  body: string
  link?: string
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: data.userId || null,
      companyId: data.companyId || null,
      type: data.type,
      title: sanitize(data.title),
      body: sanitize(data.body),
      link: data.link || "",
    },
  })
  return notification
}

// ── GET /api/notifications — User notifications (authenticated) ──
router.get("/api/notifications", async (req: Request, res: Response) => {
  const userId = (req as any).userId
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  })
  const unreadCount = await prisma.notification.count({
    where: { userId, read: false },
  })
  res.json({ notifications, unreadCount })
})

// ── PATCH /api/notifications/:id/read — Mark user notification as read ──
router.patch("/api/notifications/:id/read", async (req: Request, res: Response) => {
  const userId = (req as any).userId
  const id = req.params.id as string
  const n = await prisma.notification.findUnique({ where: { id } })
  if (!n || n.userId !== userId) {
    res.status(404).json({ error: "Notifikasi tidak ditemukan" })
    return
  }
  await prisma.notification.update({ where: { id }, data: { read: true } })
  res.json({ ok: true })
})

// ── PATCH /api/notifications/read-all — Mark all user notifications as read ──
router.patch("/api/notifications/read-all", async (req: Request, res: Response) => {
  const userId = (req as any).userId
  await prisma.notification.updateMany({
    where: { userId, read: false },
    data: { read: true },
  })
  res.json({ ok: true })
})

// ── GET /api/company/notifications — Company notifications ──
companyRouter.get("/api/company/notifications", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const notifications = await prisma.notification.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
    take: 50,
  })
  const unreadCount = await prisma.notification.count({
    where: { companyId, read: false },
  })
  res.json({ notifications, unreadCount })
})

// ── PATCH /api/company/notifications/:id/read — Mark company notification as read ──
companyRouter.patch("/api/company/notifications/:id/read", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  const id = req.params.id as string
  const n = await prisma.notification.findUnique({ where: { id } })
  if (!n || n.companyId !== companyId) {
    res.status(404).json({ error: "Notifikasi tidak ditemukan" })
    return
  }
  await prisma.notification.update({ where: { id }, data: { read: true } })
  res.json({ ok: true })
})

// ── PATCH /api/company/notifications/read-all ──
companyRouter.patch("/api/company/notifications/read-all", async (req: Request, res: Response) => {
  const companyId = (req as any).companyId
  await prisma.notification.updateMany({
    where: { companyId, read: false },
    data: { read: true },
  })
  res.json({ ok: true })
})

export { router as notificationRouter, companyRouter as companyNotificationRouter }
