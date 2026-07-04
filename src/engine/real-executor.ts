import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'

const ALLOWED = [
  'git', 'ls', 'cd', 'pwd', 'cat', 'mkdir', 'touch', 'echo',
  'rm', 'cp', 'mv', 'chmod', 'find', 'head', 'tail', 'grep',
  'wc', 'sort', 'which', 'whoami', 'id', 'env', 'df', 'du',
  'free', 'uname', 'ps', 'top', 'uptime', 'ping', 'curl',
  'dig', 'nslookup', 'ip', 'ss', 'ifconfig', 'history',
  'clear', 'sudo', 'systemctl', 'journalctl', 'nano', 'vim',
  'bash', 'sh', 'python3', 'python', 'node', 'npm', 'npx',
  'make', 'gcc', 'g++', 'pip3', 'go',
  'awk', 'export', 'alias', 'printenv', 'hostname', 'pgrep',
  'dmesg', 'file', 'sha256sum', 'strings', 'apt',
  'openssl', 'nmap', 'whois', 'traceroute', 'iptables', 'iptables-save',
  'sysctl', 'bridge', 'mtr', 'ip6tables', 'netstat', 'arp', 'source',
]

const DANGEROUS = /(rm\s+(-rf?\s+)?\/|\bshutdown\b|\breboot\b|\bhalt\b|\bpoweroff\b|\bmkfs\b|\bdd\b|\bfdisk\b|\bformat\b|:\(\))/i

export const WORKSPACE_BASE = '/tmp/lab-sim-sessions'

const CWD_FILE = '.lab-cwd'

export function workspacePath(sessionId: string): string {
  return path.join(WORKSPACE_BASE, sessionId)
}

export function createWorkspace(sessionId: string, seedFiles?: Record<string, string>): string {
  const ws = workspacePath(sessionId)
  fs.mkdirSync(ws, { recursive: true })
  if (seedFiles) {
    for (const [filePath, content] of Object.entries(seedFiles)) {
      const full = path.join(ws, filePath)
      fs.mkdirSync(path.dirname(full), { recursive: true })
      fs.writeFileSync(full, content, 'utf-8')
    }
  }
  return ws
}

export function destroyWorkspace(sessionId: string) {
  const ws = workspacePath(sessionId)
  if (fs.existsSync(ws)) fs.rmSync(ws, { recursive: true, force: true })
}

function workspaceCwd(ws: string): string {
  const f = path.join(ws, CWD_FILE)
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf-8').trim()
  fs.writeFileSync(f, ws, 'utf-8')
  return ws
}

function extractAllTokens(cmd: string): string[] {
  const tokens: string[] = []
  let inQuote = false
  let quoteChar = ""

  // We need to iterate character by character to find segment boundaries
  // Segment = a command chain part separated by &&, ||, ;, |
  // In each segment, take only the first word
  let segmentStart = 0
  let i = 0

  function processSegment(start: number, end: number) {
    const seg = cmd.slice(start, end).trim()
    if (!seg) return
    // Take first word (skip leading whitespace/quotes)
    let first = ""
    let inSegQuote = false
    let segQuoteChar = ""
    for (let j = 0; j < seg.length; j++) {
      const ch = seg[j]
      if (inSegQuote) {
        if (ch === segQuoteChar) inSegQuote = false
        continue
      }
      if (ch === '"' || ch === "'") { inSegQuote = true; segQuoteChar = ch; continue }
      if (ch === " ") break
      first += ch
    }
    if (first && !first.startsWith('"') && !first.startsWith("'")) {
      tokens.push(first)
    }
  }

  while (i < cmd.length) {
    const ch = cmd[i]

    if (inQuote) {
      if (ch === quoteChar) inQuote = false
      i++
      continue
    }

    if (ch === '"' || ch === "'") { inQuote = true; quoteChar = ch; i++; continue }

    // Check for chain operators: &&, ||, ;, |
    if (ch === ";" || ch === "|" || (ch === "&" && cmd[i + 1] === "&") || (ch === "|" && cmd[i + 1] === "|")) {
      processSegment(segmentStart, i)
      segmentStart = i + (ch === "&" || (ch === "|" && cmd[i + 1] === "|") ? 2 : 1)
      if (ch === "&" || (ch === "|" && cmd[i + 1] === "|")) i++
      i++
      continue
    }

    i++
  }

  processSegment(segmentStart, i)
  return [...new Set(tokens)]
}

export function allowedCommand(cmd: string): boolean {
  if (DANGEROUS.test(cmd)) return false
  if (/[;`]/.test(cmd) || /\$\(/.test(cmd) || /\(\)\s*\{/.test(cmd)) return false

  const tokens = extractAllTokens(cmd)
  for (const token of tokens) {
    if (!ALLOWED.includes(token)) return false
  }
  return true
}

function handleLeadingCd(cmd: string, ws: string): string {
  // Handle: cd <dir> && <rest>  or  cd <dir> ; <rest>
  const cdMatch = cmd.match(/^cd\s+(\S+)\s*(&&|\|\||;)\s*/)
  if (cdMatch) {
    const dir = cdMatch[1]
    const rest = cmd.slice(cdMatch[0].length)
    const resolvedDir = dir.startsWith('/') ? path.join(ws, dir) : path.resolve(workspaceCwd(ws), dir)
    if (resolvedDir.startsWith(ws) && fs.existsSync(resolvedDir) && fs.statSync(resolvedDir).isDirectory()) {
      fs.writeFileSync(path.join(ws, CWD_FILE), resolvedDir, 'utf-8')
    }
    return rest
  }
  return cmd
}

export function execReal(cmd: string, ws: string): string {
  const trimmed = cmd.trim()

  if (trimmed === 'clear') return ''

  if (trimmed.startsWith('cd ')) {
    const afterCd = handleLeadingCd(trimmed, ws)
    if (afterCd !== trimmed) {
      // We extracted and handled the cd; execute the rest
      if (!afterCd.trim()) return ''
      return execReal(afterCd.trim(), ws)
    }

    const dir = trimmed.slice(3).trim()
    const resolvedDir = dir.startsWith('/') ? path.join(ws, dir) : path.resolve(workspaceCwd(ws), dir)
    const target = resolvedDir
    if (!target.startsWith(ws)) {
      const wsEquivalent = path.join(ws, dir)
      if (fs.existsSync(wsEquivalent) && fs.statSync(wsEquivalent).isDirectory()) {
        fs.writeFileSync(path.join(ws, CWD_FILE), wsEquivalent, 'utf-8')
        return ''
      }
      return 'cd: outside workspace'
    }
    if (!fs.existsSync(target)) return `cd: ${dir}: No such file or directory`
    if (!fs.statSync(target).isDirectory()) return `cd: ${dir}: Not a directory`
    fs.writeFileSync(path.join(ws, CWD_FILE), target, 'utf-8')
    return ''
  }

  // Handle cd in chained commands
  const processedCmd = handleLeadingCd(trimmed, ws)

  try {
    const cwd = workspaceCwd(ws)
    const rewrittenCmd = processedCmd.replace(/(?<=[\s"'`])(\/(?:etc|tmp|home|root|var|usr)[^\s"'`]*)/g, (match) => {
      const wsPath = path.join(ws, match)
      return fs.existsSync(wsPath) ? wsPath : match
    })
    const output = execSync(rewrittenCmd, { cwd, timeout: 30000, encoding: 'utf-8', maxBuffer: 1024 * 1024 })
    return output || ''
  } catch (err: any) {
    if (err.stdout) return err.stdout.toString()
    if (err.stderr) return err.stderr.toString()
    if (err.code === 'ETIMEDOUT') return `Error: perintah terlalu lama (>30 detik). Coba dengan scope lebih kecil (misal: find /usr -perm -4000).`
    return `Error: ${err.message || err}`
  }
}

export function realPrompt(ws: string): string {
  const cwd = workspaceCwd(ws)
  const rel = cwd === ws ? '~' : cwd.replace(ws, '').replace(/^\//, '')
  return `root@devlab:${rel}# `
}
