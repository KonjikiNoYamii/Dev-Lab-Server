import { Router, Request, Response } from "express"
import { createSession, executeQuery, getSchema, deleteSession } from "../engine/sql.js"

const router = Router()

router.post("/api/playground/sql/start", async (_req: Request, res: Response) => {
  try {
    const sessionId = await createSession()
    const schema = getSchema(sessionId)
    res.json({ sessionId, tables: schema.tables, schema: schema.schema })
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Gagal memulai sesi SQL" })
  }
})

router.post("/api/playground/sql/query", (req: Request, res: Response) => {
  const { sessionId, query } = req.body
  if (!sessionId || !query) {
    res.status(400).json({ error: "sessionId dan query diperlukan" })
    return
  }

  const result = executeQuery(sessionId, query)
  res.json(result)
})

router.post("/api/playground/sql/schema", (req: Request, res: Response) => {
  const { sessionId } = req.body
  if (!sessionId) {
    res.status(400).json({ error: "sessionId diperlukan" })
    return
  }

  const schema = getSchema(sessionId)
  res.json(schema)
})

router.post("/api/playground/sql/reset", async (req: Request, res: Response) => {
  const { sessionId } = req.body
  if (sessionId) deleteSession(sessionId)

  try {
    const newSessionId = await createSession()
    const schema = getSchema(newSessionId)
    res.json({ sessionId: newSessionId, tables: schema.tables, schema: schema.schema })
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Gagal me-reset sesi SQL" })
  }
})

export default router
