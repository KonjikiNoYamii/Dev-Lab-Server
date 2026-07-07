import { Router, Request, Response } from "express"
import { prisma } from "../db.js"
import { hashPassword, verifyPassword, createToken } from "../auth.js"
import { sanitize } from "../sanitize.js"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const router = Router()

router.post("/api/auth/login", async (req: Request, res: Response) => {
  const { email, password } = req.body
  if (!email || !password) {
    res.status(400).json({ error: "Email dan password wajib diisi" })
    return
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Format email tidak valid" })
    return
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    res.status(401).json({ error: "Email tidak terdaftar" })
    return
  }

  const valid = await verifyPassword(password, user.password)
  if (!valid) {
    res.status(401).json({ error: "Password salah" })
    return
  }

  const token = createToken(user.id)
  res.cookie("token", token, { httpOnly: true, maxAge: 604800000, sameSite: "lax" })
  res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar, onboarded: user.onboarded } })
})

router.post("/api/auth/register", async (req: Request, res: Response) => {
  const { name, email, password } = req.body
  if (!name || !email || !password) {
    res.status(400).json({ error: "Semua field wajib diisi" })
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

  const existing = await prisma.user.findUnique({ where: { email: sanitizedEmail } })
  if (existing) {
    res.status(400).json({ error: "Email sudah terdaftar" })
    return
  }

  const hashed = await hashPassword(password)
  const user = await prisma.user.create({ data: { name: sanitizedName, email: sanitizedEmail, password: hashed } })
  const token = createToken(user.id)
  res.cookie("token", token, { httpOnly: true, maxAge: 604800000, sameSite: "lax" })
  res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar, onboarded: user.onboarded } })
})

router.post("/api/auth/logout", (_req: Request, res: Response) => {
  res.clearCookie("token")
  res.json({ success: true })
})

router.get("/api/auth/me", async (req: Request, res: Response) => {
  const token = req.cookies?.token
  if (!token) {
    res.status(401).json({ error: "Not authenticated" })
    return
  }

  const { verifyToken } = await import("../auth.js")
  const payload = verifyToken(token)
  if (!payload) {
    res.status(401).json({ error: "Invalid token" })
    return
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true, name: true, email: true, role: true, avatar: true, onboarded: true,
      companyMemberships: {
        select: {
          id: true, position: true, powerLevel: true,
          company: { select: { id: true, name: true, logo: true, industry: true } },
        },
      },
    },
  })
  if (!user) {
    res.status(401).json({ error: "User not found" })
    return
  }

  res.json(user)
})

router.get("/api/auth/search", async (req: Request, res: Response) => {
  const token = req.cookies?.token
  if (!token) {
    res.status(401).json({ error: "Not authenticated" })
    return
  }

  const { verifyToken } = await import("../auth.js")
  const payload = verifyToken(token)
  if (!payload) {
    res.status(401).json({ error: "Invalid token" })
    return
  }

  const q = (req.query.q as string || "").toLowerCase().trim()
  if (!q) {
    res.json([])
    return
  }

  const users = await prisma.user.findMany({
    where: {
      name: { contains: q },
    },
    select: { id: true, name: true, avatar: true },
    take: 10,
  })

  res.json(users)
})

export default router
