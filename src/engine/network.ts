import { LabState, CommandResult } from "./types.js"

export function networkExec(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "Usage: ping | curl | nslookup | dig | traceroute | host", state }

  const cmd = args[0]
  const rest = args.slice(1)

  switch (cmd) {
    case "ping": return pingSim(rest, state)
    case "ping6": return pingSim(rest, state)
    case "curl": return curlSim(rest, state)
    case "nslookup": return nslookupSim(rest, state)
    case "dig": return digSim(rest, state)
    case "traceroute": return tracerouteSim(rest, state)
    case "tracert": return tracerouteSim(rest, state)
    case "host": return hostSim(rest, state)
    case "wget": return wgetSim(rest, state)
    case "ip": return ipSim(rest, state)
    case "ifconfig": return ifconfigSim(rest, state)
    case "ss": return ssSim(rest, state)
    case "netstat": return ssSim(rest, state)
    case "arp": return arpSim(rest, state)
    default: return { output: `network: unknown command '${cmd}'`, state }
  }
}

function resolveHost(target: string, state: LabState): string {
  if (state.network.hosts[target]) return state.network.hosts[target]
  if (target.match(/^\d+\.\d+\.\d+\.\d+$/)) return target
  const knownIPs: Record<string, string> = {
    "localhost": "127.0.0.1",
    "google.com": "142.250.64.78",
    "github.com": "140.82.121.3",
    "example.com": "93.184.216.34",
    "nginx.org": "95.217.27.42",
    "docker.io": "52.55.55.55",
    "registry-1.docker.io": "52.55.55.55",
    "my-server": "192.168.1.10",
    "db-server": "192.168.1.20",
    "api-server": "10.0.0.5",
    "web-server": "10.0.0.6",
  }
  return knownIPs[target] || `203.0.113.${Math.floor(Math.random() * 254) + 1}`
}

function pingSim(args: string[], state: LabState): CommandResult {
  const flags = args.filter(a => a.startsWith("-"))
  const targets = args.filter(a => !a.startsWith("-"))

  if (targets.length === 0) return { output: "ping: missing host operand", state }

  const target = targets[0]
  const ip = resolveHost(target, state)

  const countFlag = flags.indexOf("-c")
  const count = countFlag >= 0 && flags[countFlag + 1] ? parseInt(flags[countFlag + 1]) : (args.includes("-c") && args[args.indexOf("-c") + 1] ? parseInt(args[args.indexOf("-c") + 1]) : 4)

  if (ip === "127.0.0.1" || target === "localhost") {
    let output = `PING ${target} (127.0.0.1) 56(84) bytes of data.\n`
    for (let i = 1; i <= Math.min(count, 4); i++) {
      output += `64 bytes from 127.0.0.1: icmp_seq=${i} ttl=64 time=0.0${Math.floor(Math.random() * 9) + 1}ms\n`
    }
    output += `\n--- ${target} ping statistics ---\n`
    output += `${Math.min(count, 4)} packets transmitted, ${Math.min(count, 4)} received, 0% packet loss, time ${Math.floor(Math.random() * 100) + 50}ms`
    return { output, state }
  }

  // Check iptables - does it block ICMP?
  const icmpBlocked = state.network.iptables.rules.some(
    r => r.protocol === "icmp" && r.target === "DROP" && (r.source === "0.0.0.0/0" || r.source === "anywhere")
  )

  if (icmpBlocked) {
    return { output: `PING ${target} (${ip}) 56(84) bytes of data.\n\n--- ${target} ping statistics ---\n${Math.min(count, 4)} packets transmitted, 0 received, 100% packet loss, time ${Math.floor(Math.random() * 100) + 50}ms`, state }
  }

  let output = `PING ${target} (${ip}) 56(84) bytes of data.\n`
  for (let i = 1; i <= Math.min(count, 4); i++) {
    const ttl = ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("172.16.") ? 64 : 52
    output += `64 bytes from ${ip}: icmp_seq=${i} ttl=${ttl} time=${(Math.random() * 15 + 5).toFixed(2)}ms\n`
  }
  output += `\n--- ${target} ping statistics ---\n`
  output += `${Math.min(count, 4)} packets transmitted, ${Math.min(count, 4)} received, 0% packet loss, time ${Math.floor(Math.random() * 100) + 50}ms`
  return { output, state }
}

function curlSim(args: string[], state: LabState): CommandResult {
  const verbose = args.includes("-v")
  const headers = args.includes("-I") || args.includes("--head")
  const methodIndex = args.findIndex(a => a === "-X")
  const method = methodIndex >= 0 && args[methodIndex + 1] ? args[methodIndex + 1] : "GET"
  const targets = args.filter(a => !a.startsWith("-") && !a.startsWith("http") === (args.indexOf(a) === args.length - 1 || true))
  const urlIndex = args.findIndex(a => a.startsWith("http") || a.startsWith("https"))
  const url = urlIndex >= 0 ? args[urlIndex] : (args[args.length - 1] || "")

  if (!url) return { output: "curl: try 'curl --help' or 'curl --manual' for more information", state }

  const domain = url.replace(/^https?:\/\//, "").split("/")[0].split(":")[0]
  const port = url.includes(":") && url.split("/")[0].includes(":") ? url.split("/")[0].split(":")[1] : "80"
  const ip = resolveHost(domain, state)

  // Check if port is blocked by iptables
  const portBlocked = state.network.iptables.rules.some(
    r => r.target === "DROP" && r.extra.includes(`dpt:${port}`)
  )

  let output = ""
  if (verbose) {
    output += `* Host ${domain}:${port} (${ip}) - trying to connect...\n`
    output += `* TCP_NODELAY set\n`
    if (url.startsWith("https")) {
      output += `* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384\n`
      output += `* Server certificate: ${domain}\n`
      output += `* Server certificate is valid\n`
    }
    if (portBlocked) {
      output += `* Connection refused\n`
      output += `* Failed to connect to ${domain} port ${port}: Connection refused\n`
      return { output, state }
    }
    output += `* Connected to ${domain} (${ip}) port ${port} (#0)\n`
  }

  if (portBlocked) {
    return { output: `curl: (7) Failed to connect to ${domain} port ${port}: Connection refused`, state }
  }

  if (headers || method === "HEAD") {
    output += `HTTP/1.1 200 OK\r\n`
    output += `Server: nginx/1.25.4\r\n`
    output += `Content-Type: text/html; charset=UTF-8\r\n`
    output += `Content-Length: 615\r\n`
    output += `Connection: keep-alive\r\n`
    output += `Date: ${new Date().toUTCString()}\r\n`
    if (!url.includes("security")) {
      output += `X-Powered-By: Express\r\n`
    }
    output += `Set-Cookie: session=abc123; HttpOnly; Path=/\r\n`
    if (verbose) output += `\r\n* Connection #0 to host ${domain} left intact\n`
    return { output, state }
  }

  if (verbose) {
    output += `> ${method} / HTTP/1.1\n`
    output += `> Host: ${domain}\n`
    output += `> User-Agent: curl/8.4.0\n`
    output += `> Accept: */*\n`
    output += `>\n`
    output += `< HTTP/1.1 200 OK\n`
    output += `< Server: nginx/1.25.4\n`
    output += `< Content-Type: text/html; charset=UTF-8\n`
    output += `< \n`
  }

  if (domain.includes("example") || domain.includes("test")) {
    output += `<!DOCTYPE html>\n<html>\n<body>\n<h1>Example Domain</h1>\n<p>This domain is for use in illustrative examples.</p>\n</body>\n</html>\n`
  } else if (domain.includes("google")) {
    output += `<!doctype html><html><body>302 Moved</body></html>\n`
  } else if (domain.includes("nginx") || domain.includes("web")) {
    output += `<!DOCTYPE html>\n<html>\n<head><title>Welcome to nginx!</title></head>\n<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, nginx is working.</p>\n</body>\n</html>\n`
  } else {
    output += `<!DOCTYPE html><html><body><h1>${domain}</h1><p>Response from ${ip}</p></body></html>\n`
  }

  if (verbose) {
    output += `* Connection #0 to host ${domain} left intact\n`
  }

  return { output, state }
}

function wgetSim(args: string[], state: LabState): CommandResult {
  const targets = args.filter(a => !a.startsWith("-"))
  const url = targets[targets.length - 1] || ""

  if (!url) return { output: "wget: missing URL", state }

  const filename = url.split("/").pop() || "index.html"

  let output = `--${new Date().toISOString()}--  ${url}\n`
  output += `Resolving ${url.replace(/^https?:\/\//, "").split("/")[0]}... ${resolveHost(url.replace(/^https?:\/\//, "").split("/")[0], state)}\n`
  output += `Connecting to ${url.replace(/^https?:\/\//, "").split("/")[0]}:${url.startsWith("https") ? "443" : "80"}... connected.\n`
  output += `HTTP request sent, awaiting response... 200 OK\n`
  output += `Length: ${Math.floor(Math.random() * 10000) + 500} [text/html]\n`
  output += `Saving to: '${filename}'\n\n`
  output += `${filename} 100%[=====================>] ${Math.floor(Math.random() * 50) + 5}.${Math.floor(Math.random() * 9)}K  --.-KB/s    in 0s\n\n`
  output += `${new Date().toISOString().replace("T", " ").split(".")[0]} (${(Math.random() * 100 + 50).toFixed(1)} MB/s) - '${filename}' saved`

  // Also create the file in the filesystem
  const filePath = state.cwd + "/" + filename
  state.files[filePath] = {
    type: "file",
    content: `<!-- Downloaded from ${url} -->\n<html><body><h1>${filename}</h1></body></html>\n`,
    permissions: "-rw-r--r--",
  }

  return { output, state }
}

function nslookupSim(args: string[], state: LabState): CommandResult {
  const targets = args.filter(a => !a.startsWith("-"))
  const target = targets[0] || ""

  if (!target) {
    return { output: "nslookup: missing hostname", state }
  }

  const ip = resolveHost(target, state)
  const server = state.network.dnsServers[0] || "8.8.8.8"

  let output = `Server:  ${server}\n`
  output += `Address: ${server}#53\n\n`
  output += `Name:    ${target}\n`
  output += `Address: ${ip}\n`

  return { output, state }
}

function digSim(args: string[], state: LabState): CommandResult {
  const targets = args.filter(a => !a.startsWith("-"))
  const target = targets[0] || ""

  if (!target) return { output: "dig: missing hostname", state }

  const ip = resolveHost(target, state)
  const server = state.network.dnsServers[0] || "8.8.8.8"

  let output = `; <<>> DiG 9.18.19 <<>> ${target}\n`
  output += `;; global options: +cmd\n`
  output += `;; Got answer:\n`
  output += `;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: ${Math.floor(Math.random() * 65535)}\n`
  output += `;; flags: qr rd ra; QUERY: 1, ANSWER: 1, AUTHORITY: 0, ADDITIONAL: 1\n\n`
  output += `;; OPT PSEUDOSECTION:\n`
  output += `; EDNS: version: 0, flags:; udp: 512\n`
  output += `;; QUESTION SECTION:\n`
  output += `;${target}.\t\t\tIN\tA\n\n`
  output += `;; ANSWER SECTION:\n`
  output += `${target}.\t\t300\tIN\tA\t${ip}\n\n`
  output += `;; Query time: ${Math.floor(Math.random() * 50) + 10} msec\n`
  output += `;; SERVER: ${server}#53(${server}) (UDP)\n`
  output += `;; WHEN: ${new Date().toUTCString()}\n`
  output += `;; MSG SIZE  rcvd: ${Math.floor(Math.random() * 100) + 50}\n`

  return { output, state }
}

function tracerouteSim(args: string[], state: LabState): CommandResult {
  const targets = args.filter(a => !a.startsWith("-"))
  const target = targets[0] || ""

  if (!target) return { output: "traceroute: missing host", state }

  const ip = resolveHost(target, state)
  const isLocal = ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.16.")

  let output = `traceroute to ${target} (${ip}), ${isLocal ? 8 : 30} hops max, 60 byte packets\n`

  if (target === "localhost" || target === "127.0.0.1") {
    output += ` 1  localhost (127.0.0.1)  0.028 ms  0.023 ms  0.019 ms\n`
    return { output, state }
  }

  if (isLocal) {
    output += ` 1  192.168.1.1 (192.168.1.1)  1.234 ms  1.156 ms  1.089 ms\n`
    output += ` 2  ${ip} (${ip})  2.456 ms  2.345 ms  2.289 ms\n`
  } else {
    output += ` 1  192.168.1.1 (192.168.1.1)  1.234 ms  1.156 ms  1.089 ms\n`
    output += ` 2  10.0.0.1 (10.0.0.1)  5.678 ms  5.543 ms  5.421 ms\n`
    output += ` 3  203.0.113.1 (203.0.113.1)  12.345 ms  12.234 ms  12.189 ms\n`
    output += ` 4  198.51.100.1 (198.51.100.1)  15.678 ms  15.543 ms  15.421 ms\n`
    output += ` 5  72.14.238.1 (72.14.238.1)  22.345 ms  22.234 ms  22.189 ms\n`
    output += ` 6  ${ip} (${ip})  28.456 ms  28.345 ms  28.289 ms\n`
  }

  return { output, state }
}

function hostSim(args: string[], state: LabState): CommandResult {
  const targets = args.filter(a => !a.startsWith("-"))
  const target = targets[0] || ""

  if (!target) return { output: "host: missing hostname", state }

  const ip = resolveHost(target, state)
  return { output: `${target} has address ${ip}`, state }
}

function ipSim(args: string[], state: LabState): CommandResult {
  if (args.length === 0) return { output: "Usage: ip [addr|route|link|neigh] [show|add|del]", state }

  const cmd = args[0]
  const sub = args[1] || ""

  if (cmd === "addr" || cmd === "a") {
    let output = ""
    for (const iface of state.network.interfaces) {
      output += `${iface.name}: <${iface.up ? "UP" : "DOWN"},LOWER_UP> mtu 1500 qdisc fq_codel state ${iface.up ? "UP" : "DOWN"} group default qlen 1000\n`
      output += `    link/ether ${iface.mac} brd ff:ff:ff:ff:ff:ff\n`
      output += `    inet ${iface.ip}/${iface.mask} brd ${iface.ip.split(".").slice(0, 3).join(".") + ".255"} scope global ${iface.name}\n`
      output += `    valid_lft forever preferred_lft forever\n`
    }
    if (output === "") output = "1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo"
    return { output, state }
  }

  if (cmd === "route" || cmd === "r") {
    let output = ""
    for (const iface of state.network.interfaces) {
      if (iface.up) {
        output += `${iface.ip.split(".").slice(0, 3).join(".") + ".0/"}${iface.mask} dev ${iface.name} proto kernel scope link src ${iface.ip}\n`
      }
    }
    output += `${state.network.defaultGateway} dev ${state.network.interfaces.find(i => i.up)?.name || "eth0"} default`
    return { output, state }
  }

  if (cmd === "link" || cmd === "l") {
    let output = ""
    for (const iface of state.network.interfaces) {
      output += `${iface.name}: <${iface.up ? "UP" : "DOWN"},LOWER_UP> mtu 1500 qdisc fq_codel state ${iface.up ? "UP" : "DOWN"} mode DEFAULT group default qlen 1000\n`
      output += `    link/ether ${iface.mac}\n`
    }
    return { output, state }
  }

  if (cmd === "neigh" || cmd === "n") {
    return { output: `${state.network.defaultGateway} dev ${state.network.interfaces.find(i => i.up)?.name || "eth0"} lladdr 00:11:22:33:44:55 REACHABLE`, state }
  }

  return { output: `ip: unknown command '${cmd}'`, state }
}

function ifconfigSim(args: string[], state: LabState): CommandResult {
  const targets = args.filter(a => !a.startsWith("-"))
  const iface = targets[0]

  let output = ""
  for (const i of state.network.interfaces) {
    if (iface && i.name !== iface) continue
    output += `${i.name}: flags=4163<${i.up ? "UP" : "DOWN"},BROADCAST,RUNNING,MULTICAST>  mtu 1500\n`
    output += `        inet ${i.ip}  netmask 255.255.255.0  broadcast ${i.ip.split(".").slice(0, 3).join(".")}.255\n`
    output += `        ether ${i.mac}  txqueuelen 1000  (Ethernet)\n`
    output += `        RX packets ${Math.floor(Math.random() * 100000)}  bytes ${Math.floor(Math.random() * 10000000)} (10.5 MB)\n`
    output += `        TX packets ${Math.floor(Math.random() * 50000)}  bytes ${Math.floor(Math.random() * 5000000)} (5.2 MB)\n\n`
  }
  if (output === "") {
    output = "lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0"
  }
  return { output: output.trimEnd(), state }
}

function ssSim(args: string[], state: LabState): CommandResult {
  const t = args.includes("-t") || args.includes("--tcp")
  const u = args.includes("-u") || args.includes("--udp")
  const listen = args.includes("-l") || args.includes("--listening")
  const all = args.includes("-a") || args.includes("--all")
  const numeric = args.includes("-n") || args.includes("--numeric")

  let output = "State      Recv-Q   Send-Q     Local Address:Port       Peer Address:Port   Process\n"
  const services = [
    { state: "LISTEN", local: "0.0.0.0:22", peer: "0.0.0.0:*", proto: "tcp" },
    { state: "LISTEN", local: "0.0.0.0:80", peer: "0.0.0.0:*", proto: "tcp" },
    { state: "LISTEN", local: "127.0.0.1:5432", peer: "0.0.0.0:*", proto: "tcp" },
    { state: "LISTEN", local: "0.0.0.0:3000", peer: "0.0.0.0:*", proto: "tcp" },
    { state: "ESTAB", local: "192.168.1.10:22", peer: "192.168.1.5:54321", proto: "tcp" },
  ]

  for (const svc of services) {
    if (listen && svc.state !== "LISTEN") continue
    if (t && svc.proto !== "tcp") continue
    if (u && svc.proto !== "udp") continue
    output += `${svc.state.padEnd(10)} 0        0           ${svc.local.padEnd(22)} ${svc.peer.padEnd(20)}\n`
  }

  return { output, state }
}

function arpSim(args: string[], state: LabState): CommandResult {
  const rest = args.filter(a => !a.startsWith("-"))
  const cmd = rest[0] || ""

  if (cmd === "-a" || cmd === "" || cmd === "show") {
    let output = `${state.network.defaultGateway} dev ${state.network.interfaces.find(i => i.up)?.name || "eth0"} lladdr 00:11:22:33:44:55 REACHABLE\n`
    output += `192.168.1.5 dev ${state.network.interfaces.find(i => i.up)?.name || "eth0"} lladdr aa:bb:cc:dd:ee:ff STALE\n`
    return { output, state }
  }

  if (cmd === "-d" && rest[1]) {
    return { output: `ARP entry ${rest[1]} deleted`, state }
  }

  return { output: "ARP cache entries shown above.", state }
}
