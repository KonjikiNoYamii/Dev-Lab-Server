import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("VPC & Cloud Network", "Virtual Private Cloud, subnet public/private, NAT gateway", [
        { type: "subtitle", content: "Apa itu VPC?" },
        { type: "text", content: "Di cloud, VPC (Virtual Private Cloud) adalah jaringan virtual terisolasi di dalam region cloud. Kamu punya kontrol penuh: IP range (CIDR), subnet, routing table, dan firewall." },
        { type: "flow", content: ["Internet Gateway", "Public Subnet (load balancer)", "NAT Gateway", "Private Subnet (app server)", "Private Subnet (database)"] },
        { type: "grid", content: [
          { title: "VPC", desc: "Jaringan virtual di cloud. CIDR: 10.0.0.0/16.", icon: "🌐" },
          { title: "Subnet", desc: "Pembagian VPC. Public = punya route ke Internet Gateway.", icon: "🔀" },
          { title: "Security Group", desc: "Firewall stateful di level instance. Allow only.", icon: "🛡️" },
          { title: "NACL", desc: "Firewall stateless di level subnet. Allow & Deny.", icon: "🚧" },
          { title: "NAT Gateway", desc: "Internet access untuk private subnet.", icon: "🔗" },
          { title: "VPC Peering", desc: "Hubungkan VPC antar account/region.", icon: "🔌" },
        ]},
        { type: "tip", content: "Gunakan Security Group untuk whitelist traffic antar service (app → db). Gunakan NACL untuk deny list (blokir IP tertentu). Security Group stateful, NACL stateless." },
      ], 1, 100),
      lesson("Hybrid Cloud & VPN", "Site-to-Site VPN, Direct Connect, latensi", [
        { type: "text", content: "Banyak perusahaan menggunakan hybrid: sebagian infrastruktur di on-prem, sebagian di cloud. Koneksi aman via VPN Site-to-Site (IPSec) atau Direct Connect (dedicated line)." },
        { type: "table", content: { headers: ["Metode", "Bandwidth", "Latensi", "Biaya"], rows: [
          ["Site-to-Site VPN", "Up to 1.25 Gbps", "Variable (internet)", "Rendah"],
          ["Direct Connect", "1-100 Gbps", "Konsisten rendah", "Tinggi (dedicated)"],
          ["VPN + Direct Connect", "Hybrid", "Terbaik", "Medium"],
        ]}},
        { type: "warning", content: "Jangan expose database ke public internet! Database harus di private subnet, hanya bisa diakses dari app server via internal IP." },
      ], 2, 100),
      lab("Praktek: Simulasi Cloud Network", "Buat network segmentation dengan Linux", [
        { id: "s1", instruction: "Cek IP dan subnet saat ini", hint: "ip addr show", validation: [{ type: "command_history", command: "ip addr" }] },
        { id: "s2", instruction: "Cek routing table", hint: "ip route show", validation: [{ type: "command_history", command: "ip route" }] },
        { id: "s3", instruction: "Cek routing default (simulasi Internet Gateway)", hint: "ip route | grep default", validation: [{ type: "command_history", command: "grep default" }] },
        { id: "s4", instruction: "Simulasikan security group: buka port spesifik", hint: "iptables -A INPUT -p tcp --dport 3306 -s 10.0.0.0/8 -j ACCEPT 2>/dev/null && echo 'DB port hanya dari internal'", validation: [{ type: "command_history", command: "iptables" }] },
        { id: "s5", instruction: "Simulasikan NACL: blokir IP tertentu", hint: "iptables -A INPUT -s 10.0.0.0/8 -p tcp --dport 22 -j ACCEPT && echo 'SSH hanya dari internal'", validation: [{ type: "command_history", command: "INPUT -s" }] },
        { id: "s6", instruction: "Cek semua aturan", hint: "iptables -L -n --line-numbers", validation: [{ type: "command_history", command: "iptables -L" }] },
      ], 3, 200)
]

export default {
  title: "Cloud Networking",
  desc: "VPC, subnet, security groups, routing cloud, hybrid cloud",
  order: 10,
  xpReward: 150,
  scenarios,
}
