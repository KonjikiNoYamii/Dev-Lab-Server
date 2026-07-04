import { LabState, CommandResult } from "./types.js"

export function composeExec(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    return { output: `Usage:  docker-compose [OPTIONS] COMMAND

Commands:
  up        Create and start containers
  down      Stop and remove containers
  ps        List containers
  logs      View output from containers
  build     Build or rebuild services
  stop      Stop services
  start     Start services
  restart   Restart services
  pull      Pull service images`, state }
  }

  const cmd = args[0]
  const rest = args.slice(1)

  switch (cmd) {
    case "up": return composeUp(rest, state)
    case "down": return composeDown(rest, state)
    case "ps": return composePs(rest, state)
    case "logs": return composeLogs(rest, state)
    case "build": return composeBuild(rest, state)
    case "stop": return composeStop(rest, state)
    case "start": return composeStart(rest, state)
    case "restart": return composeRestart(rest, state)
    case "pull": return composePull(rest, state)
    default: return { output: `docker-compose: '${cmd}' is not a docker-compose command.`, state }
  }
}

function composeUp(args: string[], state: LabState): CommandResult {
  const detach = args.includes("-d")
  const services = args.filter(a => !a.startsWith("-") && a !== "up")

  const knownServices: Record<string, { image: string; ports: string[]; depends: string[] }> = {
    "web": { image: "node:18", ports: ["3000:3000"], depends: [] },
    "db": { image: "postgres:15", ports: ["5432:5432"], depends: [] },
    "redis": { image: "redis:7", ports: ["6379:6379"], depends: [] },
    "nginx": { image: "nginx:alpine", ports: ["80:80"], depends: ["web"] },
    "api": { image: "node:18", ports: ["8080:8080"], depends: ["db", "redis"] },
    "app": { image: "node:18", ports: ["3000:3000"], depends: ["db"] },
  }

  let targetServices = services.length > 0 ? services : Object.keys(knownServices)
  let output = ""

  // Check for docker-compose.yml
  const composePath = state.cwd + "/docker-compose.yml"
  const composeAltPath = state.cwd + "/docker-compose.yaml"
  const hasCompose = state.files[composePath] || state.files[composeAltPath]

  if (!hasCompose) {
    output = `WARNING: No docker-compose.yml found in current directory.
Using default compose file not found. Creating containers anyway...

`
  }

  for (const svc of targetServices) {
    const svcInfo = knownServices[svc]
    if (!svcInfo) {
      output += `WARNING: Service "${svc}" not defined in docker-compose.yml\n`
      continue
    }

    // Handle depends_on
    for (const dep of svcInfo.depends) {
      if (knownServices[dep] && !state.docker.containers.find(c => c.name === `${dep}_1`)) {
        state.docker.containers.push({
          id: Array.from({ length: 12 }, () => "abcdef0123456789"[Math.floor(Math.random() * 16)]).join(""),
          name: `${dep}_1`,
          image: knownServices[dep].image,
          status: "running",
          ports: knownServices[dep].ports,
          created: new Date().toISOString(),
          command: `"docker-${dep}"`,
        })
        output += `Creating ${dep}_1 ... done\n`
      }
    }

    state.docker.containers.push({
      id: Array.from({ length: 12 }, () => "abcdef0123456789"[Math.floor(Math.random() * 16)]).join(""),
      name: `${svc}_1`,
      image: svcInfo.image,
      status: "running",
      ports: svcInfo.ports,
      created: new Date().toISOString(),
      command: `"docker-${svc}"`,
    })
    output += `Creating ${svc}_1 ... done\n`
  }

  if (detach) {
    output += `\nUse 'docker-compose logs' to view output.`
  }

  return { output, state }
}

function composeDown(_args: string[], state: LabState): CommandResult {
  const composeContainers = state.docker.containers.filter(c => c.name.endsWith("_1"))
  if (composeContainers.length === 0) {
    return { output: "No compose containers found.", state }
  }

  let output = ""
  for (const c of composeContainers) {
    output += `Stopping ${c.name} ... done\n`
    output += `Removing ${c.name} ... done\n`
  }
  state.docker.containers = state.docker.containers.filter(c => !c.name.endsWith("_1"))
  output += `Removing network compose_default\n`

  return { output, state }
}

function composePs(_args: string[], state: LabState): CommandResult {
  const composeContainers = state.docker.containers.filter(c => c.name.endsWith("_1"))
  if (composeContainers.length === 0) {
    return { output: "Name   Command   State   Ports\n------------------------------------", state }
  }

  let output = "Name              Command                  State       Ports\n"
  output += "----------------------------------------------------------\n"
  for (const c of composeContainers) {
    const status = c.status === "running" ? "Up" : "Exited"
    const ports = c.ports.length > 0 ? c.ports.join(", ") : ""
    const cmd = c.command || `"${c.image.split("/").pop()}"`
    output += `${c.name.padEnd(18)} ${cmd.padEnd(24)} ${status.padEnd(11)} ${ports}\n`
  }
  return { output: output.trimEnd(), state }
}

function composeLogs(args: string[], state: LabState): CommandResult {
  const services = args.filter(a => !a.startsWith("-"))
  const t = args.includes("-f") || args.includes("--follow")

  const logData: Record<string, string[]> = {
    "web": [
      "web_1  | Server running on port 3000",
      "web_1  | GET / 200 15ms",
      "web_1  | GET /api/health 200 5ms",
    ],
    "db": [
      "db_1   | LOG: database system is ready to accept connections",
      "db_1   | LOG: listening on IPv4 address '0.0.0.0', port 5432",
    ],
    "redis": [
      "redis_1 | Ready to accept connections tcp",
      "redis_1 | Server initialized",
    ],
    "nginx": [
      "nginx_1 | 192.168.1.1 - - [15/Mar/2024:10:30:45 +0000] \"GET / HTTP/1.1\" 200 615",
    ],
  }

  let targets = services.length > 0 ? services : Object.keys(logData)
  let output = ""
  for (const svc of targets) {
    const logs = logData[svc] || [`${svc}_1 | No logs available`]
    output += logs.join("\n") + "\n"
  }
  if (t) output += "\n(Logs are streaming. Press Ctrl+C to stop.)"

  return { output: output.trimEnd(), state }
}

function composeBuild(args: string[], state: LabState): CommandResult {
  const services = args.filter(a => !a.startsWith("-"))
  const targets = services.length > 0 ? services : ["web", "db", "api"]

  let output = ""
  for (const svc of targets) {
    output += `Building ${svc}\n`
    output += `[+] Building 0.${Math.floor(Math.random() * 8) + 2}s (5/5) FINISHED\n`
    output += ` => [1/3] FROM node:18-alpine\n`
    output += ` => [2/3] COPY . .\n`
    output += ` => [3/3] RUN npm install\n`
    output += ` => exporting to image\n`
    output += ` => => naming to ${svc}:latest\n\n`
  }
  return { output: output.trimEnd(), state }
}

function composeStop(args: string[], state: LabState): CommandResult {
  const composeContainers = state.docker.containers.filter(c => c.name.endsWith("_1"))
  if (composeContainers.length === 0) return { output: "No running compose containers.", state }

  for (const c of composeContainers) {
    c.status = "exited"
  }
  return { output: composeContainers.map(c => `Stopping ${c.name} ... done`).join("\n"), state }
}

function composeStart(args: string[], state: LabState): CommandResult {
  const composeContainers = state.docker.containers.filter(c => c.name.endsWith("_1"))
  if (composeContainers.length === 0) return { output: "No compose containers found.", state }

  for (const c of composeContainers) {
    c.status = "running"
  }
  return { output: composeContainers.map(c => `Starting ${c.name} ... done`).join("\n"), state }
}

function composeRestart(args: string[], state: LabState): CommandResult {
  const composeContainers = state.docker.containers.filter(c => c.name.endsWith("_1"))
  for (const c of composeContainers) {
    c.status = "running"
  }
  return { output: composeContainers.map(c => `Restarting ${c.name} ... done`).join("\n"), state }
}

function composePull(args: string[], state: LabState): CommandResult {
  const services = args.filter(a => !a.startsWith("-"))
  const targets = services.length > 0 ? services : ["node:18-alpine", "postgres:15", "redis:7"]

  let output = ""
  for (const svc of targets) {
    output += `Pulling ${svc} ...\n`
    output += `latest: Pulling from library/${svc.split(":")[0]}\n`
    for (let i = 0; i < 3; i++) {
      output += `${Array.from({ length: 12 }, () => "abcde0123456789"[Math.floor(Math.random() * 16)]).join("")}: Downloading   25%\n`
    }
    output += `Digest: sha256:${Array.from({ length: 64 }, () => "abcde0123456789"[Math.floor(Math.random() * 16)]).join("")}\n`
    output += `Status: Downloaded newer image for ${svc}\n\n`
  }
  return { output: output.trimEnd(), state }
}
