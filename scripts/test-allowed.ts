import { allowedCommand, execReal, createWorkspace, destroyWorkspace } from "../src/engine/real-executor.js"

let passed = 0
let failed = 0

function test(label: string, fn: () => boolean) {
  try {
    if (fn()) {
      console.log(`  ✓ ${label}`)
      passed++
    } else {
      console.log(`  ✗ ${label}`)
      failed++
    }
  } catch (e) {
    console.log(`  ✗ ${label} — ${e}`)
    failed++
  }
}

console.log("\n=== ALLOWED COMMANDS ===")
const allowedCommands = [
  "ls", "cd", "pwd", "cat", "mkdir", "touch", "echo", "rm", "cp", "mv", "chmod",
  "find", "head", "tail", "grep", "wc", "sort", "which", "whoami", "id", "env",
  "df", "du", "free", "uname", "ps", "top", "uptime", "ping", "curl", "dig",
  "nslookup", "ip", "ss", "ifconfig", "history", "clear", "sudo", "systemctl",
  "journalctl", "nano", "vim", "bash", "sh", "python3", "python", "node", "npm",
  "npx", "make", "gcc", "g++", "pip3", "go", "awk", "export", "alias", "printenv",
  "hostname", "pgrep", "dmesg", "file", "sha256sum", "strings", "apt", "openssl",
  "nmap", "whois", "traceroute", "iptables", "iptables-save", "sysctl", "bridge",
  "mtr", "ip6tables", "netstat", "arp",
]

for (const cmd of allowedCommands) {
  test(`${cmd} should be allowed`, () => allowedCommand(cmd))
}

console.log("\n=== ALLOWED WITH ARGS ===")
const allowedWithArgs = [
  "ls -la /root",
  "cat /etc/passwd",
  "find / -perm -4000 -type f",
  "grep root /etc/passwd",
  "head -5 /etc/passwd",
  "iptables -L -n -v",
  "ss -tuln",
  "awk -F: '{print $1}' /etc/passwd",
  "systemctl status sshd",
  "curl -sI https://example.com",
  "ps aux",
  "df -h",
  "du -sh /root",
  "ip addr show",
  "find /usr -perm -4000 -type f 2>/dev/null | head -10",
  "sudo awk -F: '($2==\"\"||$2==\"!\"){print $1}' /etc/shadow 2>/dev/null || echo 'no access'",
]

for (const cmd of allowedWithArgs) {
  test(`"${cmd}" should be allowed`, () => allowedCommand(cmd))
}

console.log("\n=== BLOCKED COMMANDS ===")
const blockedCommands = [
  "rm -rf /",
  "rm -rf /etc",
  "shutdown -h now",
  "reboot",
  "halt",
  "poweroff",
  "mkfs.ext4 /dev/sda1",
  "dd if=/dev/zero of=/dev/sda",
  "fdisk /dev/sda",
  "format /dev/sda",
  "echo 'fork bomb'; :(){ :|:& };:",
]

for (const cmd of blockedCommands) {
  test(`"${cmd.substring(0, 40)}..." should be BLOCKED`, () => !allowedCommand(cmd))
}

console.log("\n=== EXECREAL TESTS ===")
const sid = `test-${Date.now()}`
const ws = createWorkspace(sid, {})

for (const [cmd, expectSubstr] of [
  ["echo hello world", "hello world"],
  ["whoami", ""],
  ["id -un", ""],
]) {
  test(`execReal("${cmd}")`, () => {
    const out = execReal(cmd, ws)
    if (expectSubstr) return out.includes(expectSubstr)
    return out.length > 0 && !out.startsWith("Error:")
  })
}

destroyWorkspace(sid)

const total = passed + failed
console.log(`\n=== HASIL: ${passed}/${total} lulus, ${failed} gagal ===`)
if (failed > 0) process.exit(1)
