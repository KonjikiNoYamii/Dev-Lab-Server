import { Router, Request, Response } from "express"
import { executeJavaScript, executePython, executeShell } from "../engine/code.js"

const router = Router()

router.post("/api/playground/code/run", async (req: Request, res: Response) => {
  const { language, code } = req.body

  if (!language || !code) {
    res.status(400).json({ error: "language dan code diperlukan" })
    return
  }

  if (typeof code !== "string" || code.trim().length === 0) {
    res.status(400).json({ error: "Code tidak boleh kosong" })
    return
  }

  if (code.length > 50000) {
    res.status(400).json({ error: "Code terlalu panjang (maks 50.000 karakter)" })
    return
  }

  try {
    let result

    switch (language) {
      case "javascript":
      case "js":
        result = executeJavaScript(code)
        break
      case "python":
      case "py":
        result = await executePython(code)
        break
      case "shell":
      case "sh":
      case "bash":
        result = await executeShell(code)
        break
      default:
        res.status(400).json({ error: `Bahasa '${language}' tidak didukung. Pilihan: javascript, python, shell` })
        return
    }

    res.json(result)
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Gagal menjalankan code" })
  }
})

export default router
