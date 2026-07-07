import { executeCommand, defaultState } from './index.js'

export interface IncidentProcess {
  name: string; pid: number; user: string; cpu: number; mem: number
  state: string; port?: number
}

export interface IncidentState {
  services: Record<string, string>
  processes: IncidentProcess[]
  ports: Record<number, number>
  files?: Record<string, string>
  http: Record<string, { status: number; body: string; delay?: number }>
}

export interface IncidentCheck {
  id: string; label: string; type: string
  params: Record<string, any>; score: number
}

export interface IncidentScenarioDef {
  slug: string; track: string; title: string; difficulty: string
  timeLimit: number; xpReward: number; description: string
  initialState: IncidentState
  checks: IncidentCheck[]
  hints: string[]
}

export interface CheckResult {
  id: string; label: string; passed: boolean
  score: number; earned: number; error?: string
}

function cloneState(s: IncidentState): IncidentState {
  return JSON.parse(JSON.stringify(s))
}

export function getDefaultIncidentState(): IncidentState {
  return {
    services: {
      nginx: 'stopped', apache2: 'running', sshd: 'running',
      mysql: 'running', docker: 'running',
    },
    processes: [
      { name: 'systemd', pid: 1, user: 'root', cpu: 0, mem: 0, state: 'Ss' },
      { name: 'sshd', pid: 345, user: 'root', cpu: 0, mem: 0.1, state: 'Ss' },
      { name: 'bash', pid: 789, user: 'root', cpu: 0, mem: 0.1, state: 'Ss' },
    ],
    ports: {},
    http: {
      'localhost': { status: 200, body: '<html><body><h1>OK</h1></body></html>' },
    },
  }
}

function findProcessByPort(port: number, inc: IncidentState): IncidentProcess | undefined {
  return inc.processes.find(p => p.port === port)
}

function findProcessByPid(pid: number, inc: IncidentState): IncidentProcess | undefined {
  return inc.processes.find(p => p.pid === pid)
}

function activeProcesses(inc: IncidentState): IncidentProcess[] {
  return inc.processes.filter(p => p.state !== 'dead' && p.state !== 'zombie')
}

function nextPid(inc: IncidentState): number {
  const max = inc.processes.reduce((m, p) => Math.max(m, p.pid), 0)
  return max + Math.floor(Math.random() * 100) + 1
}

export function applyInitialState(scenario: IncidentScenarioDef): IncidentState {
  const def = getDefaultIncidentState()
  const init = scenario.initialState

  // Merge services
  for (const [svc, state] of Object.entries(init.services)) {
    def.services[svc] = state
  }

  // Merge processes — ganti default berdasarkan pid, lalu tambah sisanya
  if (init.processes) {
    for (const sp of init.processes) {
      const byPid = def.processes.findIndex(p => p.pid === sp.pid)
      if (byPid >= 0) {
        def.processes[byPid] = { ...def.processes[byPid], ...sp }
      } else {
        def.processes.push(sp as IncidentProcess)
      }
    }
  }

  // Merge ports
  for (const [port, pid] of Object.entries(init.ports)) {
    def.ports[parseInt(port)] = pid as number
  }

  // Merge files
  if (init.files) {
    def.files = {}
    for (const [filePath, content] of Object.entries(init.files)) {
      def.files[filePath] = content
    }
  }

  // Merge http
  for (const [url, h] of Object.entries(init.http)) {
    def.http[url] = { ...h }
  }

  return def
}

// Get the process that owns a port
function getProcessByPid(pid: number, inc: IncidentState): IncidentProcess | undefined {
  return inc.processes.find(p => p.pid === pid)
}

// Find a process by name and port
function getProcessByName(name: string, inc: IncidentState): IncidentProcess | undefined {
  return inc.processes.find(p => p.name === name && p.state !== 'dead')
}

export function executeIncidentCommand(
  input: string,
  incState: IncidentState,
  labState: any,
): { output: string; incState: IncidentState; labState: any } {
  let inc = cloneState(incState)
  let lab = { ...labState }
  let output = ''

  const trimmed = input.trim()
  if (!trimmed) return { output: '', incState: inc, labState: lab }

  const parts = trimmed.split(/\s+/)
  const cmd = parts[0]
  const args = parts.slice(1)
  let didDefault = false
  const beforeIncFiles = inc.files ? new Set(Object.keys(inc.files)) : new Set<string>()

  switch (cmd) {
    case 'systemctl': {
      output = handleSystemctl(args, inc)
      break
    }
    case 'service': {
      output = handleService(args, inc)
      break
    }
    case 'journalctl': {
      output = handleJournalctl(args, inc)
      break
    }
    case 'ps': {
      output = handlePs(args, inc)
      break
    }
    case 'netstat':
    case 'ss': {
      output = handleNetstat(inc)
      break
    }
    case 'lsof': {
      output = handleLsof(args, inc)
      break
    }
    case 'kill': {
      output = handleKill(args, inc, lab)
      break
    }
    case 'fuser': {
      output = handleFuser(args, inc)
      break
    }
    case 'curl': {
      output = handleCurl(args, inc)
      break
    }
    case 'top': {
      output = handleTop(args, inc)
      break
    }
    case 'help': {
      output = `Available commands:
  systemctl <status|start|stop|restart> <service>
  service <service> <action>
  journalctl [-u <unit>] [-n <lines>]
  ps [aux]
  netstat / ss
  lsof [-i :port]
  kill [-9|-KILL] <pid>
  fuser [-k] port/tcp
  curl <url>
  top / uptime
  df [-h]
  du [-sh] <path>
  cat <file>
  rm [-rf] <file>
  truncate -s 0 <file>
  ls [-la] <path>
  head/tail [-n <lines>] <file>
  find <path>
  echo / clear / history`
      break
    }
    case 'cat': {
      output = handleCat(args, inc, lab)
      break
    }
    case 'rm': {
      output = handleRemove(args, inc, lab)
      break
    }
    case 'truncate': {
      output = handleTruncate(args, inc, lab)
      break
    }
    case 'ls': {
      output = handleLs(args, inc, lab)
      break
    }
    case 'head':
    case 'tail': {
      output = handleHeadTail(cmd, args, inc, lab)
      break
    }
    case 'find': {
      output = handleFind(args, inc, lab)
      break
    }
    case 'df': {
      output = handleDf(args, inc)
      break
    }
    case 'du': {
      output = handleDu(args, inc)
      break
    }
    case 'uptime': {
      output = ` 10:30:22 up 3 days,  2 users,  load average: ${(0.08 + Math.random() * 2).toFixed(2)}, 0.12, 0.08`
      break
    }
    default: {
      didDefault = true
      // Pass through to the main engine for fs/net/other commands
      try {
        const result = executeCommand(trimmed, lab)
        lab = result.state
        output = result.output || ''
      } catch {
        output = `bash: ${cmd}: command not found`
      }
    }
  }

  // Sync lab.files ↔ inc.files biar check dan command lihat state yg konsisten
  if (!inc.files) inc.files = {}
  if (didDefault && lab?.files) {
    // Forward: lab → inc (hanya untuk default/main engine command)
    for (const [path, entry] of Object.entries(lab.files)) {
      if (entry && typeof entry === 'object' && 'content' in entry && typeof entry.content === 'string') {
        inc.files[path] = entry.content
      }
    }
  }
  // Hapus dari lab.files file yg dihapus dari inc.files (misal via rm)
  if (lab?.files && beforeIncFiles.size > 0) {
    for (const path of beforeIncFiles) {
      if (inc.files && !(path in inc.files)) {
        delete lab.files[path]
      }
    }
  }
  // Reverse: inc.files → lab.files (selalu jalan — incident handler juga perlu sync)
  if (lab?.files) {
    for (const [path, content] of Object.entries(inc.files)) {
      if (lab.files[path]) {
        if (typeof lab.files[path] === 'object' && 'content' in lab.files[path]) {
          lab.files[path].content = content
        }
      } else {
        lab.files[path] = { type: 'file', content }
      }
    }
  }

  return { output, incState: inc, labState: lab }
}

function nginxRunning(inc: IncidentState): boolean {
  return inc.services['nginx'] === 'running'
}

function handleSystemctl(args: string[], inc: IncidentState): string {
  if (args.length < 2) return 'Usage: systemctl [status|start|stop|restart|enable|disable] <service>'

  const action = args[0]
  const svc = args[1].replace('.service', '')

  if (!inc.services.hasOwnProperty(svc)) {
    return `Failed to get unit file: Unit ${svc}.service not found.`
  }

  const current = inc.services[svc]
  const unitFile = `${svc}.service`

  switch (action) {
    case 'status': {
      if (current === 'running') {
        const pid = getActivePid(svc, inc)
        return `● ${unitFile} - ${svc} service
   Loaded: loaded (/lib/systemd/system/${unitFile}; enabled; vendor preset: enabled)
   Active: active (running) since ${new Date().toLocaleString()}; 1 day ago
     Docs: man:${svc}(8)
  Main PID: ${pid || Math.floor(Math.random() * 5000)} (${svc})
   Memory: ${Math.floor(Math.random() * 50) + 5}.${Math.floor(Math.random() * 9)}M
      CPU: ${Math.floor(Math.random() * 100)}ms`
      }
      return `● ${unitFile} - ${svc} service
   Loaded: loaded (/lib/systemd/system/${unitFile}; disabled; vendor preset: enabled)
   Active: inactive (dead)
   Condition: start condition failed`
    }

    case 'start': {
      if (current === 'running') return `Warning: ${unitFile} is already running.`
      // Check for port conflicts
      if (svc === 'nginx') {
        const portOwner = findProcessByPort(80, inc)
        if (portOwner && portOwner.state !== 'dead') {
          inc.services['nginx'] = 'failed'
          return `Job for ${unitFile} failed because a configured port was already in use.
See "systemctl status ${unitFile}" and "journalctl -xe" for details.

Hint: Another process (${portOwner.name}, PID ${portOwner.pid}) is using port 80.`
        }
      }
      inc.services[svc] = 'running'
      ensureProcessRunning(svc, inc)
      if (svc === 'nginx') {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>Welcome to DevLab!</h1></body></html>' }
      }
      if (svc === 'systemd-resolved' && inc.http['localhost']?.status === 502) {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>OK</h1></body></html>' }
      }
      if (svc === 'mysql' && nginxRunning(inc)) {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>Welcome to DevLab!</h1></body></html>' }
      }
      if (svc === 'jenkins') {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>Welcome to DevLab!</h1></body></html>' }
        inc.http['localhost:8080'] = { status: 200, body: '<html><body><h1>Jenkins is ready</h1></body></html>' }
      }
      if (svc === 'openvpn') {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>OK</h1></body></html>' }
      }
      if (svc === 'ecommerce-api' || svc === 'node-app') {
        const ordersFile = inc.files?.['/opt/app/routes/orders.js'] || ''
        const fixApplied = ordersFile.includes('clearInterval')
        const memVal = fixApplied ? 2.5 : 12.5
        const cpuVal = fixApplied ? 2.1 : 45.3
        const delayVal = fixApplied ? 0 : 5000
        const bodyVal = fixApplied ? '{"status":"ok","message":"API ready"}' : '{"status":"slow","message":"Database connection pool exhausted"}'
        const nodeProc = inc.processes.find(p => p.name === 'node')
        if (nodeProc) { nodeProc.mem = memVal; nodeProc.cpu = cpuVal }
        inc.http['localhost:8080'] = { status: 200, body: bodyVal, delay: delayVal }
      }
      return `Synchronizing state of ${unitFile} with SysV service...
Starting ${unitFile}...`
    }

    case 'stop': {
      if (current === 'stopped') return `Warning: ${unitFile} is already stopped.`
      inc.services[svc] = 'stopped'
      markProcessDead(svc, inc)
      if (svc === 'nginx') {
        inc.http['localhost'] = { status: 503, body: '<html><body><h1>503 Service Unavailable</h1></body></html>' }
        if (inc.http['localhost:443']) {
          inc.http['localhost:443'] = { status: 503, body: '<html><body><h1>503 Service Unavailable</h1></body></html>' }
        }
      }
      return `Stopping ${unitFile}...`
    }

    case 'restart': {
      inc.services[svc] = 'stopped'
      markProcessDead(svc, inc)
      // Re-check port conflict
      if (svc === 'nginx') {
        const portOwner = findProcessByPort(80, inc)
        if (portOwner && portOwner.state !== 'dead' && portOwner.name !== 'nginx') {
          inc.services['nginx'] = 'failed'
          return `Job for ${unitFile} failed because a configured port was already in use.
See "systemctl status ${unitFile}" and "journalctl -xe" for details.`
        }
      }
      inc.services[svc] = 'running'
      ensureProcessRunning(svc, inc)
      if (svc === 'nginx') {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>Welcome to DevLab!</h1></body></html>' }
        if (inc.http['localhost:443']) {
          inc.http['localhost:443'] = { status: 200, body: '<html><body><h1>Welcome to DevLab!</h1></body></html>' }
        }
      }
      if (svc === 'mysql' && nginxRunning(inc)) {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>Welcome to DevLab!</h1></body></html>' }
      }
      if (svc === 'jenkins') {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>Welcome to DevLab!</h1></body></html>' }
        inc.http['localhost:8080'] = { status: 200, body: '<html><body><h1>Jenkins is ready</h1></body></html>' }
      }
      if (svc === 'openvpn') {
        inc.http['localhost'] = { status: 200, body: '<html><body><h1>OK</h1></body></html>' }
      }
      if (svc === 'ecommerce-api' || svc === 'node-app') {
        const ordersFile = inc.files?.['/opt/app/routes/orders.js'] || ''
        const fixApplied = ordersFile.includes('clearInterval')
        if (fixApplied) {
          const nodeProc = inc.processes.find(p => p.name === 'node')
          if (nodeProc) { nodeProc.mem = 2.5; nodeProc.cpu = 2.1 }
          if (inc.http['localhost:8080']) {
            inc.http['localhost:8080'] = { status: 200, body: '{"status":"ok","message":"API ready"}', delay: 0 }
          }
        } else {
          const nodeProc = inc.processes.find(p => p.name === 'node')
          if (nodeProc) { nodeProc.mem = 12.5; nodeProc.cpu = 45.3 }
          if (inc.http['localhost:8080']) {
            inc.http['localhost:8080'] = { status: 200, body: '{"status":"slow","message":"Database connection pool exhausted"}', delay: 5000 }
          }
        }
      }
      return `Restarting ${unitFile}...`
    }

    case 'enable': return `Synchronizing state of ${unitFile} with SysV service...
Executing: /usr/lib/systemd/systemd-sysv-install enable ${svc}`
    case 'disable': return `Synchronizing state of ${unitFile} with SysV service...
Executing: /usr/lib/systemd/systemd-sysv-install disable ${svc}`
    default: return `systemctl: unknown command '${action}'`
  }
}

function handleService(args: string[], inc: IncidentState): string {
  if (args.length < 2) return 'Usage: service <service> [start|stop|restart|status]'
  const svc = args[0]
  const action = args[1]
  return handleSystemctl([action, svc], inc)
}

function handleJournalctl(args: string[], inc: IncidentState): string {
  const unitIdx = args.indexOf('-u')
  const unit = unitIdx >= 0 ? args[unitIdx + 1] : ''
  const linesIdx = args.indexOf('-n')
  const lines = linesIdx >= 0 ? parseInt(args[linesIdx + 1]) || 10 : 10

  if (unit) {
    const svc = unit.replace('.service', '')
    const state = inc.services[svc]

    if (svc === 'nginx' && state === 'failed') {
      return `-- Logs begin at ${new Date(Date.now() - 86400000).toLocaleString()}. --
${new Date(Date.now() - 3600000).toLocaleString()} systemd[1]: Starting nginx.service...
${new Date(Date.now() - 3600000).toLocaleString()} nginx[${Math.floor(Math.random() * 5000)}]: bind() to 0.0.0.0:80 failed (98: Address already in use)
${new Date(Date.now() - 3600000).toLocaleString()} nginx[${Math.floor(Math.random() * 5000)}]: bind() to 0.0.0.0:80 failed (98: Address already in use)
${new Date(Date.now() - 3600000).toLocaleString()} systemd[1]: nginx.service: Failed with result 'exit-code'.`
        .split('\n').slice(0, lines).join('\n')
    }

    if (svc === 'apache2') {
      return `-- Logs begin at ${new Date(Date.now() - 86400000).toLocaleString()}. --
${new Date(Date.now() - 7200000).toLocaleString()} apache2[523]: AH00094: Command line: '/usr/sbin/apache2'
${new Date(Date.now() - 7200000).toLocaleString()} apache2[523]: [mpm_event:notice] Apache/2.4.52 configured -- resuming normal operations`
        .split('\n').slice(0, lines).join('\n')
    }

    const logs = [
      `${new Date().toLocaleString()} ${svc}: Starting service...`,
      `${new Date().toLocaleString()} ${svc}: Started successfully.`,
    ]
    return logs.slice(0, lines).join('\n')
  }

  return `-- Logs begin at ${new Date(Date.now() - 86400000).toLocaleString()}. --
${new Date(Date.now() - 3600000).toLocaleString()} kernel: Initializing cgroup subsys cpuset
${new Date(Date.now() - 3600000).toLocaleString()} systemd[1]: Starting SSH Service...
${new Date(Date.now() - 7200000).toLocaleString()} sshd[345]: Accepted publickey for root from 192.168.1.5`
    .split('\n').slice(0, lines).join('\n')
}

function handlePs(args: string[], inc: IncidentState): string {
  const aux = args.includes('aux') || args.includes('-aux') || args.includes('-ef')

  let procs = activeProcesses(inc)

  if (aux) {
    let header = 'USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND'
    let rows = procs.map(p => {
      const vsz = Math.floor(Math.random() * 100000) + 10000
      const rss = Math.floor(Math.random() * 10000) + 500
      return `${(p.user || 'root').padEnd(10)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${String(vsz).padStart(6)} ${String(rss).padStart(5)} ?       ${p.state.padEnd(4)} ${'10:15'.padEnd(6)} ${p.name}`
    })
    return [header, ...rows].join('\n')
  }

  let header = '  PID TTY          TIME CMD'
  let rows = procs.map(p => `  ${String(p.pid).padStart(5)} ?        00:00:00 ${p.name}`)
  return [header, ...rows].join('\n')
}

function handleNetstat(inc: IncidentState): string {
  const listening: string[] = []
  for (const [portStr, pid] of Object.entries(inc.ports)) {
    const port = parseInt(portStr)
    const proc = getProcessByPid(pid as number, inc)
    if (proc && proc.state !== 'dead') {
      listening.push(`tcp        0      0 0.0.0.0:${port}            0.0.0.0:*               LISTEN      ${pid}/${proc.name}`)
    }
  }

  if (listening.length === 0) return 'Active Internet connections (servers and established)\nProto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name'

  return `Active Internet connections (servers and established)
Proto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name
${listening.join('\n')}`
}

function handleLsof(args: string[], inc: IncidentState): string {
  const iIdx = args.indexOf('-i')
  if (iIdx < 0) return `COMMAND    PID   USER   FD   TYPE DEVICE SIZE/OFF NODE NAME
sshd      345   root    3u  IPv4  12345      0t0  TCP *:22 (LISTEN)`

  const portSpec = args[iIdx + 1] || ''
  const portMatch = portSpec.match(/:(\d+)/)
  if (!portMatch) return 'lsof: unknown port specification'

  const port = parseInt(portMatch[1])
  const pid = inc.ports[port]
  if (!pid) return ''

  const proc = getProcessByPid(pid, inc)
  if (!proc || proc.state === 'dead') return ''

  return `COMMAND    PID   USER   FD   TYPE DEVICE SIZE/OFF NODE NAME
${(proc.name || '????').padEnd(10)} ${String(proc.pid).padStart(6)} ${(proc.user || 'root').padEnd(7)}    3u  IPv4  ${Math.floor(Math.random() * 99999)}      0t0  TCP *:${port} (LISTEN)`
}

function handleKill(args: string[], inc: IncidentState, lab: any): string {
  const sig9 = args.includes('-9') || args.includes('-KILL') || args.includes('--signal=9')
  const pidArgs = args.filter(a => !a.startsWith('-') && !isNaN(parseInt(a)))

  if (pidArgs.length === 0) return 'usage: kill [-9] <pid>'

  let output = ''
  for (const pidStr of pidArgs) {
    const pid = parseInt(pidStr)
    const proc = findProcessByPid(pid, inc)
    if (!proc) {
      output += `kill: (${pid}) - No such process\n`
      continue
    }
    if (proc.state === 'dead') {
      output += `kill: (${pid}) - No such process\n`
      continue
    }

    // Remove process
    proc.state = 'dead'
    proc.port = undefined

    // Free the port
    for (const [p, pPid] of Object.entries(inc.ports)) {
      if (pPid === pid) {
        delete inc.ports[parseInt(p)]
      }
    }

    // Stop associated service
    for (const [svc, state] of Object.entries(inc.services)) {
      if (state === 'running') {
        const svcProc = getProcessByName(svc, inc)
        if (!svcProc || svcProc.state === 'dead') {
          inc.services[svc] = 'stopped'
        }
      }
    }

    output += sig9
      ? `[${pid}]   killed (SIGKILL)`
      : `[${pid}]   terminated (SIGTERM)\n`
  }

  return output.trimEnd()
}

function handleFuser(args: string[], inc: IncidentState): string {
  const kFlag = args.includes('-k')
  const portSpec = args.find(a => /^\d+/.test(a))
  if (!portSpec) return 'usage: fuser [-k] port/tcp'

  const portMatch = portSpec.match(/(\d+)/)
  if (!portMatch) return `fuser: ${portSpec}: no such port`

  const port = parseInt(portMatch[1])
  const pid = inc.ports[port]
  if (!pid) return `${port}/tcp:`

  const proc = findProcessByPid(pid, inc)
  if (!proc || proc.state === 'dead') return `${port}/tcp:`

  if (kFlag) {
    proc.state = 'dead'
    delete inc.ports[port]
    // Stop associated service
    for (const [svc, state] of Object.entries(inc.services)) {
      if (state === 'running') {
        const svcProc = getProcessByName(svc, inc)
        if (!svcProc || svcProc.state === 'dead') {
          inc.services[svc] = 'stopped'
        }
      }
    }
    return `${port}/tcp:              ${pid}\n${port}/tcp:              killed`
  }

  return `${port}/tcp:              ${pid}`
}

function handleCurl(args: string[], inc: IncidentState): string {
  const url = args.find(a => !a.startsWith('-'))
  if (!url) return 'curl: try \'curl --help\' or \'curl --manual\' for more information'

  const cleanUrl = url.replace(/^https?:\/\//, '').split('/')[0]
  const httpInfo = inc.http[cleanUrl] || inc.http['localhost'] || { status: 502, body: '' }

  let delayNote = ''
  if (httpInfo.delay && httpInfo.delay > 0) {
    const delaySec = (httpInfo.delay / 1000).toFixed(1)
    delayNote = `curl: (28) Connection timed out after ${delaySec} seconds\nTrying again...\n`
  }

  if (httpInfo.status >= 400) {
    return `${delayNote}HTTP/1.1 ${httpInfo.status} Bad Gateway
Content-Type: text/html

${httpInfo.body}`
  }

  return `${delayNote}HTTP/1.1 ${httpInfo.status} OK
Content-Type: text/html
Content-Length: ${httpInfo.body.length}

${httpInfo.body}`
}

function handleTop(args: string[], inc: IncidentState): string {
  const procs = activeProcesses(inc).slice(0, 10)
  const now = new Date()
  const load = (Math.random() * 0.5 + 0.01).toFixed(2)
  const totalCpu = procs.reduce((s, p) => s + p.cpu, 0)

  let output = `top - ${now.toLocaleString()} up 3 days,  2 users,  load average: ${load}, 0.12, 0.08
Tasks: ${procs.length} total,  ${procs.filter(p => p.state === 'R').length} running, ${procs.filter(p => p.state !== 'R').length} sleeping,   0 stopped,   0 zombie
%Cpu(s):  ${totalCpu.toFixed(1)} us,  1.2 sy,  0.0 ni, ${(100 - totalCpu - 1.2).toFixed(1)} id,  0.3 wa,  0.0 hi,  0.1 si,  0.0 st
MiB Mem :   3925.3 total,   1234.5 free,   1456.8 used,   1234.0 buff/cache
MiB Swap:   2048.0 total,   2048.0 free,      0.0 used.   2123.4 avail Mem

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND`

  for (const p of procs) {
    output += `\n${String(p.pid).padStart(5)} ${(p.user || 'root').padEnd(9)} 20   0  ${String(Math.floor(Math.random() * 100000)).padStart(6)} ${String(Math.floor(Math.random() * 10000)).padStart(5)}   1234 S  ${p.cpu.toFixed(1).padStart(4)}  ${p.mem.toFixed(1).padStart(4)}  ${'0:00.00'.padEnd(8)} ${p.name}`
  }

  return output
}

function getActivePid(svc: string, inc: IncidentState): number | undefined {
  const proc = inc.processes.find(p => p.name === svc && p.state !== 'dead')
  return proc?.pid
}

function ensureProcessRunning(svc: string, inc: IncidentState) {
  const existing = inc.processes.find(p => p.name === svc)
  if (existing) {
    existing.state = 'Ssl'
    existing.pid = nextPid(inc)
  } else {
    inc.processes.push({
      name: svc, pid: nextPid(inc), user: 'root',
      cpu: 0.1, mem: 0.2, state: 'Ssl',
    })
  }

  // Assign port based on known services
  if (svc === 'nginx') inc.ports[80] = getActivePid(svc, inc) || 0
  if (svc === 'apache2') inc.ports[80] = getActivePid(svc, inc) || 0
  if (svc === 'sshd') inc.ports[22] = getActivePid(svc, inc) || 345
  if (svc === 'ecommerce-api' || svc === 'node-app') inc.ports[8080] = getActivePid(svc, inc) || 0
}

function markProcessDead(svc: string, inc: IncidentState) {
  const proc = inc.processes.find(p => p.name === svc)
  if (proc) {
    proc.state = 'dead'
    proc.port = undefined
  }
  // Free ports
  for (const [port, pid] of Object.entries(inc.ports)) {
    const p = findProcessByPid(pid as number, inc)
    if (!p || p.state === 'dead') {
      delete inc.ports[parseInt(port)]
    }
  }
}

// ── Incident-aware file command handlers ──
// These operate on incState.files (scenario files) with fallback to labState.files

function resPath(p: string, lab: any): string {
  if (p.startsWith('/')) return p
  const cwd = lab.cwd || '/root'
  return cwd === '/' ? '/' + p : cwd + '/' + p
}

function getIncFile(path: string, inc: IncidentState, lab: any): string | null {
  if (inc.files && inc.files[path] !== undefined) return inc.files[path]
  // Fallback: cari by basename (training UX — rm large-debug.tar dari /root)
  if (inc.files) {
    const base = path.split('/').pop()
    if (base) {
      const match = Object.keys(inc.files).find(k => k.endsWith('/' + base))
      if (match) return inc.files[match]
    }
  }
  const entry = lab.files?.[path]
  if (entry && entry.content !== undefined) return entry.content
  return null
}

function setIncFile(path: string, content: string, inc: IncidentState) {
  if (!inc.files) inc.files = {}
  inc.files[path] = content
}

function removeIncFile(path: string, inc: IncidentState, lab: any) {
  if (inc.files && inc.files[path] !== undefined) {
    delete inc.files[path]
    return true
  }
  // Fallback: cari by basename (training UX — user ls /tmp lalu rm large-debug.tar)
  if (inc.files && !path.includes('*')) {
    const base = path.split('/').pop()
    if (base) {
      const match = Object.keys(inc.files).find(k => k.endsWith('/' + base))
      if (match) {
        delete inc.files[match]
        return true
      }
    }
  }
  if (lab.files && lab.files[path] && lab.files[path].type === 'file') {
    delete lab.files[path]
    const parentDir = path.substring(0, path.lastIndexOf('/'))
    const baseName = path.split('/').pop()
    if (lab.files[parentDir] && lab.files[parentDir].children) {
      lab.files[parentDir].children = lab.files[parentDir].children.filter((c: string) => c !== baseName)
    }
    return true
  }
  return false
}

function handleCat(args: string[], inc: IncidentState, lab: any): string {
  const file = args.find(a => !a.startsWith('-'))
  if (!file) return 'usage: cat <file>'
  const resolved = resPath(file, lab)
  const content = getIncFile(resolved, inc, lab)
  if (content === null) return `cat: ${file}: No such file or directory`
  return content
}

function handleRemove(args: string[], inc: IncidentState, lab: any): string {
  const force = args.includes('-rf') || args.includes('-f') || args.includes('-r')
  const file = args.find(a => !a.startsWith('-'))
  if (!file) return 'usage: rm [-rf] <file>'
  const resolved = resPath(file, lab)
  const exists = removeIncFile(resolved, inc, lab)
  if (!exists) {
    if (force) return ''
    return `rm: cannot remove '${file}': No such file or directory`
  }
  return ''
}

function handleTruncate(args: string[], inc: IncidentState, lab: any): string {
  const sIdx = args.indexOf('-s')
  const size = sIdx >= 0 ? args[sIdx + 1] : '0'
  const file = args[args.length - 1]
  if (!file || file.startsWith('-')) return 'usage: truncate -s 0 <file>'
  if (size !== '0') {
    return `truncate: Unsupported size '${size}'. Only -s 0 supported.`
  }
  const resolved = resPath(file, lab)
  const content = getIncFile(resolved, inc, lab)
  if (content === null) return `truncate: cannot open '${file}': No such file`
  setIncFile(resolved, '', inc)
  return ''
}

function handleLs(args: string[], inc: IncidentState, lab: any): string {
  const showAll = args.includes('-a') || args.includes('-la') || args.includes('-al')
  const long = args.includes('-l') || args.includes('-la') || args.includes('-al')
  const pathArg = args.find(a => !a.startsWith('-')) || '.'

  const resolved = resPath(pathArg, lab)
  const dir = resolved.replace(/\/+$/, '') || '/'

  // Gather children from both incState.files and labState.files
  const entries: string[] = []

  // From incState.files
  if (inc.files) {
    for (const p of Object.keys(inc.files)) {
      const parentDir = p.substring(0, p.lastIndexOf('/')) || '/'
      if (parentDir === dir || (dir === '/' && parentDir === '')) {
        const base = p.split('/').pop()!
        if (!entries.includes(base)) entries.push(base)
      }
    }
  }

  // From labState.files
  if (lab.files) {
    const labDir = lab.files[dir]
    if (labDir && labDir.children) {
      for (const child of labDir.children) {
        if (!entries.includes(child)) entries.push(child)
      }
    }
  }

  // Also check if path itself is a file
  const directFile = getIncFile(dir, inc, lab)
  if (directFile !== null) {
    return long
      ? `-rw-r--r-- 1 root root ${directFile.length} ${new Date().toLocaleString()} ${dir.split('/').pop()}`
      : dir.split('/').pop()!
  }

  if (entries.length === 0) {
    if (lab.files && lab.files[dir] && lab.files[dir].type === 'dir') {
      return `total 0`
    }
    return `ls: cannot access '${pathArg}': No such file or directory`
  }

  entries.sort()
  if (showAll) {
    if (!entries.includes('.')) entries.unshift('.')
    if (!entries.includes('..')) entries.unshift('..')
  }

  if (long) {
    let output = `total ${entries.length * 4}\n`
    for (const entry of entries) {
      const path = dir === '/' ? `/${entry}` : `${dir}/${entry}`
      const content = getIncFile(path, inc, lab)
      const isFile = content !== null
      const size = isFile ? content.length : 4096
      const perms = isFile ? '-rw-r--r--' : 'drwxr-xr-x'
      const date = new Date().toLocaleString()
      output += `${perms} 1 root root ${String(size).padStart(8)} ${date} ${entry}\n`
    }
    return output.trimEnd()
  }

  return entries.join('  ')
}

function handleHeadTail(cmd: string, args: string[], inc: IncidentState, lab: any): string {
  let n = 10
  const nIdx = args.indexOf('-n')
  if (nIdx >= 0) n = parseInt(args[nIdx + 1]) || n
  const file = args[args.length - 1]
  if (!file || file.startsWith('-')) return `usage: ${cmd} [-n <lines>] <file>`

  const resolved = resPath(file, lab)
  const content = getIncFile(resolved, inc, lab)
  if (content === null) return `${cmd}: ${file}: No such file or directory`

  const lines = content.split('\n')
  if (cmd === 'head') {
    return lines.slice(0, n).join('\n')
  }
  return lines.slice(-n).join('\n')
}

function handleFind(args: string[], inc: IncidentState, lab: any): string {
  const dir = args.find(a => !a.startsWith('-')) || '.'
  const resolved = resPath(dir, lab).replace(/\/+$/, '') || '/'

  const results: string[] = []
  if (inc.files) {
    for (const p of Object.keys(inc.files)) {
      if (p.startsWith(resolved)) {
        results.push(p)
      }
    }
  }
  if (lab.files) {
    for (const p of Object.keys(lab.files)) {
      if (p.startsWith(resolved) && !results.includes(p)) {
        results.push(p)
      }
    }
  }
  results.sort()
  if (results.length === 0) return `find: '${dir}': No such file or directory`
  return results.join('\n')
}

function handleDf(args: string[], inc: IncidentState): string {
  const human = args.includes('-h')
  // Calculate total size of scenario files in bytes
  let usedBytes = 0
  if (inc.files) {
    for (const content of Object.values(inc.files)) {
      usedBytes += content.length
    }
  }
  // Simulate total disk: 5GB = 5 * 1024^3
  const totalBytes = 5 * 1024 * 1024 * 1024
  // Add a base used amount (like OS + other files) so it's always near full
  const baseUsed = totalBytes - usedBytes - 1024 * 1024 // leave 1MB free if nothing stored
  const actualUsed = Math.min(totalBytes, baseUsed + usedBytes)
  const usedPct = Math.round((actualUsed / totalBytes) * 100)

  if (human) {
    function toHuman(b: number): string {
      if (b >= 1024 * 1024 * 1024) return (b / (1024 * 1024 * 1024)).toFixed(1) + 'G'
      if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(0) + 'M'
      return (b / 1024).toFixed(0) + 'K'
    }
    const avail = totalBytes - actualUsed
    return `Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1       ${toHuman(totalBytes)}  ${toHuman(actualUsed)}  ${toHuman(avail)}  ${usedPct}% /
/dev/sda2       100G   45G   55G  45% /home
tmpfs            2.0G  1.2M  2.0G   1% /run`
  }

  const avail = (totalBytes - actualUsed) / 1024
  return `Filesystem     1K-blocks    Used Available Use% Mounted on
/dev/sda1       ${Math.round(totalBytes / 1024)} ${Math.round(actualUsed / 1024)} ${Math.round(avail)}  ${usedPct}% /
/dev/sda2       104857600 47185920  55050240  45% /home`
}

function handleDu(args: string[], inc: IncidentState): string {
  const human = args.includes('-h') || args.includes('-sh') || args.includes('-s')
  const summarize = args.includes('-s') || args.includes('-sh')
  const pathArg = args.find(a => !a.startsWith('-')) || '.'

  const cwd = '/root' // default, since incident mode doesn't track cwd reliably
  const resolved = pathArg.startsWith('/') ? pathArg : cwd + '/' + pathArg

  function getDirSize(dirPath: string): number {
    let total = 0
    if (inc.files) {
      for (const [p, content] of Object.entries(inc.files)) {
        if (p === dirPath || p.startsWith(dirPath + '/')) {
          total += content.length
        }
      }
    }
    return total
  }

  const size = getDirSize(resolved)
  if (human) {
    const display = size >= 1024 * 1024 * 1024
      ? (size / (1024 * 1024 * 1024)).toFixed(1) + 'G'
      : size >= 1024 * 1024
        ? (size / (1024 * 1024)).toFixed(0) + 'M'
        : size >= 1024
          ? (size / 1024).toFixed(0) + 'K'
          : size + 'B'
    return `${display}\t${pathArg}`
  }
  return `${size}\t${pathArg}`
}

function parseSize(s: string): number {
  const match = s.match(/^(\d+(?:\.\d+)?)\s*(B|KB|MB|GB|TB)?$/i)
  if (!match) return Infinity
  const num = parseFloat(match[1])
  const unit = (match[2] || 'B').toUpperCase()
  const units: Record<string, number> = { B: 1, KB: 1024, MB: 1024 * 1024, GB: 1024 * 1024 * 1024, TB: 1024 * 1024 * 1024 * 1024 }
  return num * (units[unit] || 1)
}

export function runIncidentChecks(inc: IncidentState, checks: IncidentCheck[]): CheckResult[] {
  return checks.map(check => {
    let passed = false

    switch (check.type) {
      case 'service_active': {
        const svc = check.params.service
        passed = inc.services[svc] === 'running' || inc.services[svc] === 'active'
        break
      }
      case 'service_inactive': {
        const svc = check.params.service
        passed = inc.services[svc] === 'stopped' || inc.services[svc] === undefined
        break
      }
      case 'port_owner': {
        const port = check.params.port
        const expected = check.params.expected
        const pid = inc.ports[port]
        if (pid) {
          const proc = getProcessByPid(pid, inc)
          passed = proc?.name === expected && proc?.state !== 'dead'
        }
        break
      }
      case 'http_status': {
        const url = check.params.url || 'localhost'
        const expected = check.params.expectedCode
        const info = inc.http[url.replace(/^https?:\/\//, '').split('/')[0]] || inc.http['localhost']
        passed = info?.status === expected
        break
      }
      case 'port_listening': {
        const port = check.params.port
        const pid = inc.ports[port]
        if (pid) {
          const proc = getProcessByPid(pid, inc)
          passed = proc?.state !== 'dead'
        }
        break
      }
      case 'process_exists': {
        const name = check.params.name
        passed = inc.processes.some(p => p.name === name && p.state !== 'dead')
        break
      }
      case 'process_not_exists': {
        const name = check.params.name
        passed = !inc.processes.some(p => p.name === name && p.state !== 'dead')
        break
      }
      case 'file_content': {
        const file = check.params.file
        const contains = check.params.contains
        const content = inc.files?.[file] || ''
        passed = content.includes(contains)
        break
      }
      case 'file_not_exists': {
        const file = check.params.file
        passed = !inc.files?.[file]
        break
      }
      case 'file_size_check': {
        const file = check.params.file
        const maxSizeStr = check.params.maxSize
        const content = inc.files?.[file] || ''
        if (maxSizeStr) {
          const maxBytes = parseSize(maxSizeStr)
          passed = content.length <= maxBytes
        } else {
          passed = !!content
        }
        break
      }
      case 'port_not_listening': {
        const port = check.params.port
        passed = !inc.ports[port]
        break
      }
      case 'dns_resolvable': {
        passed = inc.services['systemd-resolved'] === 'running' || inc.services['systemd-resolve'] === 'running'
        break
      }
      case 'firewall_active': {
        passed = inc.services['ufw'] === 'active' || inc.services['fail2ban'] === 'running'
        break
      }
      case 'file_empty': {
        const file = check.params.file
        if (!file) { passed = false; break }
        const content = inc.files?.[file]
        passed = content !== undefined && content === ''
        break
      }
      case 'file_not_contains': {
        const file = check.params.file
        const notContains = check.params.notContains
        if (!file || !notContains) { passed = false; break }
        const content = inc.files?.[file] || ''
        passed = !content.includes(notContains)
        break
      }
      case 'process_mem_usage': {
        const name = check.params.name
        const maxMem = check.params.maxMem
        if (!name || maxMem === undefined) { passed = false; break }
        const proc = inc.processes.find(p => p.name === name && p.state !== 'dead')
        passed = proc !== undefined && proc.mem <= maxMem
        break
      }
      case 'http_response_time': {
        const url = check.params.url || 'localhost'
        const maxMs = check.params.maxMs
        if (maxMs === undefined) { passed = false; break }
        const info = inc.http[url.replace(/^https?:\/\//, '').split('/')[0]] || inc.http['localhost']
        const delay = info && 'delay' in info ? (info as any).delay : 0
        passed = delay <= maxMs
        break
      }
      default:
        passed = false
    }

    return {
      id: check.id,
      label: check.label,
      passed,
      score: check.score,
      earned: passed ? check.score : 0,
    }
  })
}

export function calculateQualityScore(commands: string[], inc: IncidentState, hintsUsed = 0): number {
  if (commands.length === 0) return 0

  const cmdSet = new Set(commands.map(c => c.trim().split(/\s+/)[0]))
  const hasDiag = ['journalctl','ps','netstat','ss','lsof','top','uptime','df','free'].some(c => cmdSet.has(c))
  const hasKill = cmdSet.has('kill') || cmdSet.has('fuser')
  const hasSysctl = cmdSet.has('systemctl')
  const hasCurl = cmdSet.has('curl')
  const hasCat = cmdSet.has('cat') || cmdSet.has('tail') || cmdSet.has('head')
  const usedKill9 = commands.some(c => /kill\s+-9/.test(c) || c.includes('kill -KILL'))
  const usedGraceful = commands.some(c => /^kill (?!-9)(?!-KILL)/.test(c)) || commands.some(c => c.includes('fuser -k'))

  let score = 0

  if (hasCat && cmdSet.has('journalctl')) score += 20
  if ((cmdSet.has('ps') || cmdSet.has('netstat') || cmdSet.has('ss') || cmdSet.has('lsof')) && (hasSysctl || hasKill)) score += 15
  if (usedGraceful) score += 15
  if (usedKill9) score -= 10
  if (hasCurl) score += 15
  if (hasSysctl && hasCurl) score += 10

  const irrelevant = commands.filter(c => ['ls','cd','pwd','whoami','id','echo','clear','history','date','cal'].includes(c.trim().split(/\s+/)[0]))
  score -= Math.min(irrelevant.length * 5, 30)

  // Penalty per hint: makin sering minta hint, makin rendah quality
  score -= hintsUsed * 8

  return Math.max(0, Math.min(100, score))
}
