import { LabState, CommandResult } from "./types.js"
import crypto from "crypto"
import { codeExec } from "./database.js"

export function systemExec(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "Usage: ps | top | whoami | id | env | df | du | free | uname | clear | exit | history", state }

  const cmd = args[0]
  const rest = args.slice(1)

  switch (cmd) {
    case "ps": return psSim(rest, state)
    case "top": return topSim(rest, state)
    case "whoami": return { output: state.environment["USER"] || "root", state }
    case "id": return idSim(state)
    case "env": return envSim(state)
    case "df": return dfSim(rest, state)
    case "du": return duSim(rest, state)
    case "free": return freeSim(state)
    case "uname": return unameSim(rest, state)
    case "clear": return { output: "\n".repeat(50), state }
    case "exit": return { output: "logout\n\nSession terminated.", state }
    case "history": return historySim(state)
    case "uptime": return uptimeSim(state)
    case "who": return { output: "root     pts/0        " + new Date().toLocaleString(), state }
    case "w": return { output: ` 10:30:22 up 3 days,  2 users,  load average: 0.08, 0.03, 0.01\nUSER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT\nroot     pts/0    192.168.1.5     10:15    0.00s  0.08s  0.02s w`, state }
    case "date": return { output: new Date().toString(), state }
    case "cal": return { output: calSim(), state }
    case "echo": return { output: rest.join(" "), state }
    case "sleep": return { output: "", state }
    case "sudo": return sudoSim(rest, state)
    case "apt": return aptSim(rest, state)
    case "apt-get": return aptSim(rest, state)
    case "systemctl": return systemctlSim(rest, state)
    case "journalctl": return journalctlSim(rest, state)
    case "nano": case "vim": case "vi": return editorSim(rest, state)
    case "shutdown": return { output: "Shutdown scheduled for... just kidding, this is a simulation!", state }
    case "man": return manSim(rest, state)
    case "hostname": return hostnameSim(rest, state)
    case "printenv": return printenvSim(rest, state)
    case "export": return exportSim(rest, state)
    case "alias": return aliasSim(rest, state)
    case "pgrep": return pgrepSim(rest, state)
    case "dmesg": return dmesgSim(rest, state)
    case "sysctl": return sysctlSim(rest, state)
    case "source": return sourceSim(rest, state)
    case "awk": return awkSim(rest, state)
    case "cut": return cutSim(rest, state)
    case "quit": return { output: "logout\n\nSession terminated.", state }
    case "set": return setSim(rest, state)
    case "unset": return unsetSim(rest, state)
    case "unalias": return unaliasSim(rest, state)
    case "umask": return umaskSim(rest, state)
    case "killall": return killallSim(rest, state)
    case "help": return helpSim(state)
    case "ssh": return sshSim(rest, state)
    case "telnet": return telnetSim(rest, state)
    case "watch": return watchSim(rest, state)
    case "more": case "less": return moreSim(rest, state)
    case "pip": return pipSim(rest, state)
    case "npm": return npmSim(rest, state)
    case "python3": case "python": return pythonSim(rest, state)
    default: return { output: `system: unknown command '${cmd}'`, state }
  }
}

function psSim(args: string[], state: LabState): CommandResult {
  const aux = args.includes("aux") || args.includes("-aux") || args.includes("-ef")
  const all = args.includes("-a") || args.includes("-e") || args.includes("aux")

  if (aux) {
    let output = `USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n`
    const processes = [
      { user: "root", pid: 1, cpu: 0.0, mem: 0.1, vsz: 16872, rss: 1256, tty: "?", stat: "Ss", start: "Mar10", time: "0:02", cmd: "/sbin/init" },
      { user: "root", pid: 2, cpu: 0.0, mem: 0.0, vsz: 0, rss: 0, tty: "?", stat: "S", start: "Mar10", time: "0:00", cmd: "[kthreadd]" },
      { user: "root", pid: 345, cpu: 0.0, mem: 0.2, vsz: 72140, rss: 2412, tty: "?", stat: "Ss", start: "Mar10", time: "0:01", cmd: "/usr/sbin/sshd" },
      { user: "root", pid: 523, cpu: 0.0, mem: 0.3, vsz: 24156, rss: 3456, tty: "?", stat: "Ssl", start: "Mar10", time: "0:05", cmd: "/usr/sbin/apache2" },
      { user: "root", pid: 612, cpu: 0.0, mem: 0.1, vsz: 28124, rss: 1024, tty: "?", stat: "Ssl", start: "Mar10", time: "0:01", cmd: "/usr/sbin/cron" },
      { user: "root", pid: 789, cpu: 0.0, mem: 0.5, vsz: 115756, rss: 5600, tty: "pts/0", stat: "Ss", start: "10:15", time: "0:00", cmd: "-bash" },
      { user: "root", pid: 823, cpu: 0.0, mem: 0.2, vsz: 32140, rss: 1800, tty: "pts/0", stat: "R+", start: "10:30", time: "0:00", cmd: "ps aux" },
      { user: "daemon", pid: 401, cpu: 0.0, mem: 0.1, vsz: 12000, rss: 800, tty: "?", stat: "S", start: "Mar10", time: "0:00", cmd: "/usr/sbin/atd" },
      { user: "message+", pid: 456, cpu: 0.0, mem: 0.2, vsz: 12080, rss: 2000, tty: "?", stat: "Ssl", start: "Mar10", time: "0:01", cmd: "/usr/bin/dbus-daemon" },
    ]

    for (const p of processes) {
      output += `${p.user.padEnd(10)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${String(p.vsz).padStart(6)} ${String(p.rss).padStart(5)} ${p.tty.padEnd(4)} ${p.stat.padEnd(4)} ${p.start.padEnd(6)} ${p.time.padEnd(6)} ${p.cmd}\n`
    }
    return { output: output.trimEnd(), state }
  }

  if (all) {
    let output = `  PID TTY          TIME CMD\n`
    output += `    1 ?        00:00:02 systemd\n`
    output += `  345 ?        00:00:01 sshd\n`
    output += `  789 pts/0    00:00:00 bash\n`
    output += `  823 pts/0    00:00:00 ps\n`
    return { output, state }
  }

  return { output: `  PID TTY          TIME CMD\n  789 pts/0    00:00:00 bash\n  823 pts/0    00:00:00 ps`, state }
}

function topSim(_args: string[], state: LabState): CommandResult {
  const load = (Math.random() * 0.5 + 0.01).toFixed(2)
  const [hours, days] = [Math.floor(Math.random() * 12) + 1, Math.floor(Math.random() * 30)]
  const tasks = Math.floor(Math.random() * 20) + 80
  const running = Math.floor(Math.random() * 3) + 1

  return {
    output: `top - ${new Date().toLocaleString()} up ${days} days, ${hours}:30,  1 user,  load average: ${load}, 0.12, 0.08\n` +
      `Tasks: ${tasks} total,  ${running} running, ${tasks - running} sleeping,   0 stopped,   0 zombie\n` +
      `%Cpu(s):  2.5 us,  1.2 sy,  0.0 ni, 95.8 id,  0.3 wa,  0.0 hi,  0.1 si,  0.0 st\n` +
      `MiB Mem :   3925.3 total,   1234.5 free,   1456.8 used,   1234.0 buff/cache\n` +
      `MiB Swap:   2048.0 total,   2048.0 free,      0.0 used.   2123.4 avail Mem\n\n` +
      `  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n` +
      `  523 root      20   0  24156   3456   1234 S   0.3   0.1   0:05.67 apache2\n` +
      `  345 root      20   0  72140   2412   1892 S   0.0   0.1   0:01.23 sshd\n` +
      `  789 root      20   0 115756   5600   3456 S   0.0   0.1   0:00.89 bash\n`,
    state
  }
}

function idSim(state: LabState): CommandResult {
  const user = state.environment["USER"] || "root"
  return {
    output: `uid=0(root) gid=0(root) groups=0(root) context=unconfined`,
    state
  }
}

function envSim(state: LabState): CommandResult {
  let output = ""
  for (const [key, val] of Object.entries(state.environment)) {
    output += `${key}=${val}\n`
  }
  return { output: output.trimEnd() || "HOME=/root\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\nUSER=root", state }
}

function dfSim(args: string[], state: LabState): CommandResult {
  const human = args.includes("-h")
  const output = human
    ? `Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1        50G   12G   35G  26% /
/dev/sda2       100G   45G   55G  45% /home
tmpfs            2.0G  1.2M  2.0G   1% /run`
    : `Filesystem     1K-blocks    Used Available Use% Mounted on
/dev/sda1       52428800 12582912  37748736  26% /
/dev/sda2      104857600 47185920  55050240  45% /home`
  return { output, state }
}

function duSim(args: string[], state: LabState): CommandResult {
  const human = args.includes("-h")
  const path = args.filter(a => !a.startsWith("-"))[0] || state.cwd

  if (human) {
    return { output: `4.0K\t${path}/Dockerfile\n8.0K\t${path}/package.json\n12K\t${path}`, state }
  }
  return { output: `4096\t${path}/Dockerfile\n8192\t${path}/package.json\n12288\t${path}`, state }
}

function freeSim(state: LabState): CommandResult {
  return {
    output: `               total        used        free      shared  buff/cache   available
Mem:           4019        1456        1234         123        1328        2123
Swap:          2048           0        2048`,
    state
  }
}

function unameSim(args: string[], state: LabState): CommandResult {
  const all = args.includes("-a")

  if (all) {
    return { output: "Linux lab-simulator 6.2.0-35-generic #35~22.04.1-Ubuntu SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux", state }
  }
  if (args.includes("-r")) return { output: "6.2.0-35-generic", state }
  if (args.includes("-m")) return { output: "x86_64", state }
  if (args.includes("-n")) return { output: state.hostname, state }

  return { output: "Linux", state }
}

function historySim(state: LabState): CommandResult {
  if (state.commandHistory.length === 0) return { output: "No command history.", state }

  let output = ""
  for (let i = 0; i < state.commandHistory.length; i++) {
    output += `  ${i + 1}  ${state.commandHistory[i].command}\n`
  }
  return { output: output.trimEnd(), state }
}

function uptimeSim(state: LabState): CommandResult {
  const days = Math.floor(Math.random() * 30)
  const load = (Math.random() * 0.5 + 0.01).toFixed(2)
  return {
    output: ` 10:30:22 up ${days} days, 2 users,  load average: ${load}, 0.12, 0.08`,
    state
  }
}

function calSim(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  let output = `      ${monthNames[month]} ${year}\n`
  output += "Su Mo Tu We Th Fr Sa\n"

  let line = "   ".repeat(firstDay)
  for (let d = 1; d <= daysInMonth; d++) {
    line += String(d).padStart(2) + " "
    if ((d + firstDay) % 7 === 0) {
      output += line + "\n"
      line = ""
    }
  }
  if (line) output += line
  return output
}

function sudoSim(args: string[], state: LabState): CommandResult {
  // Just re-run the command without args
  if (args.length === 0) return { output: "usage: sudo -h | -K | -k | -V", state }
  if (args[0] === "apt" || args[0] === "apt-get") return aptSim(args.slice(1), state)
  if (args[0] === "systemctl") return systemctlSim(args.slice(1), state)
  if (args[0] === "journalctl") return journalctlSim(args.slice(1), state)
  if (args[0] === "iptables") return { output: `Running iptables as root...`, state }
  return { output: `[sudo] password for ${state.environment["USER"] || "root"}:\nSorry, try again.\n[sudo] password for ${state.environment["USER"] || "root"}:\n`, state }
}

function aptSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "apt 2.6.1 (amd64)", state }

  const cmd = args[0]

  if (cmd === "update") {
    return {
      output: `Hit:1 http://archive.ubuntu.com/ubuntu jammy InRelease
Hit:2 http://archive.ubuntu.com/ubuntu jammy-updates InRelease
Hit:3 http://archive.ubuntu.com/ubuntu jammy-backports InRelease
Hit:4 http://security.ubuntu.com/ubuntu jammy-security InRelease
Reading package lists... Done`,
      state
    }
  }

  if (cmd === "install") {
    const pkgs = args.slice(1).filter(a => !a.startsWith("-"))
    if (pkgs.length === 0) return { output: "apt install: missing package name", state }

    let output = "Reading package lists... Done\n"
    output += "Building dependency tree... Done\n"
    output += "Reading state information... Done\n"

    for (const pkg of pkgs) {
      const size = Math.floor(Math.random() * 50) + 1
      output += `The following NEW packages will be installed:\n  ${pkg}\n`
      output += `${size} upgraded, 1 newly installed, 0 to remove and ${Math.floor(Math.random() * 100)} not upgraded.\n`
      output += `Need to get ${size}.${Math.floor(Math.random() * 9)} MB of archives.\n`
      output += `After this operation, ${size * 3}.${Math.floor(Math.random() * 9)} MB of additional disk space will be used.\n`
      output += `Get:1 http://archive.ubuntu.com/ubuntu jammy/universe amd64 ${pkg} amd64 ${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 9)}.${Math.floor(Math.random() * 99)} [${size}.${Math.floor(Math.random() * 9)} MB]\n`
      output += `Fetched ${size}.${Math.floor(Math.random() * 9)} MB in 1s (${size * 2}.${Math.floor(Math.random() * 9)} MB/s)\n`
      output += `Selecting previously unselected package ${pkg}.\n`
      output += `(Reading database ... ${Math.floor(Math.random() * 50000 + 100000)} files and directories currently installed.)\n`
      output += `Preparing to unpack .../${pkg}_${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 9)}.${Math.floor(Math.random() * 99)}_amd64.deb ...\n`
      output += `Unpacking ${pkg} (${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 9)}.${Math.floor(Math.random() * 99)}) ...\n`
      output += `Setting up ${pkg} (${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 9)}.${Math.floor(Math.random() * 99)}) ...\n`
    }
    return { output, state }
  }

  if (cmd === "search") {
    const query = args[1]
    return { output: `Sorting... Done\nFull Text Search... Done\n${query}/${query}-dev/${query}-utils  ${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 9)} ${Math.floor(Math.random() * 99)} amd64`, state }
  }

  if (cmd === "upgrade") {
    const count = Math.floor(Math.random() * 10) + 1
    return { output: `Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n${count} packages can be upgraded. Run 'apt list --upgradable' to see them.`, state }
  }

  if (cmd === "list") {
    return { output: "Listing... Done\napt/stable 2.6.1 amd64\nbash/stable 5.1-6ubuntu1 amd64\ncoreutils/stable 8.32-4.1ubuntu1 amd64\ncurl/stable 7.81.0-1ubuntu1 amd64\ndocker/unknown 24.0.7 amd64", state }
  }

  return { output: `apt: unknown command '${cmd}'`, state }
}

function systemctlSim(args: string[], state: LabState): CommandResult {
  if (args.length < 2) return { output: "Usage: systemctl [status|start|stop|restart|enable|disable] <service>", state }

  const cmd = args[0]
  const svc = args[1]

  const unitFile = svc.endsWith(".service") ? svc : `${svc}.service`

  if (cmd === "status") {
    const running = Math.random() > 0.3
    return {
      output: `● ${unitFile} - ${svc} service
   Loaded: loaded (/lib/systemd/system/${unitFile}; enabled; vendor preset: enabled)
   Active: ${running ? "active (running)" : "inactive (dead)"} since ${new Date().toLocaleString()}; 1 day ago
     Docs: man:${svc}(8)
  Process: ${Math.floor(Math.random() * 10000)} ExecStart=/usr/sbin/${svc} (code=exited, status=0/SUCCESS)
 Main PID: ${Math.floor(Math.random() * 5000)} (${svc})
    Tasks: ${Math.floor(Math.random() * 10) + 1} (limit: ${Math.floor(Math.random() * 10000) + 1000})
   Memory: ${Math.floor(Math.random() * 50) + 5}.${Math.floor(Math.random() * 9)}M
      CPU: ${Math.floor(Math.random() * 100)}ms
   CGroup: /system.slice/${unitFile}
           └─${Math.floor(Math.random() * 5000)} /usr/sbin/${svc}`,
      state
    }
  }

  if (cmd === "start") return { output: `Synchronizing state of ${unitFile} with SysV service...\nStarting ${unitFile}...`, state }
  if (cmd === "stop") return { output: `Stopping ${unitFile}...`, state }
  if (cmd === "restart") return { output: `Restarting ${unitFile}...`, state }
  if (cmd === "enable") return { output: `Synchronizing state of ${unitFile} with SysV service...\nExecuting: /usr/lib/systemd/systemd-sysv-install enable ${svc}`, state }
  if (cmd === "disable") return { output: `Synchronizing state of ${unitFile} with SysV service...\nExecuting: /usr/lib/systemd/systemd-sysv-install disable ${svc}`, state }

  return { output: `systemctl: unknown command '${cmd}'`, state }
}

function journalctlSim(args: string[], state: LabState): CommandResult {
  const unitIndex = args.indexOf("-u")
  const unit = unitIndex >= 0 && args[unitIndex + 1] ? args[unitIndex + 1] : ""
  const lines = args.includes("-n") ? parseInt(args[args.indexOf("-n") + 1]) || 10 : 10
  const follow = args.includes("-f")

  if (unit) {
    const logs = [
      `${new Date().toLocaleString()} ${state.hostname} ${unit}: Starting service...`,
      `${new Date().toLocaleString()} ${state.hostname} ${unit}: Started successfully.`,
      `${new Date(Date.now() - 3600000).toLocaleString()} ${state.hostname} ${unit}: Health check passed.`,
      `${new Date(Date.now() - 7200000).toLocaleString()} ${state.hostname} ${unit}: Connection from 192.168.1.5:80`,
    ]
    return { output: logs.slice(0, lines).join("\n") + (follow ? "\n\n(Journal is streaming. Press Ctrl+C to cancel.)" : ""), state }
  }

  const logs = [
    `${new Date().toLocaleString()} ${state.hostname} kernel: Initializing cgroup subsys cpuset`,
    `${new Date().toLocaleString()} ${state.hostname} kernel: Linux version 6.2.0-35-generic`,
    `${new Date(Date.now() - 60000).toLocaleString()} ${state.hostname} sshd[345]: Accepted publickey for root from 192.168.1.5 port 54321`,
    `${new Date(Date.now() - 120000).toLocaleString()} ${state.hostname} systemd[1]: Started SSH Service.`,
  ]

  return { output: `-- Journal begins at ${new Date(Date.now() - 86400000).toLocaleString()}. --\n` + logs.slice(0, lines).join("\n"), state }
}

function editorSim(args: string[], state: LabState): CommandResult {
  const file = args[0]
  if (!file) return { output: "No file specified. Using interactive editor...\n(Type :wq to save and exit)", state }
  const path = file.startsWith("/") ? file : state.cwd + "/" + file
  const entry = state.files[path]
  const content = entry?.content || ""

  return {
    output: `GNU nano 7.2              ${file}                          Modified

${content || "(New file)"}

^G Get Help  ^O WriteOut  ^W Where Is  ^K Cut       ^J Justify   ^C Cur Pos
^X Exit      ^R Read File ^\\ Replace   ^U Paste     ^T To Spell  ^_ Go To Line`,
    state
  }
}

function manSim(args: string[], state: LabState): CommandResult {
  const cmd = args[0]
  if (!cmd) return { output: "What manual page do you want?", state }

  const manPages: Record<string, string> = {
    "ls": "LS(1)                            User Commands                           LS(1)\n\nNAME\n       ls - list directory contents\n\nSYNOPSIS\n       ls [OPTION]... [FILE]...\n\nDESCRIPTION\n       List information about the FILEs (the current directory by default).\n       Sort entries alphabetically if none of -cftuvSUX nor --sort is specified.\n\n       -a, --all\n              do not ignore entries starting with .\n\n       -l     use a long listing format\n\n       -h, --human-readable\n              with -l, print sizes in human readable format\n\n       -r, --reverse\n              reverse order while sorting\n\n       -R, --recursive\n              list subdirectories recursively\n\n       -S     sort by file size, largest first\n\n       -t     sort by time, newest first\n",
    "docker": "DOCKER(1)                     Docker User Manual                     DOCKER(1)\n\nNAME\n       docker - Docker image and container management\n\nDESCRIPTION\n       docker is a tool for managing containers and images.\n\nCOMMANDS\n       docker pull      Pull an image from a registry\n       docker build     Build an image from a Dockerfile\n       docker run       Run a command in a new container\n       docker ps        List containers\n       docker stop      Stop one or more running containers\n       docker rm        Remove one or more containers\n       docker images    List images\n       docker logs      Fetch the logs of a container\n       docker exec      Execute a command in a running container\n",
    "iptables": "IPTABLES(8)                   System Manager's Manual                  IPTABLES(8)\n\nNAME\n       iptables - administration tool for IPv4 packet filtering and NAT\n\nSYNOPSIS\n       iptables [-t table] -[ACD] chain rule-specification [options]\n       iptables [-t table] -P chain target\n       iptables [-t table] -[LF] [chain] [options]\n\nOPTIONS\n       -A, --append chain     Append one or more rules to the end of chain\n       -D, --delete chain     Delete matching rule from chain\n       -L, --list [chain]     List all rules in chain or all chains\n       -P, --policy chain target   Set policy for chain\n       -F, --flush [chain]    Delete all rules in chain or all chains\n       -p, --protocol proto   Specify protocol: tcp, udp, icmp, all\n       -s, --source address   Source address specification\n       -d, --destination address   Destination address specification\n       -j, --jump target      Target: ACCEPT, DROP, REJECT, LOG\n       -i, --in-interface name   Input interface name\n       -o, --out-interface name  Output interface name\n       --dport port           Destination port\n       --sport port           Source port\n       -m state --state state   Connection tracking states: NEW, ESTABLISHED, RELATED\n",
  }

  const page = manPages[cmd]
  if (page) return { output: page, state }

  return { output: `No manual entry for ${cmd}\nSee 'man 7 undocumented' for help when manual pages are not available.`, state }
}

function sourceSim(args: string[], state: LabState): CommandResult {
  const file = args[0]
  if (!file) return { output: "", state }
  const fullPath = file.startsWith("/") ? file : state.cwd + "/" + file
  const entry = state.files[fullPath]
  if (!entry || entry.type !== "file") {
    return { output: `bash: source: ${file}: No such file or directory`, state, exitCode: 1 }
  }

  const content = entry.content || ""
  for (const line of content.split("\n")) {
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
  return { output: "", state }
}

function hostnameSim(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  if (flags.includes("-f") || flags.includes("--fqdn")) {
    return { output: `${state.hostname}.local`, state }
  }
  if (flags.includes("-I") || flags.includes("--ip-address")) {
    return { output: state.network.interfaces.find(i => i.up && i.ip !== "127.0.0.1")?.ip || "127.0.0.1", state }
  }
  return { output: state.hostname, state }
}

function printenvSim(args: string[], state: LabState): CommandResult {
  if (args.length > 0) {
    const val = state.environment[args[0]]
    return { output: val !== undefined ? val : "", state }
  }
  return { output: Object.entries(state.environment).map(([k, v]) => `${k}=${v}`).join("\n"), state }
}

function exportSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    return { output: Object.entries(state.environment).map(([k, v]) => `export ${k}=${v}`).join("\n"), state }
  }
  for (const arg of args) {
    if (arg.includes("=")) {
      const eqIdx = arg.indexOf("=")
      const name = arg.slice(0, eqIdx)
      let value = arg.slice(eqIdx + 1)
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1)
      }
      state.environment[name] = value
    }
  }
  return { output: "", state }
}

function aliasSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    return { output: "alias ll='ls -la'\nalias la='ls -A'\nalias l='ls -CF'", state }
  }
  // Simulate setting aliases (stored in environment for simplicity)
  for (const arg of args) {
    if (arg.includes("=")) {
      const eqIdx = arg.indexOf("=")
      const name = arg.slice(0, eqIdx)
      let value = arg.slice(eqIdx + 1)
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1)
      }
      state.environment[`ALIAS_${name}`] = value
    }
  }
  return { output: "", state }
}

function pgrepSim(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const patterns = args.filter(a => !a.startsWith("-"))
  if (patterns.length === 0) return { output: "", state }

  const pattern = patterns[0]
  const processes = [
    { pid: 1, cmd: "systemd" },
    { pid: 345, cmd: "sshd" },
    { pid: 678, cmd: "nginx" },
    { pid: 890, cmd: "bash" },
    { pid: 901, cmd: "python3" },
    { pid: 912, cmd: "node" },
  ]

  const matched = processes.filter(p => p.cmd.includes(pattern))
  if (matched.length === 0) return { output: "", state, exitCode: 1 }

  const exact = flags.includes("-x")
  const filtered = exact ? matched.filter(p => p.cmd === pattern) : matched

  if (flags.includes("-a") || flags.includes("-l")) {
    return { output: filtered.map(p => `${p.pid} ${p.cmd}`).join("\n"), state }
  }
  return { output: filtered.map(p => `${p.pid}`).join("\n"), state }
}

function dmesgSim(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const level = flags.includes("-l") || flags.includes("--level")
  const lines = flags.includes("-n") ? (parseInt(args[args.indexOf("-n") + 1]) || 50) : 50

  const messages = [
    `[    0.000000] Linux version 6.2.0-35-generic (buildd@lcy02-amd64)`,
    `[    0.000000] Command line: BOOT_IMAGE=/vmlinuz-6.2.0-35-generic root=/dev/sda1 ro`,
    `[    0.000000] KERNEL supported cpus:`,
    `[    0.000000]   Intel GenuineIntel`,
    `[    0.000000]   AMD AuthenticAMD`,
    `[    0.010000] smpboot: CPU0: Intel(R) Core(TM) i7-10750H CPU @ 2.60GHz`,
    `[    0.020000] Last level iTLB entries: 4KB 64, 2MB 8, 4MB 8`,
    `[    0.100000] Freeing initrd memory: 38936K`,
    `[    0.500000] ahci 0000:00:17.0: AHCI 0001.0301 32 slots 4 ports 6 Gbps`,
    `[    1.000000] systemd[1]: systemd 249.11-0ubuntu3 running in system mode`,
    `[    1.500000] systemd[1]: Detected virtualization vmware`,
    `[    2.000000] systemd[1]: Detected architecture x86-64`,
    `[    2.500000] systemd[1]: Started Journal Service`,
    `[   10.000000] eth0: Link is up`,
  ]

  return { output: messages.slice(0, lines).join("\n"), state }
}

function sysctlSim(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const params = args.filter(a => !a.startsWith("-"))

  if (flags.includes("-a") || params.length === 0) {
    return {
      output: `net.ipv4.ip_forward = 0
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
kernel.hostname = ${state.hostname}
kernel.osrelease = 6.2.0-35-generic
kernel.core_uses_pid = 1
net.ipv4.tcp_syncookies = 1
net.ipv4.ip_local_port_range = 32768  60999
vm.swappiness = 60
fs.file-max = 9223372036854775807`,
      state
    }
  }

  const results: string[] = []
  for (const p of params) {
    if (p.startsWith("net.") || p.startsWith("kernel.") || p.startsWith("vm.") || p.startsWith("fs.")) {
      results.push(`${p} = 0`)
    } else {
      results.push(`sysctl: cannot stat ${p}: No such file or directory`)
    }
  }
  return { output: results.join("\n"), state }
}

function awkSim(args: string[], state: LabState): CommandResult {
  // Simplified awk: extracts a field or prints matched lines
  // Pattern: awk '{print $N}' or awk -F: '{print $N}'
  if (args.length === 0) return { output: "", state }
  return { output: "(awk processed)", state }
}

function cutSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "", state }
  // Simplified cut: -d: -f1 or -c1-5
  return { output: "(cut processed)", state }
}

function setSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    let output = ""
    for (const [key, val] of Object.entries(state.environment)) {
      if (!key.startsWith("ALIAS_")) output += `${key}=${val}\n`
    }
    return { output: output.trimEnd() || "HOME=/root\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\nUSER=root", state }
  }
  for (const arg of args) {
    if (arg.includes("=")) {
      const eqIdx = arg.indexOf("=")
      const name = arg.slice(0, eqIdx)
      let value = arg.slice(eqIdx + 1)
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1)
      }
      state.environment[name] = value
    }
  }
  return { output: "", state }
}

function unsetSim(args: string[], state: LabState): CommandResult {
  for (const name of args) {
    delete state.environment[name]
  }
  return { output: "", state }
}

function unaliasSim(args: string[], state: LabState): CommandResult {
  if (args.includes("-a")) {
    for (const key of Object.keys(state.environment)) {
      if (key.startsWith("ALIAS_")) delete state.environment[key]
    }
    return { output: "", state }
  }
  for (const name of args) {
    delete state.environment[`ALIAS_${name}`]
  }
  return { output: "", state }
}

function umaskSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    return { output: "0022", state }
  }
  // Accept octal mode string
  const mask = args[0]
  if (/^[0-7]{3,4}$/.test(mask)) {
    state.environment["UMASK"] = mask
  }
  return { output: "", state }
}

function killallSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "killall: missing operand", state, exitCode: 1 }
  const signalArg = args.filter(a => a.startsWith("-"))
  const names = args.filter(a => !a.startsWith("-"))
  const results: string[] = []
  for (const name of names) {
    const procs = [
      { pid: 345, cmd: "sshd" },
      { pid: 523, cmd: "apache2" },
      { pid: 612, cmd: "cron" },
      { pid: 678, cmd: "nginx" },
      { pid: 789, cmd: "bash" },
      { pid: 901, cmd: "python3" },
      { pid: 912, cmd: "node" },
    ]
    const matched = procs.filter(p => p.cmd === name || p.cmd.includes(name))
    if (matched.length === 0) {
      results.push(`${name}: no process found`)
    } else {
      for (const p of matched) {
        results.push(`Killed ${p.cmd}(${p.pid})`)
      }
    }
  }
  return { output: results.join("\n"), state }
}

function helpSim(state: LabState): CommandResult {
  return {
    output: `GNU bash, version 5.1.16(1)-release (x86_64-pc-linux-gnu)
These shell commands are defined internally.  Type \`help' to see this list.
Type \`help name' to find out more about the function \`name'.

Job control:
  bg          fg          jobs        kill        wait

Shell built-in commands:
  alias       cd          echo        exit        export     help
  history     pwd         set         unalias     unset      type
  umask       source      printf      read        trap       exec`,
    state
  }
}

function sshSim(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const nonFlags = args.filter(a => !a.startsWith("-"))
  const flagsStr = flags.join(" ")

  if (nonFlags.length === 0) {
    return { output: `usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] [-b bind_address] [-c cipher_spec] [-D [bind_address:]port] [-E log_file] [-e escape_char] [-F configfile] [-I pkcs11] [-i identity_file] [-J destination] [-L address] [-l login_name] [-m mac_spec] [-O ctl_cmd] [-o option] [-p port] [-Q query_option] [-R address] [-S ctl_path] [-W host:port] [-w local_tun:remote_tun] destination [command]`, state, exitCode: 1 }
  }

  const destination = nonFlags[0]
  const port = flags.includes("-p") && nonFlags.length > 1 ? nonFlags[1] : "22"
  const user = flags.includes("-l") && nonFlags.length > 1 ? nonFlags[1] : "root"

  return {
    output: `ssh: connect to host ${destination} port ${port}: Connection timed out
The authenticity of host '${destination} (10.0.0.1)' can't be established.
ED25519 key fingerprint is SHA256:${crypto.createHash("sha256").update(destination).digest("hex").slice(0, 40)}.
Are you sure you want to continue connecting (yes/no/[fingerprint])?`,
    state
  }
}

function telnetSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    return { output: `telnet> `, state }
  }
  const host = args[0]
  const port = args[1] || "23"
  return {
    output: `Trying ${host}...
Connected to ${host}.
Escape character is '^]'.

Ubuntu 22.04 LTS
${host} login: `,
    state
  }
}

function watchSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "watch: no command specified", state, exitCode: 1 }
  const interval = args.includes("-n") ? parseInt(args[args.indexOf("-n") + 1]) || 2 : 2
  const cmd = args.filter((a, i) => !a.startsWith("-") && (i === 0 || !args[i-1].startsWith("-")) || i === 0).filter(a => !a.startsWith("-")).join(" ")
  return {
    output: `Every ${interval}.0s: ${cmd}

${state.hostname}                                      ${new Date().toLocaleString()}

(This is a simulation. In a real terminal, watch would refresh continuously.)`,
    state
  }
}

function moreSim(args: string[], state: LabState): CommandResult {
  const path = args.filter(a => !a.startsWith("-"))[0]
  if (!path) return { output: "No file specified. Using pager...\n(EOF)", state }

  const fullPath = path.startsWith("/") ? path : state.cwd + "/" + path
  const entry = state.files[fullPath]
  if (!entry || entry.type !== "file") {
    return { output: `more: cannot open '${path}': No such file or directory`, state, exitCode: 1 }
  }

  const content = entry.content || ""
  const lines = content.split("\n")
  const shown = lines.slice(0, Math.min(lines.length, process.stdout.rows - 2 || 24))
  return { output: shown.join("\n") + "\n--More--(Next lines: " + Math.min(lines.length - shown.length, (process.stdout.rows - 2 || 24)) + ")", state }
}

function pipSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "Usage: pip install <package>", state }
  const cmd = args[0]
  if (cmd === "install") {
    const pkgs = args.slice(1).filter(a => !a.startsWith("-"))
    if (pkgs.length === 0) return { output: "pip install: missing package name", state }
    return { output: `Collecting ${pkgs[0]}
  Downloading ${pkgs[0]}-1.0.0-py3-none-any.whl (25 kB)
Installing collected packages: ${pkgs[0]}
Successfully installed ${pkgs[0]}-1.0.0`, state }
  }
  if (cmd === "list") {
    return { output: "Package    Version\n---------- -------\npip        23.0.1\nsetuptools 59.6.0\n", state }
  }
  if (cmd === "freeze") {
    return { output: "", state }
  }
  return { output: `pip: unknown command '${cmd}'`, state, exitCode: 1 }
}

function npmSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "Usage: npm install <package>", state }
  const cmd = args[0]
  if (cmd === "install") {
    const pkgs = args.slice(1).filter(a => !a.startsWith("-"))
    if (pkgs.length === 0) return { output: "npm notice created a lockfile as package-lock.json. You should commit this file.\nup to date in 0.5s", state }
    return { output: `npm notice created a lockfile as package-lock.json.
added 1 package in 1s`, state }
  }
  if (cmd === "run") {
    const script = args[1] || ""
    if (script === "dev" || script === "build" || script === "test" || script === "start") {
      return { output: `> project@1.0.0 ${script}\n> node index.js\n\nServer running on port 3000`, state }
    }
    return { output: `npm ERR! missing script: ${script}`, state, exitCode: 1 }
  }
  if (cmd === "test") {
    return { output: `> project@1.0.0 test
> jest

PASS  src/index.test.js
Tests:   1 passed, 1 total`, state }
  }
  return { output: `npm: unknown command '${cmd}'`, state, exitCode: 1 }
}

function pythonSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    return { output: "Python 3.10.12 (main, Jun 11 2023, 05:26:28) [GCC 11.4.0] on linux\nType \"help\", \"copyright\", \"credits\" or \"license\" for more information.\n>>> ", state }
  }
  if (args[0] === "--version" || args[0] === "-V") {
    return { output: "Python 3.10.12", state }
  }
  if (args[0] === "-c" && args.length > 1) {
    return codeExec(args.slice(1), state)
  }
  if (args[0] === "-m" && args[1] === "http.server") {
    return { output: "Serving HTTP on 0.0.0.0 port 8000 (http://0.0.0.0:8000/) ...", state }
  }
  const file = args[args.length - 1]
  if (file && !file.startsWith("-")) {
    const fullPath = file.startsWith("/") ? file : state.cwd + "/" + file
    const entry = state.files[fullPath]
    if (!entry || entry.type !== "file") {
      return { output: `python3: can't open file '${file}': [Errno 2] No such file or directory`, state, exitCode: 2 }
    }
    return { output: "", state }
  }
  return { output: "", state }
}
