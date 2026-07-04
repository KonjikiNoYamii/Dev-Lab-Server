export function pathResolve(p: string, cwd: string): string {
  if (p.startsWith("/")) return normalizePath(p)
  return normalizePath(cwd + "/" + p)
}

export function normalizePath(p: string): string {
  const parts = p.replace(/\/+/g, "/").split("/").filter(Boolean)
  const result: string[] = []
  for (const part of parts) {
    if (part === ".") continue
    if (part === "..") { result.pop(); continue }
    result.push(part)
  }
  return "/" + result.join("/")
}

export function pathDirname(p: string): string {
  const normalized = normalizePath(p)
  const idx = normalized.lastIndexOf("/")
  if (idx === 0) return "/"
  return normalized.slice(0, idx) || "/"
}

export function pathBasename(p: string): string {
  const normalized = normalizePath(p)
  const idx = normalized.lastIndexOf("/")
  return normalized.slice(idx + 1)
}

export function parseArgs(input: string): string[] {
  const args: string[] = []
  let current = ""
  let inQuote = false
  let quoteChar = ""

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (inQuote) {
      if (ch === quoteChar) { inQuote = false; continue }
      current += ch
      continue
    }
    if (ch === '"' || ch === "'") { inQuote = true; quoteChar = ch; continue }
    if (ch === " ") {
      if (current.length > 0) { args.push(current); current = "" }
      continue
    }
    current += ch
  }
  if (current.length > 0) args.push(current)
  return args
}
