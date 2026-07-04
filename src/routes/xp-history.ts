import { Router, Request, Response } from "express"
import { prisma } from "../db.js"

const router = Router()

router.get("/api/xp-history", async (req: Request, res: Response) => {
  const userId = req.userId!
  const events = await prisma.xpEvent.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  })
  res.json(events)
})

export default router
