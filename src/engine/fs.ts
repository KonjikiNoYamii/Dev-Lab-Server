import { LabState, CommandResult, Simulator } from "./types.js"
import { pathResolve, pathDirname, pathBasename } from "./utils.js"
import crypto from "crypto"

export const fsSimulator: Simulator = (args, state) => {
  if (args.length === 0) return { output: "error: missing operand", state }

  const cmd = args[0]
  const rest = args.slice(1)

  switch (cmd) {
    case "ls": return ls(rest, state)
    case "cd": return cd(rest, state)
    case "pwd": return pwd(state)
    case "cat": return cat(rest, state)
    case "mkdir": return mkdir(rest, state)
    case "touch": return touch(rest, state)
    case "echo": return echo(rest, state)
    case "rm": return rm(rest, state)
    case "cp": return cp(rest, state)
    case "mv": return mv(rest, state)
    case "chmod": return chmod(rest, state)
    case "find": return find(rest, state)
    case "head": return head(rest, state)
    case "tail": return tail(rest, state)
    case "grep": return grep(rest, state)
    case "wc": return wc(rest, state)
    case "sort": return sort(rest, state)
    case "which": return which(rest, state)
    case "sha256sum": return sha256sum(rest, state)
    case "strings": return stringsCmd(rest, state)
    case "file": return fileCmd(rest, state)
    case "rmdir": return rmdir(rest, state)
    case "chown": return chownCmd(rest, state)
    case "chgrp": return chgrpCmd(rest, state)
    case "stat": return statCmd(rest, state)
    case "ln": return link(rest, state)
    case "uniq": return uniqFile(rest, state)
    default: return { output: `error: fs: unknown command '${cmd}'`, state }
  }
}

function resolvePath(p: string, state: LabState): string {
  return pathResolve(p, state.cwd)
}

function ensureParent(path: string, state: LabState): boolean {
  const parent = pathDirname(path)
  if (parent === path) return true
  const entry = state.files[parent]
  if (!entry || entry.type !== "dir") return false
  return true
}

function getFile(path: string, state: LabState): LabState["files"][string] | undefined {
  return state.files[path]
}

function setFile(path: string, entry: LabState["files"][string], s: LabState): void {
  s.files[path] = entry
  const parent = pathDirname(path)
  const parentEntry = s.files[parent]
  if (parentEntry && parentEntry.children) {
    const base = pathBasename(path)
    if (!parentEntry.children.includes(base)) {
      parentEntry.children.push(base)
    }
  }
}

function unsetFile(path: string, s: LabState): void {
  delete s.files[path]
  const parent = pathDirname(path)
  const parentEntry = s.files[parent]
  if (parentEntry && parentEntry.children) {
    const base = pathBasename(path)
    parentEntry.children = parentEntry.children.filter(c => c !== base)
  }
}

function ls(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const paths = args.filter(a => !a.startsWith("-"))
  const long = flags.includes("-l") || flags.includes("-la") || flags.includes("-al")
  const all = flags.includes("-a") || flags.includes("-la") || flags.includes("-al")

  // Multiple path arguments: list each one
  if (paths.length > 1) {
    const outputs: string[] = []
    for (const p of paths) {
      const r = ls([...(long ? ["-l"] : []), ...(all ? ["-a"] : []), p], state)
      outputs.push(r.output)
    }
    return { output: outputs.join("\n"), state }
  }

  const target = paths.length > 0 ? resolvePath(paths[0], state) : state.cwd
  const entry = getFile(target, state)

  if (!entry) return { output: `ls: cannot access '${pathBasename(target)}': No such file or directory`, state }
  if (entry.type === "file") {
    if (long) {
      return { output: `${entry.permissions || "-rw-r--r--"} 1 root root ${(entry.content || "").length} ${target}`, state }
    }
    return { output: pathBasename(target), state }
  }

  let children = entry.children || []
  // Fallback: scan all files if children is empty
  if (children.length === 0) {
    const prefix = target === "/" ? "/" : target + "/"
    children = Object.keys(state.files)
      .filter(k => k.startsWith(prefix) && k !== target)
      .map(k => k.slice(prefix.length))
      .filter(k => !k.includes("/"))
  }

  let output = ""
  if (long) {
    output = `total ${children.length}\n`
    for (const child of children) {
      const childPath = target + (target.endsWith("/") ? "" : "/") + child
      const childEntry = getFile(childPath, state)
      if (childEntry) {
        const perms = childEntry.permissions || (childEntry.type === "dir" ? "drwxr-xr-x" : "-rw-r--r--")
        const size = childEntry.content ? childEntry.content.length : 0
        output += `${perms} 1 root root ${size} ${child}\n`
      }
    }
    output = output.trimEnd()
  } else {
    const names = children.filter(c => all || !c.startsWith("."))
    output = names.join("  ")
  }
  return { output, state }
}

function cd(args: string[], state: LabState): CommandResult {
  const target = args.length > 0 ? resolvePath(args[0], state) : "/root"
  if (target === "-") {
    state.cwd = state.environment["OLDPWD"] || "/root"
    return { output: "", state }
  }
  const entry = getFile(target, state)
  if (!entry) return { output: `cd: ${pathBasename(target)}: No such file or directory`, state }
  if (entry.type !== "dir") return { output: `cd: ${pathBasename(target)}: Not a directory`, state }
  state.environment["OLDPWD"] = state.cwd
  state.cwd = target
  return { output: "", state }
}

function pwd(state: LabState): CommandResult {
  return { output: state.cwd, state }
}

function cat(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "", state }
  const path = resolvePath(args[0], state)
  const entry = getFile(path, state)
  if (!entry) return { output: `cat: ${pathBasename(path)}: No such file or directory`, state }
  if (entry.type === "dir") return { output: `cat: ${pathBasename(path)}: Is a directory`, state }
  return { output: entry.content || "", state }
}

function mkdir(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const paths = args.filter(a => !a.startsWith("-"))
  const parent = flags.includes("-p")

  function createDirChain(path: string) {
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

  const results: string[] = []
  for (const p of paths) {
    const fullPath = resolvePath(p, state)
    if (getFile(fullPath, state)) {
      results.push(`mkdir: cannot create directory '${pathBasename(fullPath)}': File exists`)
      continue
    }
    if (parent) {
      createDirChain(fullPath)
    } else {
      if (!ensureParent(fullPath, state)) {
        results.push(`mkdir: cannot create directory '${pathBasename(fullPath)}': No such file or directory`)
        continue
      }
      setFile(fullPath, { type: "dir", children: [], permissions: "drwxr-xr-x" }, state)
    }
  }
  return { output: results.join("\n"), state }
}

function touch(args: string[], state: LabState): CommandResult {
  for (const p of args) {
    if (p.startsWith("-")) continue
    const fullPath = resolvePath(p, state)
    const existing = getFile(fullPath, state)
    if (existing && existing.type === "dir") continue
    setFile(fullPath, { type: "file", content: "", permissions: "-rw-r--r--" }, state)
  }
  return { output: "", state }
}

function echo(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "", state }

  let redirectIndex = -1
  let redirectMode: ">" | ">>" | null = null
  let redirectTarget = ""

  for (let i = 0; i < args.length; i++) {
    if (args[i] === ">" || args[i] === ">>") {
      redirectIndex = i
      redirectMode = args[i] as ">" | ">>"
      redirectTarget = args[i + 1] || ""
      break
    }
  }

  let text: string
  if (redirectIndex >= 0) {
    text = args.slice(0, redirectIndex).join(" ")
  } else {
    text = args.join(" ")
  }

  if (text.startsWith('"') && text.endsWith('"')) {
    text = text.slice(1, -1)
  } else if (text.startsWith("'") && text.endsWith("'")) {
    text = text.slice(1, -1)
  }

  if (redirectMode && redirectTarget) {
    const fullPath = resolvePath(redirectTarget, state)
    const existing = getFile(fullPath, state)
    if (existing && existing.type === "dir") {
      return { output: `echo: ${pathBasename(redirectTarget)}: Is a directory`, state }
    }
    if (!ensureParent(fullPath, state)) {
      return { output: `echo: ${pathBasename(redirectTarget)}: No such file or directory`, state }
    }
    const prevContent = (existing && existing.content) || ""
    const newContent = redirectMode === ">>" ? prevContent + text + "\n" : text + "\n"
    setFile(fullPath, { type: "file", content: newContent, permissions: "-rw-r--r--" }, state)
    return { output: "", state }
  }

  return { output: text, state }
}

function rm(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const paths = args.filter(a => !a.startsWith("-"))
  const recursive = flags.includes("-r") || flags.includes("-rf") || flags.includes("-fr")
  const force = flags.includes("-f") || flags.includes("-rf") || flags.includes("-fr")

  const results: string[] = []
  for (const p of paths) {
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry) {
      if (!force) results.push(`rm: cannot remove '${pathBasename(fullPath)}': No such file or directory`)
      continue
    }
    if (entry.type === "dir" && !recursive) {
      results.push(`rm: cannot remove '${pathBasename(fullPath)}': Is a directory`)
      continue
    }
    if (entry.type === "dir") {
      const children = entry.children || []
      for (const child of children) {
        const childPath = fullPath + "/" + child
        rm(["-rf", childPath], state)
      }
    }
    unsetFile(fullPath, state)
  }
  return { output: results.join("\n"), state }
}

function cp(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const paths = args.filter(a => !a.startsWith("-"))
  const recursive = flags.includes("-r") || flags.includes("-rf")

  if (paths.length < 2) return { output: "cp: missing file operand", state }

  const src = resolvePath(paths[0], state)
  const dst = resolvePath(paths[paths.length - 1], state)
  const srcEntry = getFile(src, state)

  if (!srcEntry) return { output: `cp: cannot stat '${pathBasename(src)}': No such file or directory`, state }
  if (srcEntry.type === "dir" && !recursive) {
    return { output: `cp: -r not specified; omitting directory '${pathBasename(src)}'`, state }
  }

  const dstDir = pathDirname(dst)
  if (!ensureParent(dstDir, state)) {
    return { output: `cp: cannot create regular file '${pathBasename(dst)}': No such file or directory`, state }
  }

  if (srcEntry.type === "file") {
    setFile(dst, { ...srcEntry }, state)
  } else {
    copyDir(src, dst, state)
  }
  return { output: "", state }
}

function copyDir(src: string, dst: string, state: LabState): void {
  const srcEntry = getFile(src, state)
  if (!srcEntry) return
  setFile(dst, { type: "dir", children: [], permissions: srcEntry.permissions }, state)
  for (const child of (srcEntry.children || [])) {
    const childSrc = src + "/" + child
    const childDst = dst + "/" + child
    const childEntry = getFile(childSrc, state)
    if (childEntry) {
      if (childEntry.type === "dir") copyDir(childSrc, childDst, state)
      else setFile(childDst, { ...childEntry }, state)
    }
  }
}

function mv(args: string[], state: LabState): CommandResult {
  const paths = args.filter(a => !a.startsWith("-"))
  if (paths.length < 2) return { output: "mv: missing file operand", state }

  const src = resolvePath(paths[0], state)
  const dst = resolvePath(paths[paths.length - 1], state)
  const srcEntry = getFile(src, state)

  if (!srcEntry) return { output: `mv: cannot stat '${pathBasename(src)}': No such file or directory`, state }

  const dstDir = pathDirname(dst)
  if (!ensureParent(dstDir, state)) {
    return { output: `mv: cannot move '${pathBasename(src)}' to '${pathBasename(dst)}': No such file or directory`, state }
  }

  setFile(dst, { ...srcEntry }, state)
  unsetFile(src, state)
  return { output: "", state }
}

function chmod(args: string[], state: LabState): CommandResult {
  if (args.length < 2) return { output: "chmod: missing operand", state }
  const mode = args[0]
  const path = resolvePath(args[1], state)
  const entry = getFile(path, state)
  if (!entry) return { output: `chmod: cannot access '${pathBasename(path)}': No such file or directory`, state }

  const isDir = entry.type === "dir"
  const prefix = isDir ? "d" : "-"
  const currentPerms = entry.permissions || (isDir ? "rwxr-xr-x" : "rw-r--r--")
  const currentMode = currentPerms.slice(1)

  if (/^[0-7]{3}$/.test(mode)) {
    // Numeric mode e.g. chmod 755
    const permMap: Record<string, string> = {
      "0": "---", "1": "--x", "2": "-w-", "3": "-wx",
      "4": "r--", "5": "r-x", "6": "rw-", "7": "rwx"
    }
    const newMode = mode.split("").map(c => permMap[c] || "---").join("")
    entry.permissions = prefix + newMode
  } else if (/^[ugoa][+-=][rwx]+$/.test(mode)) {
    // Symbolic mode e.g. chmod u+x, chmod a+x, chmod go-w
    const who = mode[0]
    const op = mode[1]
    const what = mode.slice(2)
    let idx: number[]
    if (who === "u") idx = [0, 1, 2]
    else if (who === "g") idx = [3, 4, 5]
    else if (who === "o") idx = [6, 7, 8]
    else idx = [0, 1, 2, 3, 4, 5, 6, 7, 8] // 'a' = all

    let current = currentMode.split("")
    for (const c of what) {
      const positions: number[] = []
      if (c === "r") positions.push(0, 3, 6)
      else if (c === "w") positions.push(1, 4, 7)
      else if (c === "x") positions.push(2, 5, 8)
      positions.forEach(p => {
        if (idx.includes(p)) {
          current[p] = op === "+" ? c : (op === "-" ? "-" : c)
        }
      })
    }
    entry.permissions = prefix + current.join("")
  } else if (/^[+-][rwx]+$/.test(mode)) {
    // Short form e.g. +x, -w, +r (applies to all)
    const op = mode[0] as "+" | "-"
    const what = mode.slice(1)
    let current = currentMode.split("")
    for (const c of what) {
      const positions: number[] = []
      if (c === "r") positions.push(0, 3, 6)
      else if (c === "w") positions.push(1, 4, 7)
      else if (c === "x") positions.push(2, 5, 8)
      positions.forEach(p => { current[p] = op === "+" ? c : "-" })
    }
    entry.permissions = prefix + current.join("")
  } else {
    return { output: `chmod: invalid mode: '${mode}'`, state }
  }

  return { output: "", state }
}

function find(args: string[], state: LabState): CommandResult {
  const target = !args[0] || args[0].startsWith("-") ? state.cwd : resolvePath(args[0], state)

  let nameFilter: string | null = null
  let typeFilter: string | null = null
  let permFilter: { mode: number; op: "exact" | "all" | "any" } | null = null

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "-name" && args[i + 1]) { nameFilter = args[i + 1]; i++ }
    else if (args[i] === "-type" && args[i + 1]) { typeFilter = args[i + 1]; i++ }
    else if (args[i] === "-perm" && args[i + 1]) {
      const permArg = args[i + 1]; i++
      if (permArg.startsWith("-")) {
        permFilter = { mode: parseInt(permArg.slice(1), 8), op: "all" }
      } else if (permArg.startsWith("/")) {
        permFilter = { mode: parseInt(permArg.slice(1), 8), op: "any" }
      } else {
        permFilter = { mode: parseInt(permArg, 8), op: "exact" }
      }
    }
  }

  const results: string[] = []
  walkDir(target, state, nameFilter, typeFilter, permFilter, results)
  return { output: results.join("\n"), state }
}

function permStringToOctal(permStr: string): number {
  let mode = 0
  if (permStr[1] === 'r') mode += 0o400
  if (permStr[2] === 'w') mode += 0o200
  if (permStr[3] === 'x' || permStr[3] === 's' || permStr[3] === 'S') mode += 0o100
  if (permStr[4] === 'r') mode += 0o040
  if (permStr[5] === 'w') mode += 0o020
  if (permStr[6] === 'x' || permStr[6] === 's' || permStr[6] === 'S') mode += 0o010
  if (permStr[7] === 'r') mode += 0o004
  if (permStr[8] === 'w') mode += 0o002
  if (permStr[9] === 'x' || permStr[9] === 't' || permStr[9] === 'T') mode += 0o001
  if (permStr[3] === 's' || permStr[3] === 'S') mode += 0o4000
  if (permStr[6] === 's' || permStr[6] === 'S') mode += 0o2000
  if (permStr[9] === 't' || permStr[9] === 'T') mode += 0o1000
  return mode
}

function permMatches(filePerm: string | undefined, filter: { mode: number; op: "exact" | "all" | "any" }): boolean {
  const mode = permStringToOctal(filePerm || "-rw-r--r--")
  if (filter.op === "exact") return mode === filter.mode
  if (filter.op === "all") return (mode & filter.mode) === filter.mode
  return (mode & filter.mode) !== 0
}

function walkDir(path: string, state: LabState, nameFilter: string | null, typeFilter: string | null, permFilter: { mode: number; op: "exact" | "all" | "any" } | null, results: string[]): void {
  const entry = getFile(path, state)
  if (!entry) return

  const base = pathBasename(path)
  const nameMatch = !nameFilter || base === nameFilter || base.includes(nameFilter.replace(/\*/g, ""))
  const typeMatch = !typeFilter || (typeFilter === "f" && entry.type === "file") || (typeFilter === "d" && entry.type === "dir")
  const permMatch = !permFilter || permMatches(entry.permissions, permFilter)

  if (nameMatch && typeMatch && permMatch) results.push(path)

  if (entry.type === "dir") {
    for (const child of (entry.children || [])) {
      walkDir(path + "/" + child, state, nameFilter, typeFilter, permFilter, results)
    }
  }
}

function head(args: string[], state: LabState): CommandResult {
  let n = 10
  const rest = [...args]
  if (rest[0] === "-n" && rest[1]) { n = parseInt(rest[1]); rest.splice(0, 2) }
  if (rest.length === 0) return { output: "", state }

  const path = resolvePath(rest[0], state)
  const entry = getFile(path, state)
  if (!entry) return { output: `head: cannot open '${pathBasename(path)}': No such file or directory`, state }
  const lines = (entry.content || "").split("\n").slice(0, n)
  return { output: lines.join("\n"), state }
}

function tail(args: string[], state: LabState): CommandResult {
  let n = 10
  const rest = [...args]
  if (rest[0] === "-n" && rest[1]) { n = parseInt(rest[1]); rest.splice(0, 2) }
  if (rest.includes("-f")) {
    const idx = rest.indexOf("-f"); rest.splice(idx, 1)
  }
  if (rest.length === 0) return { output: "", state }

  const path = resolvePath(rest[0], state)
  const entry = getFile(path, state)
  if (!entry) return { output: `tail: cannot open '${pathBasename(path)}': No such file or directory`, state }
  const lines = (entry.content || "").split("\n")
  const tailLines = lines.slice(Math.max(0, lines.length - n))
  return { output: tailLines.join("\n"), state }
}

function grep(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const nonFlags = args.filter(a => !a.startsWith("-"))
  if (nonFlags.length < 1) return { output: "", state }
  const pattern = nonFlags[0]
  const paths = nonFlags.slice(1)

  const recursive = flags.includes("-r")

  if (paths.length === 0) {
    return { output: `grep: ${pattern}: No such file or directory`, state }
  }

  const results: string[] = []
  for (const p of paths) {
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry) continue
    if (entry.type === "file") {
      const lines = (entry.content || "").split("\n")
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes(pattern)) {
          const prefix = paths.length > 1 ? `${pathBasename(fullPath)}:` : ""
          results.push(`${prefix}${lines[i]}`)
        }
      }
    } else if (entry.type === "dir" && recursive) {
      for (const child of (entry.children || [])) {
        const childPath = fullPath + "/" + child
        const childEntry = getFile(childPath, state)
        if (childEntry && childEntry.type === "file") {
          const lines = (childEntry.content || "").split("\n")
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].includes(pattern)) {
              results.push(`${child}:${lines[i]}`)
            }
          }
        }
      }
    }
  }
  return { output: results.join("\n") || "", state }
}

function wc(args: string[], state: LabState): CommandResult {
  const path = resolvePath(args[0], state)
  const entry = getFile(path, state)
  if (!entry) return { output: `wc: ${pathBasename(path)}: No such file or directory`, state }
  const content = entry.content || ""
  const lines = content.split("\n")
  const words = content.split(/\s+/).filter(w => w.length > 0).length
  const chars = content.length
  return { output: `${lines.length} ${words} ${chars} ${pathBasename(path)}`, state }
}

function sort(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const paths = args.filter(a => !a.startsWith("-"))
  if (paths.length === 0) return { output: "", state }

  const path = resolvePath(paths[0], state)
  const entry = getFile(path, state)
  if (!entry) return { output: `sort: ${pathBasename(path)}: No such file or directory`, state }

  const lines = (entry.content || "").split("\n").filter(l => l.length > 0)
  const numeric = flags.includes("-n")
  const reverse = flags.includes("-r")

  lines.sort((a, b) => {
    if (numeric) return parseFloat(a) - parseFloat(b)
    return a.localeCompare(b)
  })
  if (reverse) lines.reverse()

  return { output: lines.join("\n"), state }
}

function sha256sum(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "", state }
  const results: string[] = []
  for (const p of args) {
    if (p.startsWith("-")) continue
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry || entry.type !== "file") {
      results.push(`sha256sum: ${pathBasename(fullPath)}: No such file or directory`)
      continue
    }
    const hash = crypto.createHash("sha256").update(entry.content || "").digest("hex")
    results.push(`${hash}  ${pathBasename(fullPath)}`)
  }
  return { output: results.join("\n"), state }
}

function stringsCmd(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "", state }
  const results: string[] = []
  for (const p of args) {
    if (p.startsWith("-")) continue
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry || entry.type !== "file") {
      results.push(`strings: ${pathBasename(fullPath)}: No such file or directory`)
      continue
    }
    // Extract printable strings of length >= 4
    const content = entry.content || ""
    const matches = content.match(/[ -~]{4,}/g)
    if (matches) results.push(...matches)
  }
  return { output: results.join("\n"), state }
}

function fileCmd(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "", state }
  const results: string[] = []
  for (const p of args) {
    if (p.startsWith("-")) continue
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry) {
      results.push(`${pathBasename(fullPath)}: cannot open (No such file or directory)`)
      continue
    }
    if (entry.type === "dir") {
      results.push(`${pathBasename(fullPath)}: directory`)
      continue
    }

    const content = entry.content || ""
    let type = "ASCII text"

    if (content.startsWith("\x89PNG")) type = "PNG image data"
    else if (content.startsWith("GIF8")) type = "GIF image data"
    else if (content.startsWith("\xFF\xD8\xFF")) type = "JPEG image data"
    else if (content.startsWith("#!/")) {
      const interpreter = content.split("\n")[0].slice(2).trim().split("/").pop() || "script"
      type = `${interpreter} script, ASCII text executable`
    } else if (content.startsWith("#!/")) {
      type = "Bourne-Again shell script, ASCII text executable"
    } else if (content.startsWith("PK")) {
      type = "Zip archive"
    } else if (content.startsWith("{")) {
      try { JSON.parse(content); type = "JSON text" } catch {}
    } else if (content.startsWith("<")) {
      type = "XML document"
    } else if (content.startsWith("#!/")) {
      type = "script text executable"
    }

    if (content.length === 0) type = "empty"
    results.push(`${pathBasename(fullPath)}: ${type}`)
  }
  return { output: results.join("\n"), state }
}

function which(args: string[], state: LabState): CommandResult {
  const results: string[] = []
  for (const cmd of args) {
    const knownCommands = [
      "ls", "cd", "pwd", "cat", "mkdir", "touch", "echo", "rm", "cp", "mv",
      "chmod", "find", "head", "tail", "grep", "wc", "sort", "which",
      "sha256sum", "strings", "file", "rmdir", "chown", "chgrp", "stat", "ln", "uniq",
      "docker", "docker-compose", "ping", "ping6", "curl", "nslookup", "dig", "traceroute",
      "iptables", "ip6tables",
      "ps", "top", "whoami", "id", "env", "df", "du", "free",
      "uname", "git", "ssh", "systemctl", "journalctl", "nano", "vim", "less",
      "cat >", "clear", "exit", "history", "hostname", "printenv", "export",
      "alias", "pgrep", "dmesg", "sysctl", "awk", "cut", "source",
      "xargs", "tr", "tee", "sed", "diff", "jq", "killall", "umask", "watch",
    ]
    if (knownCommands.includes(cmd)) {
      results.push(`/usr/bin/${cmd}`)
    } else {
      results.push(`${cmd} not found`)
    }
  }
  return { output: results.join("\n"), state }
}

function rmdir(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "rmdir: missing operand", state }
  const results: string[] = []
  for (const p of args) {
    if (p.startsWith("-")) continue
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry) {
      results.push(`rmdir: failed to remove '${pathBasename(fullPath)}': No such file or directory`)
      continue
    }
    if (entry.type !== "dir") {
      results.push(`rmdir: failed to remove '${pathBasename(fullPath)}': Not a directory`)
      continue
    }
    if (entry.children && entry.children.length > 0) {
      results.push(`rmdir: failed to remove '${pathBasename(fullPath)}': Directory not empty`)
      continue
    }
    unsetFile(fullPath, state)
  }
  return { output: results.join("\n"), state }
}

function chownCmd(args: string[], state: LabState): CommandResult {
  if (args.length < 2) return { output: "chown: missing operand", state }
  const ownerSpec = args[0]
  const paths = args.slice(1).filter(a => !a.startsWith("-"))
  const results: string[] = []
  for (const p of paths) {
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry) {
      results.push(`chown: cannot access '${pathBasename(fullPath)}': No such file or directory`)
      continue
    }
    entry.owner = ownerSpec
  }
  return { output: results.join("\n"), state }
}

function chgrpCmd(args: string[], state: LabState): CommandResult {
  if (args.length < 2) return { output: "chgrp: missing operand", state }
  const group = args[0]
  const paths = args.slice(1).filter(a => !a.startsWith("-"))
  const results: string[] = []
  for (const p of paths) {
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry) {
      results.push(`chgrp: cannot access '${pathBasename(fullPath)}': No such file or directory`)
      continue
    }
    entry.group = group
  }
  return { output: results.join("\n"), state }
}

function statCmd(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "stat: missing operand", state }
  const results: string[] = []
  for (const p of args) {
    if (p.startsWith("-")) continue
    const fullPath = resolvePath(p, state)
    const entry = getFile(fullPath, state)
    if (!entry) {
      results.push(`stat: cannot stat '${pathBasename(fullPath)}': No such file or directory`)
      continue
    }
    const perms = entry.permissions || (entry.type === "dir" ? "drwxr-xr-x" : "-rw-r--r--")
    const size = entry.content ? entry.content.length : 0
    const owner = entry.owner || "root"
    const group = entry.group || "root"
    const blocks = Math.ceil(size / 512)
    results.push(`  File: ${fullPath}`)
    results.push(`  Size: ${size}\t\tBlocks: ${blocks}\t\tIO Block: 4096\t${entry.type === "dir" ? "directory" : "regular file"}`)
    results.push(`Device: 0,0\tInode: 0\tLinks: 1`)
    results.push(`Access: (${perms})\tUid: (0/${owner})\tGid: (0/${group})`)
  }
  return { output: results.join("\n"), state }
}

function link(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const paths = args.filter(a => !a.startsWith("-"))
  const symbolic = flags.includes("-s")

  if (paths.length < 2) return { output: "ln: missing file operand", state }

  const target = resolvePath(paths[0], state)
  const linkName = resolvePath(paths[1], state)

  const targetEntry = getFile(target, state)
  if (!targetEntry) return { output: `ln: failed to access '${pathBasename(target)}': No such file or directory`, state }

  if (!ensureParent(linkName, state)) {
    return { output: `ln: failed to create symbolic link '${pathBasename(linkName)}': No such file or directory`, state }
  }

  const exists = getFile(linkName, state)
  if (exists && !flags.includes("-f")) {
    return { output: `ln: failed to create symbolic link '${pathBasename(linkName)}': File exists`, state }
  }

  if (symbolic) {
    setFile(linkName, { type: "symlink", content: paths[0], permissions: "lrwxrwxrwx" }, state)
  } else {
    // Hard link: copy the file
    if (targetEntry.type === "file") {
      setFile(linkName, { ...targetEntry }, state)
    } else {
      return { output: `ln: ${pathBasename(target)}: hard link not allowed for directory`, state }
    }
  }
  return { output: "", state }
}

function uniqFile(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const paths = args.filter(a => !a.startsWith("-"))
  const count = flags.includes("-c")
  const repeated = flags.includes("-d")
  const unrepeated = flags.includes("-u")

  if (paths.length === 0) return { output: "", state }

  const path = resolvePath(paths[0], state)
  const entry = getFile(path, state)
  if (!entry) return { output: `uniq: ${pathBasename(path)}: No such file or directory`, state }

  const lines = (entry.content || "").split("\n")
  const result: string[] = []
  let i = 0
  while (i < lines.length) {
    let j = i + 1
    while (j < lines.length && lines[j] === lines[i]) j++
    const lineCount = j - i
    if (repeated && lineCount === 1) { i = j; continue }
    if (unrepeated && lineCount > 1) { i = j; continue }
    if (count) {
      result.push(`${lineCount} ${lines[i]}`)
    } else {
      result.push(lines[i])
    }
    i = j
  }

  if (paths.length > 1) {
    const outPath = resolvePath(paths[1], state)
    setFile(outPath, { type: "file", content: result.join("\n") + "\n", permissions: "-rw-r--r--" }, state)
    return { output: "", state }
  }
  return { output: result.join("\n"), state }
}