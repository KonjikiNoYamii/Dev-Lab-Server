import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Iptables Deep Dive", "Tables, chains, targets, aturan firewall", [
        { type: "table", content: { headers: ["Table", "Chain", "Fungsi"], rows: [
          ["filter", "INPUT, FORWARD, OUTPUT", "Firewall utama"],
          ["nat", "PREROUTING, POSTROUTING", "NAT/port forwarding"],
          ["mangle", "PREROUTING, POSTROUTING", "Modifikasi paket"],
          ["raw", "PREROUTING, OUTPUT", "Bypass connection tracking"],
        ]}},
        { type: "code", content: "# Aturan firewall dasar\niptables -A INPUT -p tcp --dport 22 -j ACCEPT        # Izinkan SSH\niptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT  # Koneksi existing\niptables -P INPUT DROP                                   # Default: tolak" },
        { type: "warning", content: "Urutan aturan penting! Izinkan SSH + established SEBELUM set policy ke DROP atau koneksi terputus." },
      ], 1, 100),
      lab("Praktek: Iptables", "Konfigurasi firewall Linux", [
        { id: "s1", instruction: "Cek aturan iptables saat ini", hint: "iptables -L -n -v --line-numbers", validation: [{ type: "command_history", command: "iptables -L" }] },
        { id: "s2", instruction: "Buka port HTTP (80)", hint: "iptables -A INPUT -p tcp --dport 80 -j ACCEPT", validation: [{ type: "iptables_rule", contains: "dpt:80" }] },
        { id: "s3", instruction: "Buka port HTTPS (443)", hint: "iptables -A INPUT -p tcp --dport 443 -j ACCEPT", validation: [{ type: "iptables_rule", contains: "dpt:443" }] },
        { id: "s4", instruction: "Izinkan established/related", hint: "iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT", validation: [{ type: "command_history", command: "state --state" }] },
        { id: "s5", instruction: "Set default policy ke DROP", hint: "iptables -P INPUT DROP", validation: [{ type: "command_history", command: "iptables -P INPUT" }] },
        { id: "s6", instruction: "Verifikasi aturan", hint: "iptables -L -n --line-numbers", validation: [{ type: "command_history", command: "iptables -L" }] },
        { id: "s7", instruction: "Hapus aturan port 80", hint: "iptables -D INPUT -p tcp --dport 80 -j ACCEPT", validation: [{ type: "command_history", command: "iptables -D" }] },
        { id: "s8", instruction: "Kembalikan policy ke ACCEPT", hint: "iptables -P INPUT ACCEPT", validation: [{ type: "command_history", command: "iptables -P INPUT ACCEPT" }] },
      ], 2, 200)
]

export default {
  title: "Firewall & Security",
  desc: "Iptables, chains, rules, network security",
  order: 6,
  xpReward: 150,
  scenarios,
}
