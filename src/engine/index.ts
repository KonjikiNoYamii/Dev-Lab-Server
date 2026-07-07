import { LabState, CommandResult, LabStep, CheckResult } from "./types.js"
import { fsSimulator } from "./fs.js"
import { dockerExec } from "./docker.js"
import { composeExec } from "./compose.js"
import { networkExec } from "./network.js"
import { iptablesExec } from "./iptables.js"
import { systemExec } from "./system.js"
import { gitExec } from "./git.js"
import { dbExec, mysqlExec, initDatabase } from "./database.js"
import { pathResolve } from "./utils.js"

export function defaultState(): LabState {
  const state: LabState = {
    cwd: "/root",
    prompt: "root@devlab:~$",
    hostname: "devlab",
    files: {
      "/": { type: "dir", children: ["root", "etc", "var", "tmp", "home", "usr", "bin", "sbin", "lib", "opt", "mnt", "proc", "sys", "dev", "run"], permissions: "drwxr-xr-x" },
      "/root": { type: "dir", children: [".bashrc"], permissions: "drwx------" },
      "/root/.bashrc": { type: "file", content: "# ~/.bashrc: executed by bash(1) for non-login shells.\n# Note: This is a simulation environment.\nalias ll='ls -la'\nalias la='ls -A'\nalias l='ls -CF'\nexport PS1='\\u@\\h:\\w\\$ '\n", permissions: "-rw-r--r--" },
      "/etc": { type: "dir", children: ["hostname", "resolv.conf", "passwd", "hosts"], permissions: "drwxr-xr-x" },
      "/etc/hostname": { type: "file", content: "devlab\n", permissions: "-rw-r--r--" },
      "/etc/resolv.conf": { type: "file", content: "nameserver 8.8.8.8\nnameserver 1.1.1.1\n", permissions: "-rw-r--r--" },
      "/etc/passwd": { type: "file", content: "root:x:0:0:root:/root:/bin/bash\n", permissions: "-rw-r--r--" },
      "/etc/hosts": { type: "file", content: "127.0.0.1\tlocalhost\n127.0.1.1\tdevlab\n::1\t\tlocalhost ip6-localhost ip6-loopback\n", permissions: "-rw-r--r--" },
      "/tmp": { type: "dir", children: [], permissions: "drwxrwxrwt" },
      "/var": { type: "dir", children: ["log"], permissions: "drwxr-xr-x" },
      "/var/log": { type: "dir", children: [], permissions: "drwxr-xr-x" },
      "/home": { type: "dir", children: [], permissions: "drwxr-xr-x" },
    },
    docker: {
      images: [
        { id: "a1b2c3d4e5f6", repository: "node", tag: "18-alpine", size: "125MB", created: "2 weeks ago" },
        { id: "b2c3d4e5f6a7", repository: "nginx", tag: "alpine", size: "42MB", created: "3 weeks ago" },
        { id: "c3d4e5f6a7b8", repository: "alpine", tag: "latest", size: "7MB", created: "1 month ago" },
      ],
      containers: [],
      networks: [
        { name: "bridge", driver: "bridge", subnet: "172.17.0.0/16" },
        { name: "host", driver: "host", subnet: "" },
        { name: "none", driver: "null", subnet: "" },
      ],
      daemonRunning: true,
    },
    network: {
      interfaces: [
        { name: "eth0", ip: "192.168.1.10", mask: "24", mac: "00:1a:2b:3c:4d:5e", up: true },
        { name: "lo", ip: "127.0.0.1", mask: "8", mac: "00:00:00:00:00:00", up: true },
      ],
      defaultGateway: "192.168.1.1",
      dnsServers: ["8.8.8.8", "1.1.1.1"],
      iptables: {
        policy: { INPUT: "ACCEPT", FORWARD: "ACCEPT", OUTPUT: "ACCEPT" },
        rules: [],
      },
      hosts: {
        "localhost": "127.0.0.1",
        "google.com": "142.250.64.78",
        "github.com": "140.82.121.3",
        "example.com": "93.184.216.34",
        "nginx.org": "95.217.27.42",
        "docker.io": "52.55.55.55",
      },
    },
    environment: {
      PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
      HOME: "/root",
      USER: "root",
      SHELL: "/bin/bash",
      TERM: "xterm-256color",
      LANG: "en_US.UTF-8",
    },
    commandHistory: [],
  }

  // Source ~/.bashrc on startup
  const bashrc = state.files["/root/.bashrc"]
  if (bashrc && bashrc.content) {
    for (const line of bashrc.content.split("\n")) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith("#")) continue
      if (trimmed.startsWith("export ")) {
        const exportArg = trimmed.slice(7).trim()
        const eqIdx = exportArg.indexOf("=")
        if (eqIdx > 0) {
          const name = exportArg.slice(0, eqIdx)
          let value = exportArg.slice(eqIdx + 1)
          if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1)
          }
          state.environment[name] = value
        }
      } else if (trimmed.startsWith("alias ")) {
        const aliasArg = trimmed.slice(6).trim()
        const eqIdx = aliasArg.indexOf("=")
        if (eqIdx > 0) {
          const name = aliasArg.slice(0, eqIdx)
          let value = aliasArg.slice(eqIdx + 1)
          if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1)
          }
          state.environment[`ALIAS_${name}`] = value
        }
      }
    }
  }

  return state
}

export async function defaultStateAsync(): Promise<LabState> {
  const state = defaultState()
  state.database = { buffer: await initDatabase() }
  return state
}

type ChainOp = "&&" | "||" | ";" | null
interface ChainPart { input: string; op: ChainOp }

function splitCmdChain(input: string): ChainPart[] {
  const parts: ChainPart[] = []
  let current = ""
  let inQuote = false
  let quoteChar = ""
  let i = 0

  while (i < input.length) {
    const ch = input[i]

    if (inQuote) {
      if (ch === quoteChar) { inQuote = false }
      current += ch
      i++
      continue
    }

    if (ch === '"' || ch === "'") { inQuote = true; quoteChar = ch; current += ch; i++; continue }

    if (ch === ";" && input[i + 1] !== ";") {
      parts.push({ input: current.trim(), op: ";" })
      current = ""
      i++
      continue
    }

    if (ch === "&" && input[i + 1] === "&") {
      parts.push({ input: current.trim(), op: "&&" })
      current = ""
      i += 2
      continue
    }

    if (ch === "|" && input[i + 1] === "|") {
      parts.push({ input: current.trim(), op: "||" })
      current = ""
      i += 2
      continue
    }

    current += ch
    i++
  }

  if (current.trim()) {
    parts.push({ input: current.trim(), op: null })
  }

  return parts
}

function isSuccess(result: CommandResult): boolean {
  if (result.exitCode !== undefined) return result.exitCode === 0
  const out = result.output
  if (!out) return true
  if (/^(bash:|error:|fatal:)/i.test(out)) return false
  if (/^[a-z][a-z.-]*: /i.test(out) && /No such file|cannot |missing operand|Is a directory|Permission denied|invalid mode|command not found|failed/i.test(out)) return false
  return true
}

function expandVars(arg: string, env: Record<string, string>): string {
  return arg.replace(/\$\{?(\w+)\}?/g, (match, name) => {
    if (match.startsWith("${") && match.endsWith("}")) {
      return env[name] !== undefined ? env[name] : match
    }
    if (match.startsWith("$") && !match.includes("{") && !match.includes("}")) {
      return env[name] !== undefined ? env[name] : match
    }
    return match
  })
}

function expandBraces(arg: string): string[] {
  const braceMatch = arg.match(/^(.*?)\{([^}]+)\}(.*)$/)
  if (!braceMatch) return [arg]
  const prefix = braceMatch[1]
  const middle = braceMatch[2].split(",")
  const suffix = braceMatch[3]
  return middle.map(m => prefix + m + suffix)
}

function expandArgs(args: string[], env: Record<string, string>, _state?: LabState): string[] {
  const expanded: string[] = []
  for (const arg of args) {
    let processed = arg
    if (_state) {
      processed = processed.replace(/\$\(([^)]+)\)/g, (_, inner) => {
        const result = executeCommand(inner.trim(), _state)
        return result.output.trim()
      })
      processed = processed.replace(/`([^`]+)`/g, (_, inner) => {
        const result = executeCommand(inner.trim(), _state)
        return result.output.trim()
      })
      processed = expandVars(processed, env)
    } else {
      processed = expandVars(processed, env)
    }
    const braceExpanded = expandBraces(processed)
    expanded.push(...braceExpanded)
  }
  return expanded
}

function expandGlobArgs(args: string[], state: LabState): string[] {
  const expanded: string[] = []
  for (const arg of args) {
    if (arg.includes("*") || arg.includes("?") || arg.includes("[")) {
      const matches = globMatch(arg, state)
      if (matches.length > 0) {
        matches.sort()
        expanded.push(...matches)
      } else {
        expanded.push(arg)
      }
    } else {
      expanded.push(arg)
    }
  }
  return expanded
}

function globMatch(pattern: string, state: LabState): string[] {
  const fullPattern = pattern.startsWith("/") ? pattern : pathResolve(pattern, state.cwd)

  const regexStr = "^" + fullPattern
    .replace(/\//g, "\\/")
    .replace(/\*\*/g, "___DOUBLESTAR___")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]")
    .replace(/___DOUBLESTAR___/g, ".*")
    + "$"

  const regex = new RegExp(regexStr)
  const matches: string[] = []

  for (const path of Object.keys(state.files)) {
    if (regex.test(path)) {
      const display = pattern.startsWith("/") ? path : path.startsWith(state.cwd + "/")
        ? path.slice(state.cwd.length + 1)
        : path
      matches.push(display)
    }
  }

  return matches
}

function parseCommand(input: string): { cmd: string; args: string[]; stderrRedirect?: string } {
  input = input.trim()

  const args: string[] = []
  let current = ""
  let inQuote = false
  let quoteChar = ""
  let stderrRedirect: string | undefined

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]

    if (inQuote) {
      if (ch === quoteChar) {
        inQuote = false
      } else {
        current += ch
      }
      continue
    }

    if (ch === '"' || ch === "'") {
      inQuote = true
      quoteChar = ch
      continue
    }

    if (ch === " " && current.length > 0) {
      // Check for fd redirect: N>target or N>>target
      const fdMatch = current.match(/^(\d+)(>+)$/)
      if (fdMatch) {
        const fd = parseInt(fdMatch[1])
        const op = fdMatch[2] as ">" | ">>"
        if (fd === 2) {
          // stderr redirect - suppress error output
          args.push(op === ">>" ? "2>>" : "2>")
          current = ""
          continue
        }
      }
      args.push(current)
      current = ""
      continue
    }

    if (ch === " " && current.length === 0) {
      continue
    }

    if (ch === ">" || ch === "<") {
      let handledFd = false
      if (current.length > 0) {
        // Only treat as fd if current is JUST a number
        if (/^\d+$/.test(current)) {
          const fd = parseInt(current)
          if (fd === 2) {
            args.push("2>")
            current = ""
            handledFd = true
          } else if (fd === 1) {
            // stdout redirect - fall through to normal >
            current = ""
            handledFd = true
          } else {
            args.push(current)
            current = ""
          }
        } else {
          args.push(current)
          current = ""
        }
      }
      if (!handledFd) {
        if (input[i + 1] === ">" && ch === ">") {
          args.push(">>")
          i++
        } else {
          args.push(ch)
        }
      }
      continue
    }

    if (ch === "|") {
      if (current.length > 0) {
        args.push(current)
        current = ""
      }
      args.push("|")
      continue
    }

    current += ch
  }

  if (current.length > 0) {
    const fdMatch = current.match(/^(\d+)(>+)(.*)$/)
    if (fdMatch && parseInt(fdMatch[1]) === 2) {
      stderrRedirect = fdMatch[3] || "/dev/null"
    } else {
      args.push(current)
    }
  }

  if (args.length === 0) return { cmd: "", args: [], stderrRedirect }

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "~") args[i] = "/root"
    else if (args[i].startsWith("~/")) args[i] = "/root/" + args[i].slice(2)
  }

  // Handle trailing stderr redirect in args (e.g., "2>" as separate token)
  for (let i = args.length - 1; i >= 0; i--) {
    if (args[i] === "2>" || args[i] === "2>>") {
      const target = args[i + 1]
      if (target) {
        stderrRedirect = target
        args.splice(i, 2)
      } else {
        stderrRedirect = "/dev/null"
        args.splice(i, 1)
      }
      break
    }
  }

  return { cmd: args[0], args, stderrRedirect }
}

export function executeCommand(input: string, state: LabState): CommandResult {
  // Check for for loop: for VAR in ITEMS ; do BODY ; done
  const forLoopMatch = input.match(/^for\s+(\w+)\s+in\s+(.+?)\s*;\s*do\s+(.+?)\s*;\s*done\s*$/s)
  if (forLoopMatch) {
    const [, varName, itemsStr, body] = forLoopMatch
    const items = parseForItems(itemsStr.trim())
    let combinedOutput = ""
    let currentState = state
    let lastExitCode = 0

    for (const item of items) {
      const loopEnv = { ...currentState.environment, [varName]: item }
      const loopState = { ...currentState, environment: loopEnv }
      const bodyExpanded = body.replace(new RegExp(`\\$${varName}\\b`, "g"), item)
      const result = executeCommand(bodyExpanded, loopState)
      currentState = result.state
      combinedOutput += result.output
      lastExitCode = result.exitCode ?? 0
    }

    return { output: combinedOutput, state: currentState, exitCode: lastExitCode }
  }

  const chain = splitCmdChain(input)
  if (chain.length === 0) return { output: "", state }

  let currentState = state
  let lastOutput = ""
  let lastExitCode = 0
  let lastSuccess = true

  for (let i = 0; i < chain.length; i++) {
    const part = chain[i]
    if (!part.input) continue

    if (i > 0) {
      const prevOp = chain[i - 1].op
      if (prevOp === "&&" && !lastSuccess) break
      if (prevOp === "||" && lastSuccess) break
    }

    const result = executeSingle(part.input, currentState)

    // Record history
    if (!currentState.commandHistory) currentState.commandHistory = []
    currentState.commandHistory.push({
      command: part.input,
      timestamp: new Date().toISOString(),
      output: result.output,
    })

    currentState = result.state
    lastOutput = result.output
    lastExitCode = result.exitCode ?? (isSuccess(result) ? 0 : 1)
    lastSuccess = lastExitCode === 0
  }

  return { output: lastOutput, state: currentState, exitCode: lastExitCode }
}

function parseForItems(itemsStr: string): string[] {
  // Handle quoted items
  const items: string[] = []
  let current = ""
  let inQuote = false
  let quoteChar = ""

  for (const ch of itemsStr) {
    if (inQuote) {
      if (ch === quoteChar) { inQuote = false; continue }
      current += ch; continue
    }
    if (ch === '"' || ch === "'") { inQuote = true; quoteChar = ch; continue }
    if (ch === " ") {
      if (current) { items.push(current); current = "" }
      continue
    }
    current += ch
  }
  if (current) items.push(current)
  return items
}

function executeSingle(input: string, state: LabState): CommandResult {
  const { cmd, args, stderrRedirect } = parseCommand(input)

  if (!cmd) {
    return { output: "", state }
  }

  // Check for redirect in args
  let redirectMode: ">" | ">>" | null = null
  let redirectTarget = ""
  const redirIdx = args.indexOf(">")
  const appendIdx = args.indexOf(">>")
  let cleanArgs = args

  if (appendIdx >= 0) {
    redirectMode = ">>"
    redirectTarget = args[appendIdx + 1] || ""
    cleanArgs = args.slice(0, appendIdx)
  } else if (redirIdx >= 0) {
    redirectMode = ">"
    redirectTarget = args[redirIdx + 1] || ""
    cleanArgs = args.slice(0, redirIdx)
  }

  // Expand variables, command substitution, and braces in args
  const expandedArgs = expandArgs(cleanArgs.slice(1), state.environment, state)

  // Expand glob patterns in args
  const globExpandedArgs = expandGlobArgs(expandedArgs, state)

  // Check for pipe
  const pipeIndex = cleanArgs.indexOf("|")

  let result: CommandResult

  if (pipeIndex >= 0) {
    const pipeArgs = [cleanArgs[0], ...globExpandedArgs]
    result = executePipe(pipeArgs, state)
  } else if (cmd.startsWith("./") || cmd.startsWith("/")) {
    result = executeScript(cmd, globExpandedArgs, state)
  } else {
    result = executeSimple(cmd, globExpandedArgs, state)
  }

  // Handle stderr redirect (suppress error output if 2>/dev/null)
  if (stderrRedirect) {
    const cmdFailed = !isSuccess(result) || result.exitCode === 1
    if (cmdFailed) {
      result = { output: "", state: result.state, exitCode: result.exitCode || 1 }
    }
  }

  return handleRedirectResult(result, redirectMode, redirectTarget, state)
}

function ensureDirChain(path: string, state: LabState) {
  const parts = path.split("/").filter(Boolean)
  let current = ""
  for (const part of parts) {
    current += "/" + part
    if (!state.files[current]) {
      state.files[current] = { type: "dir", children: [], permissions: "drwxr-xr-x" }
      const parentDir = current.substring(0, current.lastIndexOf("/")) || "/"
      if (state.files[parentDir]) {
        if (!state.files[parentDir].children) state.files[parentDir].children = []
        if (!state.files[parentDir].children!.includes(part)) {
          state.files[parentDir].children!.push(part)
        }
      }
    }
  }
}

function handleRedirectResult(result: CommandResult, mode: ">" | ">>" | null, target: string, state: LabState): CommandResult {
  if (!mode || !target) return result

  const fullPath = target.startsWith("/") ? target : pathResolve(target, state.cwd)
  const output = result.output

  // Ensure parent directory exists
  const parentDir = fullPath.substring(0, fullPath.lastIndexOf("/"))
  if (parentDir && !state.files[parentDir]) {
    ensureDirChain(parentDir, state)
  }

  const existing = state.files[fullPath]
  const prevContent = (existing && existing.content) || ""
  const newContent = mode === ">>" ? prevContent + output + "\n" : output + "\n"

  state.files[fullPath] = { type: "file", content: newContent, permissions: "-rw-r--r--" }

  if (state.files[parentDir] && state.files[parentDir].children) {
    const base = fullPath.split("/").pop()!
    if (!state.files[parentDir].children!.includes(base)) {
      state.files[parentDir].children!.push(base)
    }
  }

  return { output: "", state }
}

function executeSimple(cmd: string, restArgs: string[], state: LabState): CommandResult {
  const fsCommands = ["ls", "cd", "pwd", "cat", "mkdir", "touch", "echo", "rm", "cp", "mv", "chmod", "find", "head", "tail", "grep", "wc", "sort", "which", "sha256sum", "strings", "file", "rmdir", "chown", "chgrp", "stat", "ln", "uniq"]
  const networkCommands = ["ping", "ping6", "curl", "nslookup", "dig", "traceroute", "tracert", "host", "wget", "ip", "ifconfig", "ss", "netstat", "arp"]
  const iptablesCommands = ["iptables", "ip6tables"]
  const gitCommands = ["git"]
  const systemCommands = ["ps", "top", "whoami", "id", "env", "df", "du", "free", "uname", "clear", "exit", "history", "uptime", "who", "w", "date", "cal", "sleep", "sudo", "apt", "apt-get", "systemctl", "journalctl", "nano", "vim", "vi", "shutdown", "man", "hostname", "printenv", "export", "alias", "pgrep", "dmesg", "sysctl", "awk", "cut", "source", "quit", "set", "unset", "unalias", "umask", "killall", "help", "ssh", "telnet", "watch", "more", "less", "pip", "npm", "python3", "python"]

  if (cmd === "docker") return dockerExec(restArgs, state)
  if (cmd === "docker-compose") return composeExec(restArgs, state)
  if (cmd === "docker" && restArgs[0] === "compose") return composeExec(restArgs.slice(1), state)

  if (cmd === "sqlite3") return dbExec(restArgs, state)
  if (cmd === "mysql") return mysqlExec(restArgs, state)

  if (fsCommands.includes(cmd)) return fsSimulator([cmd, ...restArgs], state) as CommandResult
  if (networkCommands.includes(cmd)) return networkExec([cmd, ...restArgs], state) as CommandResult
  if (iptablesCommands.includes(cmd)) return iptablesExec(restArgs, state) as CommandResult
  if (gitCommands.includes(cmd)) return gitExec(restArgs, state) as CommandResult
  if (systemCommands.includes(cmd)) return systemExec([cmd, ...restArgs], state) as CommandResult

  return { output: `bash: ${cmd}: command not found`, state, exitCode: 127 }
}

function executeScript(cmd: string, args: string[], state: LabState): CommandResult {
  const fullPath = cmd.startsWith("/") ? cmd : pathResolve(cmd, state.cwd)
  const entry = state.files[fullPath]

  if (!entry || entry.type !== "file") {
    return { output: `bash: ${cmd}: No such file or directory`, state, exitCode: 127 }
  }

  const content = entry.content || ""
  if (!content.startsWith("#!")) {
    return { output: `bash: ${cmd}: Permission denied`, state, exitCode: 126 }
  }

  const shebang = content.split("\n")[0].slice(2).trim()
  const parts = shebang.split(/\s+/)
  const interpreter = parts[0]
  const interpreterArgs = parts.slice(1)

  return executeSimple(interpreter, [...interpreterArgs, fullPath, ...args], state)
}

function executePipe(args: string[], state: LabState): CommandResult {
  const pipePositions: number[] = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "|") pipePositions.push(i)
  }

  if (pipePositions.length === 0) {
    return executeSimple(args[0], args.slice(1), state)
  }

  let currentState = state
  let data = ""
  let first = true

  for (let p = 0; p <= pipePositions.length; p++) {
    const start = p === 0 ? 0 : pipePositions[p - 1] + 1
    const end = p < pipePositions.length ? pipePositions[p] : args.length
    const segmentArgs = args.slice(start, end)

    if (segmentArgs.length === 0) {
      return { output: "bash: syntax error near unexpected token `|'", state: currentState, exitCode: 2 }
    }

    if (first) {
      const result = executeSimple(segmentArgs[0], segmentArgs.slice(1), currentState)
      currentState = result.state
      data = result.output
      first = false
    } else {
      data = pipeFilter(segmentArgs, data, currentState)
    }
  }

  return { output: data, state: currentState }
}

function pipeFilter(cmdArgs: string[], data: string, state?: LabState): string {
  if (cmdArgs.length === 0) return data
  const cmd = cmdArgs[0]
  const rest = cmdArgs.slice(1)

  if (cmd === "grep" || cmd === "rgrep") {
    const pattern = rest[0]
    if (!pattern) return data
    const lines = data.split("\n")
    const inverted = rest.includes("-v")
    const ignoreCase = rest.includes("-i")
    const filtered = lines.filter(l => {
      if (ignoreCase) {
        return inverted ? !l.toLowerCase().includes(pattern.toLowerCase()) : l.toLowerCase().includes(pattern.toLowerCase())
      }
      return inverted ? !l.includes(pattern) : l.includes(pattern)
    })
    return filtered.join("\n")
  }

  if (cmd === "wc") {
    const lines = data.split("\n").length
    const words = data.split(/\s+/).filter(w => w.length > 0).length
    const chars = data.length
    return `${lines} ${words} ${chars}`
  }

  if (cmd === "sort") {
    const lines = data.split("\n").filter(l => l.length > 0)
    const numeric = rest.includes("-n")
    const reverse = rest.includes("-r")
    lines.sort((a, b) => {
      if (numeric) return parseFloat(a) - parseFloat(b)
      return a.localeCompare(b)
    })
    if (reverse) lines.reverse()
    return lines.join("\n")
  }

  if (cmd === "head") {
    let n = 10
    const idx = rest.indexOf("-n")
    if (idx >= 0) n = parseInt(rest[idx + 1]) || 10
    return data.split("\n").slice(0, n).join("\n")
  }

  if (cmd === "tail") {
    let n = 10
    const idx = rest.indexOf("-n")
    if (idx >= 0) n = parseInt(rest[idx + 1]) || 10
    return data.split("\n").slice(-n).join("\n")
  }

  if (cmd === "less" || cmd === "more") {
    return data
  }

  if (cmd === "tr") {
    return data
  }

  if (cmd === "uniq") {
    const lines = data.split("\n")
    return lines.filter((v, i, a) => a.indexOf(v) === i).join("\n")
  }

  if (cmd === "tr") {
    const set1 = rest[0] || ""
    const set2 = rest[1] || ""
    const deleteMode = rest.includes("-d")
    const squeezeMode = rest.includes("-s")

    if (deleteMode) {
      const charsToDelete = set1.replace(/[-^\\]/g, "\\$&").replace(/]/g, "\\]")
      const re = new RegExp("[" + charsToDelete + "]", "g")
      return data.replace(re, "")
    }

    if (!set2) return data

    // Simple character translation
    let result = ""
    for (const ch of data) {
      const idx = set1.indexOf(ch)
      if (idx >= 0 && idx < set2.length) {
        result += set2[idx]
      } else {
        result += ch
      }
    }

    if (squeezeMode) {
      result = result.replace(/(.)\1+/g, "$1")
    }

    return result
  }

  if (cmd === "tee") {
    const file = rest[0]
    const append = rest.includes("-a")
    if (file && state) {
      const fullPath = file.startsWith("/") ? file : state.cwd + "/" + file
      const existing = state.files[fullPath]
      const prevContent = (existing && existing.content) || ""
      const newContent = append ? prevContent + data : data
      state.files[fullPath] = { type: "file", content: newContent, permissions: "-rw-r--r--" }
    }
    return data
  }

  if (cmd === "awk") {
    return awkFilter(rest, data)
  }

  if (cmd === "cut") {
    return cutFilter(rest, data)
  }

  if (cmd === "xargs") {
    const xargsCmd = rest[0]
    const xargsRest = rest.slice(1)
    if (!xargsCmd || !state) return data
    const items = data.split(/\s+/).filter(w => w.length > 0)
    const results: string[] = []
    for (const item of items) {
      const result = executeSimple(xargsCmd, [...xargsRest, item], state)
      results.push(result.output)
    }
    return results.join("\n")
  }

  if (cmd === "sed") {
    return sedFilter(rest, data)
  }

  if (cmd === "diff") {
    return diffFilter(rest, data, state)
  }

  if (cmd === "jq") {
    return jqFilter(rest, data)
  }

  return data
}

function awkFilter(args: string[], data: string): string {
  // Parse awk '{print $N}' pattern
  const awkExpr = args.find(a => a.includes("print"))
  // Handle -F: (no space) and -F : (with space)
  let fieldSep = " "
  const fIdx = args.findIndex(a => a === "-F" || a.startsWith("-F"))
  if (fIdx >= 0) {
    fieldSep = args[fIdx] === "-F" ? (args[fIdx + 1] || " ") : args[fIdx].slice(2) || " "
  }

  if (awkExpr) {
    const printMatch = awkExpr.match(/\$(\d+)/)
    if (printMatch) {
      const fieldNum = parseInt(printMatch[1]) - 1
      return data.split("\n").map(line => {
        if (!line.trim()) return line
        const fields = line.split(fieldSep)
        return fields[fieldNum] || ""
      }).join("\n")
    }
  }

  // Default: print entire line
  return data
}

function cutFilter(args: string[], data: string): string {
  const delimIdx = args.findIndex(a => a === "-d" || a.startsWith("-d"))
  const fieldIdx = args.findIndex(a => a === "-f" || a.startsWith("-f"))
  const charIdx = args.findIndex(a => a === "-c" || a.startsWith("-c"))

  if (fieldIdx >= 0) {
    let delim = "\t"
    let fieldspec = ""
    if (delimIdx >= 0) {
      delim = args[delimIdx] === "-d" ? (args[delimIdx + 1] || "\t") : args[delimIdx].slice(2) || "\t"
    }
    fieldspec = args[fieldIdx] === "-f" ? (args[fieldIdx + 1] || "1") : args[fieldIdx].slice(2) || "1"
    const fields = fieldspec.split(",").map(f => parseInt(f) - 1)
    return data.split("\n").map(line => {
      if (!line.trim()) return line
      const parts = line.split(delim)
      return fields.map(f => parts[f] || "").join(delim)
    }).join("\n")
  }

  if (charIdx >= 0) {
    const charSpec = args[charIdx] === "-c" ? (args[charIdx + 1] || "-1") : args[charIdx].slice(2) || "-1"
    const range = charSpec.split("-")
    const start = parseInt(range[0]) - 1
    const end = range[1] ? parseInt(range[1]) : start + 1
    return data.split("\n").map(line => line.slice(start, end)).join("\n")
  }

  return data
}

function sedFilter(args: string[], data: string): string {
  if (args.length === 0) return data

  // Parse expression like 's/old/new/g' or 's|old|new|'
  const expr = args.find(a => a.startsWith("s") || a.startsWith("/"))
  if (!expr) return data

  // Extract delimiter (first char after 's')
  const delim = expr[1]
  if (!delim || delim === " ") return data

  // Split on the delimiter, handling escaped delimiters
  const parts: string[] = []
  let current = ""
  let escaping = false
  for (let i = 2; i < expr.length; i++) {
    const ch = expr[i]
    if (escaping) {
      current += ch
      escaping = false
    } else if (ch === "\\") {
      current += ch
      escaping = true
    } else if (ch === delim) {
      parts.push(current)
      current = ""
    } else {
      current += ch
    }
  }
  // Remaining text (flags like g, i)
  const remaining = current

  if (parts.length < 2) return data

  const pattern = parts[0]
  const replacement = parts[1]
  const flags = remaining || ""
  const global = flags.includes("g")
  const ignoreCase = flags.includes("i")

  const lines = data.split("\n")
  const re = new RegExp(pattern, ignoreCase ? "gi" : "g")

  return lines.map(line => line.replace(re, replacement)).join("\n")
}

function diffFilter(args: string[], data: string, state?: LabState): string {
  // diff expects two files; the first can come from stdin (data) or be named
  const nonFlagArgs = args.filter(a => !a.startsWith("-"))
  if (nonFlagArgs.length < 1 || !state) return data

  const filePath = nonFlagArgs[0]
  const fullPath = filePath.startsWith("/") ? filePath : state.cwd + "/" + filePath
  const entry = state.files[fullPath]

  if (!entry || entry.type !== "file") {
    return `diff: ${filePath}: No such file or directory`
  }

  const fileContent = entry.content || ""
  const fileLines = fileContent.split("\n")
  const dataLines = data.split("\n")

  // Simple line-by-line diff
  const result: string[] = []
  const maxLines = Math.max(fileLines.length, dataLines.length)
  let diffFound = false

  for (let i = 0; i < maxLines; i++) {
    if (fileLines[i] !== dataLines[i]) {
      if (!diffFound) {
        result.push(`--- ${filePath}`)
        result.push(`+++ stdin`)
        diffFound = true
      }
      if (i < fileLines.length && i < dataLines.length) {
        result.push(`-${fileLines[i]}`)
        result.push(`+${dataLines[i]}`)
      } else if (i >= fileLines.length) {
        result.push(`+${dataLines[i]}`)
      } else {
        result.push(`-${fileLines[i]}`)
      }
    }
  }

  if (!diffFound) return ""
  return result.join("\n")
}

function jqFilter(args: string[], data: string): string {
  if (args.length === 0) return data

  const filter = args[0]
  let parsed: any
  try {
    parsed = JSON.parse(data)
  } catch {
    return data
  }

  if (filter === ".") {
    return JSON.stringify(parsed, null, 2)
  }

  if (filter === ".key" || filter === ".name" || filter === ".id") {
    const key = filter.slice(1)
    if (Array.isArray(parsed)) {
      return parsed.map(item => String(item[key] ?? "")).join("\n")
    }
    return String(parsed[key] ?? "")
  }

  if (filter.startsWith(".[]")) {
    if (Array.isArray(parsed)) {
      const rest = filter.slice(3) // e.g. ".key"
      if (rest) {
        const key = rest.slice(1)
        return parsed.map(item => String(item[key] ?? "")).join("\n")
      }
      return parsed.map(item => JSON.stringify(item)).join("\n")
    }
    return data
  }

  if (filter.startsWith('.') && filter.includes('.')) {
    const keys = filter.slice(1).split(".")
    let val: any = parsed
    for (const key of keys) {
      if (val && typeof val === "object") val = val[key]
      else return data
    }
    if (val === undefined) return data
    if (typeof val === "object") return JSON.stringify(val, null, 2)
    return String(val)
  }

  return data
}

export function getPrompt(state: LabState): string {
  const user = state.environment["USER"] || "root"
  const host = state.hostname
  const dir = state.cwd.replace("/root", "~")
  return `${user}@${host}:${dir}$`
}

export function validateStep(state: LabState, steps: LabStep[], stepIndex: number): { valid: boolean; errors: string[]; checks: CheckResult[] } {
  if (stepIndex >= steps.length) return { valid: true, errors: [], checks: [] }

  const step = steps[stepIndex]
  if (!step) return { valid: false, errors: ["Step tidak ditemukan"], checks: [] }

  const errors: string[] = []
  const checks: CheckResult[] = []
  let validation: any[] = step.validation || []
  if (typeof validation === 'string') {
    try { validation = JSON.parse(validation) } catch { validation = [] }
  }
  if (!Array.isArray(validation) || validation.length === 0) return { valid: true, errors: [], checks: [] }

  for (const v of validation) {
    switch (v.type) {
      case "file_exists": {
        if (!v.path) { checks.push({ type: "file_exists", label: v.path || "-", passed: false, error: "Path tidak valid" }); break }
        const resolved = v.path.startsWith("/") ? v.path : pathResolve(v.path, state.cwd)
        const exists = !!state.files[resolved]
        checks.push({ type: "file_exists", label: v.path, passed: exists, error: exists ? undefined : `File '${v.path}' belum dibuat` })
        if (!exists) errors.push(`File '${v.path}' belum dibuat`)
        break
      }
      case "file_contains": {
        if (!v.path || !v.contains) { checks.push({ type: "file_contains", label: v.path || "-", passed: false, error: "Path atau konten tidak valid" }); break }
        const resolved = v.path.startsWith("/") ? v.path : pathResolve(v.path, state.cwd)
        const entry = state.files[resolved]
        if (!entry || !entry.content) {
          checks.push({ type: "file_contains", label: `${v.path} → ${v.contains}`, passed: false, error: `File '${v.path}' belum dibuat` })
          errors.push(`File '${v.path}' belum dibuat`)
        } else if (!entry.content.includes(v.contains)) {
          checks.push({ type: "file_contains", label: `${v.path} → ${v.contains}`, passed: false, error: `File '${v.path}' belum berisi: '${v.contains}'` })
          errors.push(`File '${v.path}' belum berisi: '${v.contains}'`)
        } else {
          checks.push({ type: "file_contains", label: `${v.path} → ${v.contains}`, passed: true })
        }
        break
      }
      case "dir_exists": {
        if (!v.path) { checks.push({ type: "dir_exists", label: v.path || "-", passed: false, error: "Path tidak valid" }); break }
        const resolved = v.path.startsWith("/") ? v.path : pathResolve(v.path, state.cwd)
        const entry = state.files[resolved]
        const exists = !!entry && entry.type === "dir"
        checks.push({ type: "dir_exists", label: v.path, passed: exists, error: exists ? undefined : `Direktori '${v.path}' belum dibuat` })
        if (!exists) errors.push(`Direktori '${v.path}' belum dibuat`)
        break
      }
      case "command_history": {
        if (!v.command) { checks.push({ type: "command_history", label: v.command || "-", passed: false, error: "Command pattern tidak valid" }); break }
        const pattern = v.command.trim()
        const found = state.commandHistory.some(h => {
          const cmd = h.command.trim()
          const matchCmd = cmd === pattern || cmd.startsWith(pattern + " ") || cmd.startsWith(pattern + "\t") || cmd.includes(pattern)
          const noError = !h.output.startsWith("bash:") && !h.output.startsWith("fatal:") && !h.output.startsWith("error:")
          return matchCmd && noError
        })
        checks.push({ type: "command_history", label: pattern, passed: found, error: found ? undefined : `Belum menjalankan: '${pattern}' (atau output error)` })
        if (!found) errors.push(`Belum menjalankan perintah: '${pattern}' (atau output error)`)
        break
      }
      case "command_exact": {
        if (!v.command) { checks.push({ type: "command_exact", label: v.command || "-", passed: false, error: "Command pattern tidak valid" }); break }
        const exactPattern = v.command.trim()
        const exactFound = state.commandHistory.some(h => {
          const cmd = h.command.trim()
          const noError = !h.output.startsWith("bash:") && !h.output.startsWith("fatal:") && !h.output.startsWith("error:")
          return cmd === exactPattern && noError
        })
        checks.push({ type: "command_exact", label: exactPattern, passed: exactFound, error: exactFound ? undefined : `Belum menjalankan perintah persis: '${exactPattern}'` })
        if (!exactFound) errors.push(`Belum menjalankan perintah persis: '${exactPattern}'`)
        break
      }
      case "docker_image": {
        if (!v.contains) { checks.push({ type: "docker_image", label: v.contains || "-", passed: false, error: "Image pattern tidak valid" }); break }
        const found = state.docker.images.some(i => `${i.repository}:${i.tag}`.includes(v.contains!))
        checks.push({ type: "docker_image", label: v.contains, passed: found, error: found ? undefined : `Image '${v.contains}' belum tersedia` })
        if (!found) errors.push(`Image '${v.contains}' belum tersedia`)
        break
      }
      case "docker_container": {
        if (!v.command) { checks.push({ type: "docker_container", label: v.command || "-", passed: false, error: "Container pattern tidak valid" }); break }
        const found = state.docker.containers.some(c => c.name.includes(v.command!))
        checks.push({ type: "docker_container", label: v.command, passed: found, error: found ? undefined : `Container dengan nama '${v.command}' belum ada` })
        if (!found) errors.push(`Container dengan nama '${v.command}' belum ada`)
        break
      }
      case "docker_container_running": {
        if (!v.command) { checks.push({ type: "docker_container_running", label: v.command || "-", passed: false, error: "Container pattern tidak valid" }); break }
        const found = state.docker.containers.some(c => c.name.includes(v.command!) && c.status === "running")
        checks.push({ type: "docker_container_running", label: v.command, passed: found, error: found ? undefined : `Container '${v.command}' belum berjalan` })
        if (!found) errors.push(`Container '${v.command}' belum berjalan`)
        break
      }
      case "iptables_rule": {
        if (!v.contains) { checks.push({ type: "iptables_rule", label: v.contains || "-", passed: false, error: "Rule pattern tidak valid" }); break }
        const found = state.network.iptables.rules.some(r => {
          const ruleStr = `${r.chain} ${r.target} ${r.protocol} ${r.source} ${r.destination} ${r.extra}`
          return ruleStr.includes(v.contains!)
        })
        checks.push({ type: "iptables_rule", label: v.contains, passed: found, error: found ? undefined : `Aturan '${v.contains}' belum ada` })
        if (!found) errors.push(`Aturan iptables mengandung '${v.contains}' belum ada`)
        break
      }
      case "output_contains": {
        if (!v.contains) { checks.push({ type: "output_contains", label: v.contains || "-", passed: false, error: "Teks tidak valid" }); break }
        const found = state.commandHistory.some(h => h.output.includes(v.contains!))
        checks.push({ type: "output_contains", label: v.contains, passed: found, error: found ? undefined : `Output belum mengandung: '${v.contains}'` })
        if (!found) errors.push(`Output belum mengandung: '${v.contains}'`)
        break
      }
      case "custom": {
        const pass = !v.condition || v.condition(state)
        checks.push({ type: "custom", label: v.message || "Kondisi khusus", passed: pass, error: pass ? undefined : "Kondisi khusus belum terpenuhi" })
        if (!pass) errors.push("Kondisi khusus belum terpenuhi")
        break
      }
      case "state_condition": {
        const pass = !v.condition || v.condition(state)
        checks.push({ type: "state_condition", label: v.message || "Kondisi state", passed: pass, error: pass ? undefined : "Kondisi state belum terpenuhi" })
        if (!pass) errors.push("Kondisi state belum terpenuhi")
        break
      }
    }
  }

  return { valid: errors.length === 0, errors, checks }
}
