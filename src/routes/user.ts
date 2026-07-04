import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

// Get own full profile
router.get("/api/user/profile", async (req: Request, res: Response) => {
  const userId = req.userId!
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, avatar: true, title: true, openToWork: true, onboarded: true, role: true },
  })
  res.json(user)
})

// Update avatar (Base64 string)
router.patch("/api/user/avatar", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { avatar } = req.body
  if (typeof avatar !== "string") {
    res.status(400).json({ error: "avatar harus berupa string Base64" })
    return
  }
  const user = await prisma.user.update({
    where: { id: userId },
    data: { avatar },
    select: { id: true, name: true, email: true, avatar: true, title: true, openToWork: true, onboarded: true },
  })
  res.json(user)
})

// Mark onboarding as completed
router.patch("/api/user/onboarded", async (req: Request, res: Response) => {
  const userId = req.userId!
  await prisma.user.update({
    where: { id: userId },
    data: { onboarded: true },
  })
  res.json({ success: true })
})

// Update display name & title
router.patch("/api/user/profile", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { name, title } = req.body
  const data: Record<string, unknown> = {}
  if (name !== undefined) {
    if (!name?.trim()) {
      res.status(400).json({ error: "Nama tidak boleh kosong" })
      return
    }
    data.name = name.trim()
  }
  if (title !== undefined) {
    data.title = title.trim()
  }
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, name: true, email: true, avatar: true, title: true, openToWork: true, onboarded: true },
  })
  res.json(user)
})

// Toggle open-to-work status
router.patch("/api/user/open-to-work", async (req: Request, res: Response) => {
  const userId = req.userId!
  const { openToWork } = req.body
  if (typeof openToWork !== "boolean") {
    res.status(400).json({ error: "openToWork harus boolean" })
    return
  }
  const user = await prisma.user.update({
    where: { id: userId },
    data: { openToWork },
    select: { id: true, name: true, email: true, avatar: true, title: true, openToWork: true, onboarded: true },
  })
  res.json(user)
})

export default router
