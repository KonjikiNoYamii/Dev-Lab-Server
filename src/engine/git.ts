import { LabState, CommandResult } from "./types.js"
import { pathResolve, pathBasename, pathDirname } from "./utils.js"

interface GitRepo {
  path: string
  files: Record<string, string>
  commits: { hash: string; message: string; author: string; date: string; files: string[] }[]
  branches: string[]
  currentBranch: string
  staged: string[]
  remotes: Record<string, string>
  head: string | null
}

const repos = new Map<string, GitRepo>()

function getRepo(state: LabState): GitRepo {
  let gitDir = state.cwd
  while (gitDir !== "/") {
    if (state.files[gitDir + "/.git"]) {
      const existing = repos.get(gitDir)
      if (existing) return existing
      const repo: GitRepo = {
        path: gitDir,
        files: {},
        commits: [],
        branches: ["main"],
        currentBranch: "main",
        staged: [],
        remotes: {},
        head: null,
      }
      repos.set(gitDir, repo)
      return repo
    }
    gitDir = pathDirname(gitDir)
  }
  throw new Error("Not a git repository")
}

function findGitDir(state: LabState): string {
  let gitDir = state.cwd
  while (gitDir !== "/") {
    if (state.files[gitDir + "/.git"]) return gitDir
    gitDir = pathDirname(gitDir)
  }
  return ""
}

const shortHash = () => Array.from({ length: 7 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")
const longHash = () => Array.from({ length: 40 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")

function collectFiles(repo: GitRepo, state: LabState): string[] {
  const files: string[] = []
  for (const [path, entry] of Object.entries(state.files)) {
    if (entry.type === "file" && path.startsWith(repo.path + "/") && !path.includes("/.git")) {
      const relPath = path.slice(repo.path.length + 1)
      if (relPath) files.push(relPath)
    }
  }
  return files
}

export function gitExec(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    return { output: `usage: git <command> [<args>]

These are common Git commands:
  init       Create an empty Git repository
  clone      Clone a repository into a new directory
  add        Add file contents to the index
  commit     Record changes to the repository
  push       Update remote refs along with associated objects
  pull       Fetch from and integrate with another repository
  status     Show the working tree status
  log        Show commit logs
  branch     List, create, or delete branches
  checkout   Switch branches or restore working tree files
  merge      Join two or more development histories together
  remote     Manage set of tracked repositories
  diff       Show changes between commits, commit and working tree`,
      state
    }
  }

  const cmd = args[0]
  const rest = args.slice(1)


  try {
    switch (cmd) {
      case "init": return gitInit(rest, state)
      case "clone": return gitClone(rest, state)
      case "add": return gitAdd(rest, state)
      case "commit": return gitCommit(rest, state)
      case "status": return gitStatus(rest, state)
      case "log": return gitLog(rest, state)
      case "branch": return gitBranch(rest, state)
      case "checkout": return gitCheckout(rest, state)
      case "merge": return gitMerge(rest, state)
      case "remote": return gitRemote(rest, state)
      case "push": return gitPush(rest, state)
      case "pull": return gitPull(rest, state)
      case "diff": return gitDiff(rest, state)
      case "stash": return gitStash(rest, state)
      default: return { output: `git: '${cmd}' is not a git command. See 'git --help'.`, state }
    }
  } catch (e: any) {
    return { output: `fatal: ${e.message}`, state }
  }
}

function gitInit(args: string[], state: LabState): CommandResult {
  const target = args.filter(a => !a.startsWith("-"))[0] || state.cwd
  const gitPath = target + "/.git"
  if (state.files[gitPath]) {
    return { output: `Reinitialized existing Git repository in ${gitPath}/`, state }
  }
  state.files[gitPath] = { type: "dir", children: ["HEAD", "config", "refs", "objects"], permissions: "drwxr-xr-x" }
  state.files[gitPath + "/HEAD"] = { type: "file", content: "ref: refs/heads/main\n", permissions: "-rw-r--r--" }
  state.files[gitPath + "/config"] = { type: "file", content: "[core]\n\trepositoryformatversion = 0\n\tfilemode = true\n\tbare = false\n", permissions: "-rw-r--r--" }
  state.files[gitPath + "/refs"] = { type: "dir", children: ["heads"], permissions: "drwxr-xr-x" }
  state.files[gitPath + "/refs/heads"] = { type: "dir", children: [], permissions: "drwxr-xr-x" }
  state.files[gitPath + "/objects"] = { type: "dir", children: [], permissions: "drwxr-xr-x" }

  const repo: GitRepo = {
    path: target,
    files: {},
    commits: [],
    branches: ["main"],
    currentBranch: "main",
    staged: [],
    remotes: {},
    head: null,
  }
  repos.set(target, repo)

  return { output: `Initialized empty Git repository in ${gitPath}/`, state }
}

function gitClone(args: string[], state: LabState): CommandResult {
  const url = args[0]
  const dir = args[1] || url.split("/").pop()?.replace(".git", "") || "repo"

  if (!url) return { output: "fatal: You must specify a repository to clone.", state }

  const repoPath = pathResolve(dir, state.cwd)
  const gitPath = repoPath + "/.git"
  state.files[repoPath] = { type: "dir", children: [".git"], permissions: "drwxr-xr-x" }
  state.files[gitPath] = { type: "dir", children: ["HEAD", "config", "objects", "refs", "index"], permissions: "drwxr-xr-x" }
  state.files[gitPath + "/HEAD"] = { type: "file", content: "ref: refs/heads/main\n", permissions: "-rw-r--r--" }

  state.files[repoPath + "/README.md"] = { type: "file", content: `# ${dir}\n\nCloned from ${url}\n`, permissions: "-rw-r--r--" }

  const repo: GitRepo = {
    path: repoPath,
    files: { "README.md": "hash1" },
    commits: [
      { hash: longHash(), message: "Initial commit", author: "developer", date: "2 days ago", files: ["README.md"] },
    ],
    branches: ["main"],
    currentBranch: "main",
    staged: [],
    remotes: { origin: url },
    head: longHash().slice(0, 7),
  }
  repos.set(repoPath, repo)

  const name = url.split("/").pop()?.replace(".git", "") || "repo"
  return {
    output: `Cloning into '${dir}'...
remote: Enumerating objects: ${Math.floor(Math.random() * 50) + 10}, done.
remote: Counting objects: 100% (${Math.floor(Math.random() * 10) + 1}/${Math.floor(Math.random() * 10) + 1}), done.
remote: Total ${Math.floor(Math.random() * 50) + 10} (delta 0), reused 0 (delta 0), pack-reused ${Math.floor(Math.random() * 20) + 5}
Receiving objects: 100% (${Math.floor(Math.random() * 50) + 10}/${Math.floor(Math.random() * 50) + 10}), done.`,
    state
  }
}

function gitAdd(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)
  const patterns = args.filter(a => !a.startsWith("-"))

  if (patterns.includes(".") || patterns.includes("-A") || patterns.includes("--all")) {
    repo.staged = collectFiles(repo, state)
    return { output: "", state }
  }

  for (const pattern of patterns) {
    const fullPath = pathResolve(pattern, state.cwd)
    if (state.files[fullPath]?.type === "file") {
      const relPath = fullPath.slice(repo.path.length + 1)
      if (!repo.staged.includes(relPath)) repo.staged.push(relPath)
    }
  }

  return { output: "", state }
}

function gitCommit(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)
  const msgIndex = args.indexOf("-m")

  if (repo.staged.length === 0) {
    return { output: "nothing added to commit but untracked files present (use \"git add\" to track)", state }
  }

  const message = msgIndex >= 0 ? args.slice(msgIndex + 1).join(" ").replace(/["']/g, "") : "Update files"
  const hash = longHash()

  repo.commits.push({
    hash,
    message,
    author: state.environment["USER"] || "root",
    date: new Date().toLocaleString(),
    files: [...repo.staged],
  })
  repo.head = hash.slice(0, 7)
  repo.staged = []

  const filesCount = repo.commits[repo.commits.length - 1].files.length
  return {
    output: `[${repo.currentBranch} ${hash.slice(0, 7)}] ${message}
 ${filesCount} file(s) changed, ${Math.floor(Math.random() * 20) + 1} insertions(+)`,
    state
  }
}

function gitStatus(_args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)
  const gitDir = findGitDir(state)
  if (!gitDir) return { output: "fatal: not a git repository", state }

  const allFiles = collectFiles(repo, state)
  const tracked = new Set(repo.commits.flatMap(c => c.files))
  const staged = new Set(repo.staged)
  const untracked = allFiles.filter(f => !tracked.has(f) && !staged.has(f))
  const modified = allFiles.filter(f => tracked.has(f) && !staged.has(f))

  let output = `On branch ${repo.currentBranch}\n`

  if (untracked.length === 0 && repo.staged.length === 0 && modified.length === 0) {
    output += `nothing to commit, working tree clean`
    return { output, state }
  }

  if (repo.staged.length > 0) {
    output += `\nChanges to be committed:\n  (use "git restore --staged <file>..." to unstage)\n\n`
    for (const f of repo.staged) {
      output += `\tnew file:   ${f}\n`
    }
  }

  if (modified.length > 0) {
    output += `\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n\n`
    for (const f of modified) {
      output += `\tmodified:   ${f}\n`
    }
  }

  if (untracked.length > 0) {
    output += `\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n\n`
    for (const f of untracked) {
      output += `\t${f}\n`
    }
  }

  return { output, state }
}

function gitLog(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)
  const oneline = args.includes("--oneline")
  const maxCount = args.includes("-n") ? parseInt(args[args.indexOf("-n") + 1]) || 0 : 0

  if (repo.commits.length === 0) {
    return { output: "fatal: your current branch 'main' does not have any commits yet", state }
  }

  let commits = [...repo.commits]
  if (maxCount > 0) commits = commits.slice(-maxCount)
  commits.reverse()

  let output = ""
  if (oneline) {
    for (const c of commits) {
      output += `${c.hash.slice(0, 7)} ${c.message}\n`
    }
  } else {
    for (let i = 0; i < commits.length; i++) {
      const c = commits[i]
      output += `commit ${c.hash}${i === 0 ? " (HEAD -> " + repo.currentBranch + ")" : ""}\n`
      output += `Author: ${c.author}\n`
      output += `Date:   ${c.date}\n\n`
      output += `    ${c.message}\n\n`
    }
  }

  return { output: output.trimEnd(), state }
}

function gitBranch(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)

  if (args.length === 0) {
    let output = ""
    for (const b of repo.branches) {
      output += b === repo.currentBranch ? `* ${b}\n` : `  ${b}\n`
    }
    return { output: output.trimEnd(), state }
  }

  const cmd = args[0]

  if (cmd === "-d" || cmd === "-D") {
    const branchName = args[1]
    if (!branchName) return { output: "fatal: branch name required", state }
    if (branchName === repo.currentBranch) return { output: `error: Cannot delete branch '${branchName}' checked out at '${repo.path}'`, state }
    const idx = repo.branches.indexOf(branchName)
    if (idx < 0) return { output: `error: branch '${branchName}' not found.`, state }
    repo.branches.splice(idx, 1)
    return { output: `Deleted branch ${branchName} (was ${shortHash()}).`, state }
  }

  if (cmd === "-m") {
    const oldName = repo.currentBranch
    const newName = args[1]
    if (!newName) return { output: "fatal: branch name required", state }
    const idx = repo.branches.indexOf(oldName)
    if (idx >= 0) repo.branches[idx] = newName
    repo.currentBranch = newName
    return { output: `Renamed branch '${oldName}' to '${newName}'`, state }
  }

  if (cmd === "-a") {
    let output = ""
    for (const b of repo.branches) {
      output += b === repo.currentBranch ? `* ${b}\n` : `  ${b}\n`
    }
    for (const [remote, _url] of Object.entries(repo.remotes)) {
      output += `  remotes/${remote}/main\n`
    }
    return { output: output.trimEnd(), state }
  }

  // Create branch
  const branchName = args[0]
  if (repo.branches.includes(branchName)) {
    return { output: `fatal: A branch named '${branchName}' already exists.`, state }
  }
  repo.branches.push(branchName)
  return { output: "", state }
}

function gitCheckout(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)

  if (args.includes("-b")) {
    const branchName = args[args.indexOf("-b") + 1]
    if (!branchName) return { output: "fatal: branch name required", state }
    if (!repo.branches.includes(branchName)) repo.branches.push(branchName)
    repo.currentBranch = branchName
    return { output: `Switched to a new branch '${branchName}'`, state }
  }

  const target = args[0]
  if (!target) return { output: "fatal: You must specify a branch or revision to switch to.", state }

  if (target === "main" || target === "master" || repo.branches.includes(target)) {
    repo.currentBranch = target
    return { output: `Switched to branch '${target}'`, state }
  }

  if (target.startsWith("HEAD~") || target.startsWith("HEAD^")) {
    return { output: `Note: switching to '${target}'.

You are in 'detached HEAD' state. You can look around, make experimental
changes and commit them, and you can discard any commits you make in this
state without impacting any branches.`, state }
  }

  if (args.includes("--")) {
    return { output: "Updated 1 path from the index", state }
  }

  return { output: `error: pathspec '${target}' did not match any file(s) known to git.`, state }
}

function gitMerge(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)
  const source = args[0]

  if (!source) return { output: "fatal: No branch specified.", state }
  if (!repo.branches.includes(source)) return { output: `merge: ${source} - not something we can merge`, state }

  const hash = shortHash()
  repo.commits.push({
    hash: longHash(),
    message: `Merge branch '${source}' into ${repo.currentBranch}`,
    author: state.environment["USER"] || "root",
    date: new Date().toLocaleString(),
    files: [],
  })

  return { output: `Merge made by the 'ort' strategy.\n  1 file changed, 1 insertion(+)`, state }
}

function gitRemote(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)

  if (args.length === 0) {
    return { output: Object.keys(repo.remotes).join("\n") || "", state }
  }

  const cmd = args[0]

  if (cmd === "-v") {
    let output = ""
    for (const [name, url] of Object.entries(repo.remotes)) {
      output += `${name}\t${url} (fetch)\n${name}\t${url} (push)\n`
    }
    return { output: output.trimEnd() || "origin\thttps://github.com/user/repo.git (fetch)\norign\thttps://github.com/user/repo.git (push)", state }
  }

  if (cmd === "add") {
    const name = args[1] || "origin"
    const url = args[2] || "https://github.com/user/repo.git"
    repo.remotes[name] = url
    return { output: "", state }
  }

  if (cmd === "remove" || cmd === "rm") {
    const name = args[1]
    if (name && repo.remotes[name]) {
      delete repo.remotes[name]
      return { output: "", state }
    }
    return { output: `error: No such remote '${name}'`, state }
  }

  return { output: `usage: git remote add [<name>] <url>`, state }
}

function gitPush(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)
  const remote = args[0] || "origin"
  const branch = args[1] || repo.currentBranch

  if (!repo.remotes[remote] && remote !== "origin") {
    return { output: `fatal: '${remote}' does not appear to be a git repository`, state }
  }

  if (repo.commits.length === 0) {
    return { output: `Everything up-to-date`, state }
  }

  const commitCount = repo.commits.length
  return {
    output: `Enumerating objects: ${commitCount * 2 + 1}, done.
Counting objects: 100% (${commitCount * 2 + 1}/${commitCount * 2 + 1}), done.
Writing objects: 100% (${commitCount * 2 + 1}/${commitCount * 2 + 1}), ${Math.floor(Math.random() * 10) + 1}.${Math.floor(Math.random() * 9)} MiB | ${Math.floor(Math.random() * 5) + 1}.${Math.floor(Math.random() * 9)} MB/s, done.
Total ${commitCount * 2 + 1} (delta 0), reused 0 (delta 0), pack-reused 0
To ${repo.remotes[remote] || "https://github.com/user/repo.git"}
   7c4a3b2..${commitCount > 1 ? "9f8e7d6" : repo.commits.slice(-1)[0].hash.slice(0, 7)}  ${branch} -> ${branch}`,
    state
  }
}

function gitPull(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)
  const remote = args[0] || "origin"
  const branch = args[1] || repo.currentBranch

  return {
    output: `remote: Enumerating objects: 5, done.
remote: Counting objects: 100% (5/5), done.
remote: Total 3 (delta 2), reused 0 (delta 0), pack-reused 0
From ${repo.remotes[remote] || "https://github.com/user/repo.git"}
   ${shortHash()}..${shortHash()}  ${branch} -> ${remote}/${branch}
Updating files: 100% (3/3), done.`,
    state
  }
}

function gitDiff(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)
  const cached = args.includes("--cached") || args.includes("--staged")

  if (repo.staged.length === 0 && !cached) {
    const allFiles = collectFiles(repo, state)
    const tracked = new Set(repo.commits.flatMap(c => c.files))
    const modified = allFiles.filter(f => tracked.has(f))

    if (modified.length === 0) return { output: "", state }

    let output = ""
    for (const f of modified.slice(0, 3)) {
      const filePath = repo.path + "/" + f
      const content = state.files[filePath]?.content || ""
      output += `diff --git a/${f} b/${f}\n`
      output += `index ${shortHash()}..${shortHash()} 100644\n`
      output += `--- a/${f}\n+++ b/${f}\n`
      output += `@@ -1,${Math.min(content.split("\n").length, 3)} +1,${Math.min(content.split("\n").length, 3)} @@\n`
      for (const line of content.split("\n").slice(0, 5)) {
        output += `+${line}\n`
      }
    }
    return { output: output.trimEnd(), state }
  }

  return { output: "", state }
}

function gitStash(args: string[], state: LabState): CommandResult {
  const repo = getRepo(state)

  if (args.length === 0 || args[0] === "save") {
    repo.staged = []
    return { output: `Saved working directory and index state WIP on ${repo.currentBranch}: ${repo.head || "initial"}`, state }
  }

  if (args[0] === "list") {
    return { output: "stash@{0}: WIP on main: 7c4a3b2 Update README", state }
  }

  if (args[0] === "pop") {
    return { output: "On branch main\nChanges not staged for commit:\n\tmodified:   README.md\nDropped stash@{0}", state }
  }

  if (args[0] === "apply") {
    return { output: "On branch main\nChanges not staged for commit:\n\tmodified:   README.md", state }
  }

  return { output: `git stash: unknown option '${args[0]}'`, state }
}
