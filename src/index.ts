import http from "http"
import express from "express"
import cookieParser from "cookie-parser"
import cors from "cors"
import { authMiddleware } from "./middleware/auth.js"
import authRoutes from "./routes/auth.js"
import trackRoutes from "./routes/tracks.js"
import progressRoutes from "./routes/progress.js"
import labRoutes from "./routes/lab.js"
import aiRoutes from "./routes/ai.js"
import leaderboardRoutes from "./routes/leaderboard.js"
import commentRoutes from "./routes/comments.js"
import xpHistoryRoutes from "./routes/xp-history.js"
import questRoutes from "./routes/quests.js"
import publicProfileRoutes from "./routes/public-profile.js"
import badgeRoutes from "./routes/badges.js"
import { publicRouter as communityPublic, protectedRouter as communityProtected } from "./routes/community.js"
import { protectedRouter as assignmentProtected } from "./routes/assignment.js"
import userRoutes from "./routes/user.js"
import examRoutes from "./routes/exam.js"
import credentialRoutes from "./routes/credentials.js"
import companyRoutes, { publicRouter as companyPublic } from "./routes/company.js"
import flagRoutes from "./routes/flags.js"
import { publicRouter as techhubPublic, protectedRouter as techhubProtected } from "./routes/techhub.js"
import { publicRouter as jobPublic, protectedRouter as jobProtected, companyRouter as jobCompany } from "./routes/jobs.js"
import { companyMiddleware } from "./routes/company.js"
import statsRoutes from "./routes/stats.js"
import placementRoutes from "./routes/placement.js"
import { notificationRouter, companyNotificationRouter } from "./routes/notifications.js"
import { publicRouter as incidentPublic, protectedRouter as incidentProtected } from "./routes/incident.js"
import playgroundRoutes from "./routes/playground.js"
import playgroundCodeRoutes from "./routes/playground-code.js"
import { initSocket } from "./socket.js"
import { initDatabaseEngine } from "./engine/database.js"

const app = express()
const server = http.createServer(app)
const PORT = parseInt(process.env.PORT || "3001", 10)

app.use(express.json({ limit: "10mb" }))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
}))

// Simple in-memory rate limiter
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: any, res: any, next: any) => {
    const ip = req.ip || req.headers["x-forwarded-for"] || req.connection?.remoteAddress || "unknown"
    const key = `${ip}:${req.originalUrl}`
    const now = Date.now()
    const entry = rateLimitMap.get(key)
    if (!entry || now > entry.resetAt) {
      rateLimitMap.set(key, { count: 1, resetAt: now + windowMs })
      next()
    } else if (entry.count >= maxRequests) {
      res.status(429).json({ error: "Terlalu banyak permintaan. Coba lagi nanti." })
    } else {
      entry.count++
      next()
    }
  }
}

// Apply rate limiting to auth & public endpoints
app.use("/api/auth", rateLimit(20, 60000))
app.use("/api/company/login", rateLimit(10, 60000))
app.use("/api/company/register", rateLimit(5, 60000))

app.use(authRoutes)
app.use(publicProfileRoutes)
app.use(communityPublic)
app.use(techhubPublic)
app.use(jobPublic)
// Health check (public, before auth)
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime(), timestamp: new Date().toISOString() })
})
app.use(rateLimit(100, 60000))

// Stats endpoint (public read-only)
app.use(statsRoutes)

// Incident public routes (list scenarios, get detail) — before authMiddleware so unauthenticated users can browse
app.use("/api/incident", incidentPublic)

// Company public routes (login, register, exam) — before auth
app.use(companyPublic)

app.use(authMiddleware)

// Rate limiting for specific protected endpoints (after auth, before route handlers)
app.use("/api/progress", rateLimit(30, 60000))
app.use("/api/lab", rateLimit(60, 60000))
app.use("/api/incident", rateLimit(60, 60000))
app.use("/api/community", rateLimit(10, 60000))
app.use("/api/scenarios", rateLimit(20, 60000))
app.use("/api/ai", rateLimit(10, 60000))

app.use("/api/incident", incidentProtected)
app.use(notificationRouter)
app.use(placementRoutes)
app.use(trackRoutes)
app.use(progressRoutes)
app.use(labRoutes)
app.use(aiRoutes)
app.use(leaderboardRoutes)
app.use(commentRoutes)
app.use(xpHistoryRoutes)
app.use(questRoutes)
app.use(playgroundRoutes)
app.use(playgroundCodeRoutes)
app.use(badgeRoutes)
app.use(communityProtected)
app.use(assignmentProtected)
app.use(userRoutes)
app.use(jobProtected)
app.use(examRoutes)
app.use(techhubProtected)
app.use(credentialRoutes)
app.use(flagRoutes)
app.use(companyRoutes)
app.use(companyMiddleware)
app.use(companyNotificationRouter)
app.use(jobCompany)

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: "Endpoint tidak ditemukan" })
})

// Global error handler
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error("Unhandled error:", err)
  res.status(500).json({ error: "Internal server error" })
})

initSocket(server)

initDatabaseEngine().then(() => {
  console.log("SQLite database engine initialized")
})

server.listen(PORT, "0.0.0.0", () => {
  console.log(`DevLab Academy API running at http://localhost:${PORT}`)
})
