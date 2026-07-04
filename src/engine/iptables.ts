import { LabState, CommandResult, IptablesRule } from "./types.js"

export function iptablesExec(args: string[], state: LabState): CommandResult {
  if (args.length === 0) {
    return { output: `iptables v1.8.10

Usage: iptables -[ACD] chain rule-specification [options]
       iptables -P chain target
       iptables -[LF] [chain] [options]
       iptables -[NX] chain
       iptables -I chain [rulenum] rule-specification`,
      state }
  }

  const cmd = args[0]
  const rest = args.slice(1)

  switch (cmd) {
    case "-L": return iptablesList(rest, state)
    case "-A": return iptablesAppend(rest, state)
    case "-D": return iptablesDelete(rest, state)
    case "-P": return iptablesPolicy(rest, state)
    case "-I": return iptablesInsert(rest, state)
    case "-F": return iptablesFlush(rest, state)
    case "-N": return iptablesNewChain(rest, state)
    case "-X": return iptablesDeleteChain(rest, state)
    case "-t": return iptablesTable(rest, state)
    default: return { output: `iptables: unknown option '${cmd}'`, state }
  }
}

function parseRule(args: string[], lineNumber: number): { chain: string; rule: IptablesRule } | null {
  const chain = args[0]
  const supportedChains = ["INPUT", "OUTPUT", "FORWARD", "PREROUTING", "POSTROUTING"]
  if (!supportedChains.includes(chain)) return null

  const rule: IptablesRule = {
    chain,
    target: "-",
    protocol: "all",
    source: "0.0.0.0/0",
    destination: "0.0.0.0/0",
    extra: "",
  }

  let i = 1
  while (i < args.length) {
    switch (args[i]) {
      case "-j":
      case "--jump":
        if (args[i + 1]) rule.target = args[++i]
        break
      case "-p":
      case "--protocol":
        if (args[i + 1]) rule.protocol = args[++i]
        break
      case "-s":
      case "--source":
        if (args[i + 1]) rule.source = args[++i]
        break
      case "-d":
      case "--destination":
        if (args[i + 1]) rule.destination = args[++i]
        break
      case "--dport":
      case "--sport":
        if (args[i + 1]) {
          const portDir = args[i] === "--dport" ? "dpt" : "spt"
          rule.extra += `${portDir}:${args[i + 1]} `
          i++
        }
        break
      case "-m":
        if (args[i + 1]) {
          rule.extra += `match ${args[i + 1]} `
          i++
        }
        break
      case "--state":
        if (args[i + 1]) {
          rule.extra += `state ${args[i + 1]} `
          i++
        }
        break
      case "--to-source":
      case "--to-destination":
        if (args[i + 1]) {
          rule.extra += `${args[i].slice(2)}:${args[i + 1]} `
          i++
        }
        break
      case "-i":
        if (args[i + 1]) { rule.extra += `in:${args[i + 1]} `; i++ }
        break
      case "-o":
        if (args[i + 1]) { rule.extra += `out:${args[i + 1]} `; i++ }
        break
    }
    i++
  }

  return { chain, rule }
}

function iptablesList(args: string[], state: LabState): CommandResult {
  const chain = args[0]
  const numeric = args.includes("-n") || args.includes("--numeric")
  const verbose = args.includes("-v") || args.includes("--verbose")
  const lineNumbers = args.includes("--line-numbers")

  const chains = chain ? [chain] : ["INPUT", "FORWARD", "OUTPUT"]

  let output = ""
  for (const ch of chains) {
    const policy = state.network.iptables.policy[ch] || "ACCEPT"
    output += `Chain ${ch} (policy ${policy} ${Math.floor(Math.random() * 1000) + 100} packets, ${Math.floor(Math.random() * 100000) + 1000} bytes)\n`

    const rules = state.network.iptables.rules.filter(r => r.chain === ch)
    if (rules.length === 0) {
      output += "    pkts      bytes target     prot opt in     out     source               destination\n"
    } else if (verbose) {
      output += "    pkts      bytes target     prot opt in     out     source               destination\n"
    } else {
      output += "target     prot opt source               destination\n"
    }

    if (rules.length === 0) {
      output += "\n"
      continue
    }

    for (const rule of rules) {
      const pkts = Math.floor(Math.random() * 500) + 1
      const bytes = Math.floor(Math.random() * 50000) + 100
      const src = numeric ? rule.source : (rule.source === "0.0.0.0/0" ? "0.0.0.0/0" : rule.source)
      const dst = numeric ? rule.destination : (rule.destination === "0.0.0.0/0" ? "0.0.0.0/0" : rule.destination)

      if (lineNumbers) {
        const ln = state.network.iptables.rules.indexOf(rule) + 1
        output += `num  ${ln}  `
      }

      if (verbose) {
        output += `${String(pkts).padStart(7)} ${String(bytes).padStart(9)} ${rule.target.padEnd(7)} ${rule.protocol.padEnd(4)} opt ${rule.extra.includes("in:") ? rule.extra.match(/in:(\S+)/)?.[1]?.padEnd(5) || "*     " : "*     "} ${rule.extra.includes("out:") ? rule.extra.match(/out:(\S+)/)?.[1]?.padEnd(5) || "*     " : "*     "} ${src.padEnd(19)} ${dst}\n`
      } else {
        output += `${rule.target.padEnd(8)} ${rule.protocol.padEnd(4)} opt --  ${src.padEnd(19)} ${dst}\n`
      }
    }
    output += "\n"
  }

  return { output: output.trimEnd(), state }
}

function iptablesAppend(args: string[], state: LabState): CommandResult {
  const parsed = parseRule(args, state.network.iptables.rules.length + 1)
  if (!parsed) return { output: `iptables: Bad rule specification`, state }

  state.network.iptables.rules.push(parsed.rule)
  return { output: "", state }
}

function iptablesDelete(args: string[], state: LabState): CommandResult {
  const chain = args[0]
  const lineNum = parseInt(args[1])

  if (!isNaN(lineNum) && args.length === 2) {
    const rules = state.network.iptables.rules.filter(r => r.chain === chain)
    const idx = rules[lineNum - 1]
    if (idx) {
      const realIdx = state.network.iptables.rules.indexOf(idx)
      state.network.iptables.rules.splice(realIdx, 1)
      return { output: "", state }
    }
    return { output: `iptables: Bad rule number '${lineNum}'`, state }
  }

  // Delete by rule specification
  const parsed = parseRule(args, 0)
  if (!parsed) return { output: `iptables: Bad rule specification`, state }

  const existingIdx = state.network.iptables.rules.findIndex(r =>
    r.chain === parsed.rule.chain &&
    r.target === parsed.rule.target &&
    r.protocol === parsed.rule.protocol &&
    r.source === parsed.rule.source
  )

  if (existingIdx >= 0) {
    state.network.iptables.rules.splice(existingIdx, 1)
  }

  return { output: "", state }
}

function iptablesPolicy(args: string[], state: LabState): CommandResult {
  if (args.length < 2) return { output: "iptables: Bad rule specification", state }

  const chain = args[0]
  const target = args[1]

  const supportedChains = ["INPUT", "OUTPUT", "FORWARD", "PREROUTING", "POSTROUTING"]
  const supportedTargets = ["ACCEPT", "DROP", "REJECT", "QUEUE", "RETURN"]

  if (!supportedChains.includes(chain)) return { output: `iptables: Bad chain name '${chain}'`, state }
  if (!supportedTargets.includes(target)) return { output: `iptables: Bad policy '${target}'`, state }

  state.network.iptables.policy[chain] = target
  return { output: "", state }
}

function iptablesInsert(args: string[], state: LabState): CommandResult {
  const chain = args[0]
  const position = parseInt(args[1])

  if (!isNaN(position)) {
    const ruleArgs = args.slice(2)
    const parsed = parseRule(ruleArgs, position)
    if (!parsed) return { output: `iptables: Bad rule specification`, state }
    state.network.iptables.rules.push(parsed.rule) // simplified insert
    return { output: "", state }
  }

  const parsed = parseRule(args, 1)
  if (!parsed) return { output: `iptables: Bad rule specification`, state }
  state.network.iptables.rules.push(parsed.rule)
  return { output: "", state }
}

function iptablesFlush(args: string[], state: LabState): CommandResult {
  const chain = args[0]
  if (chain) {
    state.network.iptables.rules = state.network.iptables.rules.filter(r => r.chain !== chain)
  } else {
    state.network.iptables.rules = []
  }
  return { output: "", state }
}

function iptablesNewChain(args: string[], state: LabState): CommandResult {
  return { output: "iptables: Custom chains not supported in this simulation.", state }
}

function iptablesDeleteChain(args: string[], state: LabState): CommandResult {
  return { output: "iptables: Custom chains not supported in this simulation.", state }
}

function iptablesTable(args: string[], state: LabState): CommandResult {
  if (args[0] === "nat") {
    const rest = args.slice(1)
    if (rest[0] === "-L") {
      return iptablesListNat(rest.slice(1), state)
    }
    if (rest[0] === "-A") {
      return iptablesAppendNat(rest.slice(1), state)
    }
  }
  return { output: `iptables v1.8.10: Table '${args[0]}' not supported or limited simulation`, state }
}

function iptablesListNat(args: string[], state: LabState): CommandResult {
  let output = `Chain PREROUTING (policy ACCEPT)\n`
  output += `target     prot opt source               destination\n`
  const natRules = state.network.iptables.rules.filter(r => r.chain === "PREROUTING" || r.chain === "POSTROUTING")
  if (natRules.length === 0) {
    output += "\nChain POSTROUTING (policy ACCEPT)\n"
    output += "target     prot opt source               destination\n\n"
    output += "Chain OUTPUT (policy ACCEPT)\n"
    output += "target     prot opt source               destination\n"
  }
  for (const rule of natRules) {
    output += `${rule.target.padEnd(8)} ${rule.protocol.padEnd(4)} opt --  ${rule.source.padEnd(19)} ${rule.destination}   ${rule.extra}\n`
  }
  return { output, state }
}

function iptablesAppendNat(args: string[], state: LabState): CommandResult {
  return iptablesAppend(args, state)
}
