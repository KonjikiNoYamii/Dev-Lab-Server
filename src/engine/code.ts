import vm from "vm"
import { execFile, spawn } from "child_process"
import path from "path"
import os from "os"
import fs from "fs"

const BASE_TIMEOUT = 10000
const MAX_OUTPUT_LENGTH = 50000

export interface CodeResult {
  output: string
  error: string | null
  exitCode: number | null
  duration: number
}

function truncateOutput(s: string): string {
  if (s.length > MAX_OUTPUT_LENGTH) {
    return s.slice(0, MAX_OUTPUT_LENGTH) + "\n... (output truncated)"
  }
  return s
}

function createSandbox(): Record<string, any> {
  return {
    console: {
      log: (...args: any[]) => sandboxOutput.push(args.map(String).join(" ")),
      warn: (...args: any[]) => sandboxOutput.push("[warn] " + args.map(String).join(" ")),
      error: (...args: any[]) => sandboxOutput.push("[error] " + args.map(String).join(" ")),
      info: (...args: any[]) => sandboxOutput.push("[info] " + args.map(String).join(" ")),
    },
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    Math, JSON, parseInt, parseFloat, isNaN, isFinite,
    Array, Object, String, Number, Boolean, Date, RegExp, Map, Set,
    Promise, Error, TypeError, RangeError, SyntaxError, ReferenceError,
    encodeURI, decodeURI, encodeURIComponent, decodeURIComponent,
    globalThis: undefined as any,
    global: undefined as any,
    process: undefined as any,
    Buffer: undefined as any,
    require: undefined as any,
    __dirname: undefined as any,
    __filename: undefined as any,
    module: undefined as any,
    exports: undefined as any,
    import: undefined as any,
    fetch: undefined as any,
  }
}

let sandboxOutput: string[] = []

export function executeJavaScript(code: string): CodeResult {
  sandboxOutput = []
  const start = performance.now()

  try {
    const sandbox = createSandbox()
    const context = vm.createContext(sandbox)
    const script = new vm.Script(code)

    script.runInContext(context, {
      timeout: BASE_TIMEOUT,
      breakOnSigint: true,
    })

    const duration = Math.round((performance.now() - start) * 10) / 10
    return {
      output: truncateOutput(sandboxOutput.join("\n")),
      error: null,
      exitCode: 0,
      duration,
    }
  } catch (e: any) {
    const duration = Math.round((performance.now() - start) * 10) / 10
    return {
      output: truncateOutput(sandboxOutput.join("\n")),
      error: e.message || "Unknown error",
      exitCode: 1,
      duration,
    }
  }
}

export function executePython(code: string): Promise<CodeResult> {
  return new Promise(resolve => {
    const start = performance.now()
    const child = spawn("python3", ["-c", code], {
      timeout: BASE_TIMEOUT,
      env: { ...process.env, PYTHONUNBUFFERED: "1" },
      stdio: ["pipe", "pipe", "pipe"],
    })

    let stdout = ""
    let stderr = ""

    child.stdout.on("data", (data: Buffer) => { stdout += data.toString() })
    child.stderr.on("data", (data: Buffer) => { stderr += data.toString() })

    let killed = false
    const timer = setTimeout(() => {
      killed = true
      child.kill("SIGKILL")
    }, BASE_TIMEOUT)

    child.on("close", (exitCode) => {
      clearTimeout(timer)
      const duration = Math.round((performance.now() - start) * 10) / 10
      if (killed) {
        resolve({ output: truncateOutput(stdout), error: "Timeout: eksekusi terlalu lama (>10 detik)", exitCode: null, duration })
        return
      }
      resolve({
        output: truncateOutput(stdout),
        error: stderr ? truncateOutput(stderr) : null,
        exitCode,
        duration,
      })
    })

    child.on("error", (err) => {
      clearTimeout(timer)
      const duration = Math.round((performance.now() - start) * 10) / 10
      resolve({ output: "", error: `Gagal menjalankan Python: ${err.message}`, exitCode: null, duration })
    })
  })
}

const SHELL_BLOCKED = [
  /rm\s+-rf\s+\//, /mkfs\./, /dd\s+if=/, /:\(\)\s*\{/, /chmod\s+777\s+\//,
  /wget\s+/, /curl\s+-/, /nc\s+/, /bash\s+-c\s/, /exec\s+\//,
  /\/dev\/(sda|sdb|sdc|nvme|mmc)/, /poweroff/, /reboot/, /halt/,
  /shutdown/, /init\s+0/, /init\s+6/,
]

function isShellBlocked(code: string): string | null {
  for (const pattern of SHELL_BLOCKED) {
    if (pattern.test(code)) return "Perintah ini tidak diizinkan untuk keamanan."
  }
  return null
}

export function executeShell(code: string): Promise<CodeResult> {
  return new Promise(resolve => {
    const blocked = isShellBlocked(code)
    if (blocked) {
      resolve({ output: "", error: blocked, exitCode: 1, duration: 0 })
      return
    }

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "code-playground-"))
    const scriptPath = path.join(tmpDir, "script.sh")

    try {
      fs.writeFileSync(scriptPath, "#!/bin/bash\n" + code, "utf-8")
      fs.chmodSync(scriptPath, 0o755)

      const start = performance.now()
      execFile("/bin/bash", [scriptPath], {
        timeout: BASE_TIMEOUT,
        cwd: tmpDir,
        env: { ...process.env, HOME: tmpDir, USER: "playground" },
        maxBuffer: MAX_OUTPUT_LENGTH,
      }, (err, stdout, stderr) => {
        const duration = Math.round((performance.now() - start) * 10) / 10

        try { fs.rmSync(tmpDir, { recursive: true, force: true }) } catch {}

        resolve({
          output: truncateOutput(stdout),
          error: stderr ? truncateOutput(stderr) : err ? err.message : null,
          exitCode: err ? (err as any).code || 1 : 0,
          duration,
        })
      })
    } catch (e: any) {
      try { fs.rmSync(tmpDir, { recursive: true, force: true }) } catch {}
      resolve({ output: "", error: e.message, exitCode: 1, duration: 0 })
    }
  })
}
