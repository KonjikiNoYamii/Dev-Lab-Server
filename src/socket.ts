import { Server as SocketServer } from "socket.io"
import type { Server as HttpServer } from "http"

let io: SocketServer | null = null

const ALLOWED_ORIGINS = (process.env.FRONTEND_URL || "http://localhost:5173").split(",").map(s => s.trim())

export function initSocket(httpServer: HttpServer) {
  io = new SocketServer(httpServer, {
    cors: { origin: ALLOWED_ORIGINS, methods: ["GET", "POST"], credentials: true },
  })

  io.on("connection", (socket) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token
    if (!token) {
      socket.disconnect()
      return
    }

    // Join campaign rooms for live tracking
    socket.on("join-campaign", (campaignId: string) => {
      if (typeof campaignId !== "string") return
      socket.join(`campaign:${campaignId}`)
    })

    socket.on("leave-campaign", (campaignId: string) => {
      if (typeof campaignId !== "string") return
      socket.leave(`campaign:${campaignId}`)
    })
  })

  return io
}

export function getIO() {
  return io
}

export function emitCampaignUpdate(campaignId: string, event: string, data: any) {
  io?.to(`campaign:${campaignId}`).emit(event, data)
}
