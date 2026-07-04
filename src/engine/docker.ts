import { LabState, CommandResult, DockerContainer, DockerImage } from "./types.js"
import { parseArgs } from "./utils.js"

function generateId(): string {
  return Math.random().toString(36).substring(2, 12)
}

function formatTimestamp(): string {
  const d = new Date()
  return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "numeric", hour12: false }).replace(/,/g, "")
}

export function dockerExec(restArgs: string[], state: LabState): CommandResult {
  const subcmd = restArgs[0]
  const rest = restArgs.slice(1)

  switch (subcmd) {
    case "ps": {
      const all = rest.some((a: string) => a === "-a" || a === "--all")
      const containers = all ? state.docker.containers : state.docker.containers.filter((c: DockerContainer) => c.status === "running")
      if (containers.length === 0) return { output: "CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS   PORTS   NAMES", state }
      const header = "CONTAINER ID   IMAGE                     COMMAND                  CREATED              STATUS              PORTS                   NAMES"
      const rows = containers.map((c: DockerContainer) => {
        const id = c.id.substring(0, 12)
        const image = c.image.padEnd(24).substring(0, 24)
        const cmd = ((c.command || "").substring(0, 20) + "                   ").substring(0, 20)
        const created = c.created.padEnd(18).substring(0, 18)
        const status = c.status === "running" ? "Up 2 minutes       " : `Exited (0) ${c.created}   `
        const ports = (c.ports.join(", ") || "").padEnd(20).substring(0, 20)
        return `${id}   ${image} ${cmd} ${created} ${status} ${ports} ${c.name}`
      })
      return { output: header + "\n" + rows.join("\n"), state: { ...state } }
    }

    case "images": {
      if (state.docker.images.length === 0) return { output: "REPOSITORY   TAG       IMAGE ID   CREATED   SIZE", state }
      const header = "REPOSITORY                     TAG       IMAGE ID       CREATED             SIZE"
      const rows = state.docker.images.map((img: DockerImage) => {
        const repo = (img.repository + "                              ").substring(0, 30)
        const tag = (img.tag + "        ").substring(0, 8)
        return `${repo} ${tag} ${img.id}   ${img.created}   ${img.size}`
      })
      return { output: header + "\n" + rows.join("\n"), state: { ...state } }
    }

    case "pull": {
      const imageName = rest[0]
      if (!imageName) return { output: 'docker pull" requires exactly 1 argument.', state: { ...state } }
      const existing = state.docker.images.find((i: DockerImage) => i.repository === imageName.split(":")[0] && i.tag === (imageName.split(":")[1] || "latest"))
      if (existing) return { output: `Using default tag: latest\n${imageName}: already exists`, state: { ...state } }
      const tag = imageName.split(":")[1] || "latest"
      state.docker.images.push({
        id: generateId() + generateId(),
        repository: imageName.split(":")[0],
        tag,
        size: "125MB",
        created: formatTimestamp(),
      })
      return { output: `Using default tag: ${tag}\n${imageName.split(":")[0]}:${tag}: pulling from library/${imageName.split(":")[0]}\nDigest: sha256:${generateId()}\nStatus: Downloaded newer image for ${imageName}`, state }
    }

    case "build": {
      const tagIdx = rest.indexOf("-t")
      const tag = tagIdx >= 0 ? rest[tagIdx + 1] : "latest"
      const dockerfileIdx = rest.indexOf("-f")
      const dockerfile = dockerfileIdx >= 0 ? rest[dockerfileIdx + 1] : "Dockerfile"
      const context = rest.filter((a: string) => !a.startsWith("-"))[rest.filter((a: string) => !a.startsWith("-")).length - 1] || "."
      const imageName = tag || "latest"
      state.docker.images.push({
        id: generateId() + generateId(),
        repository: imageName.split(":")[0],
        tag: imageName.split(":")[1] || "latest",
        size: "250MB",
        created: formatTimestamp(),
      })
      return { output: `[+] Building 3.2s (12/12) FINISHED\n => [internal] load build definition from ${dockerfile}\n => transferring context: 2kB\n => [1/8] FROM node:18-alpine\n => [2/8] WORKDIR /app\n => [3/8] COPY package*.json ./\n => [4/8] RUN npm install\n => [5/8] COPY . .\n => [6/8] EXPOSE 3000\n => [7/8] RUN npm run build\n => [8/8] CMD npm start\n => exporting to image\n => naming to ${imageName}`, state }
    }

    case "run": {
      const restArgs = rest.filter((a: string) => !a.startsWith("-"))
      const flags = rest.filter((a: string) => a.startsWith("-"))
      const imageName = restArgs[0] || ""
      const cmd = restArgs.slice(1).join(" ") || "npm start"
      const detach = flags.some((f: string) => f === "-d" || f === "--detach")
      const nameIdx = flags.indexOf("--name")
      const name = nameIdx >= 0 ? flags[nameIdx + 1] : `container_${Math.random().toString(36).substring(2, 8)}`
      const portIdx = flags.indexOf("-p")
      const portFlag = portIdx >= 0 ? flags[portIdx + 1] : ""
      const ports = portFlag ? portFlag.split(",") : []
      const image = state.docker.images.find((i: DockerImage) => `${i.repository}:${i.tag}` === imageName || i.repository === imageName)
      if (!image) {
        return { output: `Unable to find image '${imageName}' locally\n${imageName}: pulling from library/${imageName.split(":")[0]}\nStatus: Downloaded newer image for ${imageName}\n\nWARNING: The requested image's platform (linux/amd64) does not match the host.`, state: { ...state } }
      }
      const container: DockerContainer = {
        id: generateId() + generateId() + generateId(),
        name,
        image: imageName,
        status: detach ? "running" : "exited",
        ports,
        command: cmd,
        created: formatTimestamp(),
      }
      state.docker.containers.push(container)
      let output = container.id.substring(0, 12) + "\n"
      if (!detach) {
        output += "Container started and exited (no -d flag)\n"
      }
      return { output, state }
    }

    case "stop": {
      const target = rest[0]
      if (!target) return { output: '"docker stop" requires at least 1 argument.', state: { ...state } }
      const container = state.docker.containers.find((c: DockerContainer) => c.id.startsWith(target) || c.name === target)
      if (!container) return { output: `Error response from daemon: No such container: ${target}`, state: { ...state } }
      container.status = "exited"
      return { output: target, state }
    }

    case "rm": {
      const targets = rest.filter((a: string) => !a.startsWith("-"))
      const force = rest.some((a: string) => a === "-f" || a === "--force")
      for (const target of targets) {
        const idx = state.docker.containers.findIndex((c: DockerContainer) => c.id.startsWith(target) || c.name === target)
        if (idx < 0) {
          if (!force) return { output: `Error: No such container: ${target}`, state: { ...state } }
          continue
        }
        if (state.docker.containers[idx].status === "running" && !force) {
          return { output: `Error response from daemon: cannot remove container ${target}: container is running. Use -f`, state: { ...state } }
        }
        state.docker.containers.splice(idx, 1)
      }
      return { output: "", state }
    }

    case "rmi": {
      const targets = rest.filter((a: string) => !a.startsWith("-"))
      for (const target of targets) {
        const idx = state.docker.images.findIndex((i: DockerImage) => `${i.repository}:${i.tag}` === target || i.id.startsWith(target))
        if (idx < 0) return { output: `Error: No such image: ${target}`, state: { ...state } }
        state.docker.images.splice(idx, 1)
      }
      return { output: "Deleted\nDeleted\n", state }
    }

    case "logs": {
      const target = rest[0]
      if (!target) return { output: '"docker logs" requires exactly 1 argument.', state: { ...state } }
      const container = state.docker.containers.find((c: DockerContainer) => c.id.startsWith(target) || c.name === target)
      if (!container) return { output: `Error: No such container: ${target}`, state: { ...state } }
      return { output: `Server started on port 3000\nListening on 0.0.0.0:3000\nConnected to database`, state: { ...state } }
    }

    case "exec": {
      const target = rest[0]
      const cmdToExec = rest.slice(1).join(" ")
      const container = state.docker.containers.find((c: DockerContainer) => c.id.startsWith(target) || c.name === target)
      if (!container) return { output: `Error: No such container: ${target}`, state: { ...state } }
      if (container.status !== "running") return { output: `Error response from daemon: Container ${target} is not running`, state: { ...state } }
      return { output: `# ${cmdToExec} executed inside ${container.name}\n(exec simulated output)`, state }
    }

    case "network": {
      const netCmd = rest[0]
      if (netCmd === "ls") {
        return { output: "NETWORK ID     NAME      DRIVER    SCOPE\n${generateId().substring(0, 12)}   bridge    bridge    local\n${generateId().substring(0, 12)}   host      host      local\n${generateId().substring(0, 12)}   none      null      local", state: { ...state } }
      }
      return { output: `docker network ${netCmd}: command not supported in simulator`, state: { ...state } }
    }

    case "volume": {
      return { output: "DRIVER    VOLUME NAME\nlocal     data_volume\nlocal     db_data", state: { ...state } }
    }

    default:
      return { output: `docker: '${subcmd}' is not a docker command.\nSee 'docker --help'`, state: { ...state } }
  }
}
