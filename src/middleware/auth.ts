import { Request, Response, NextFunction } from "express"
import { verifyToken } from "../auth.js"
import { prisma } from "../db.js"

declare global {
  namespace Express {
    interface Request {
      userId?: string
      userRole?: string
    }
  }
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.userId) { next(); return }
  const token = req.cookies?.token
  if (!token) {
    if (req.cookies?.company_token) {
      next()
      return
    }
    res.status(401).json({ error: "Unauthorized" })
    return
  }

  const payload = verifyToken(token)
  if (!payload) {
    res.status(401).json({ error: "Invalid token" })
    return
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, role: true, suspended: true },
  })

  if (!user) {
    res.status(401).json({ error: "User not found" })
    return
  }

  if (user.suspended) {
    res.clearCookie("token")
    res.status(403).json({ error: "Akun Anda telah dinonaktifkan" })
    return
  }

  req.userId = user.id
  req.userRole = user.role
  next()
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.userRole || !roles.includes(req.userRole)) {
      res.status(403).json({ error: "Forbidden" })
      return
    }
    next()
  }
}
