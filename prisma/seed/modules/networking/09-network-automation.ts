import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Fundamentals Network Automation", "Mengapa otomatisasi jaringan penting dan tools utama", [
        { type: "subtitle", content: "Mengapa Automation?" },
        { type: "text", content: "Jaringan modern punya ratusan hingga ribuan device. Konfigurasi manual via SSH satu per satu: rawan human error, tidak konsisten, lambat. Network automation = konsisten, cepat, auditable." },
        { type: "table", content: { headers: ["Aspek", "Manual", "Automated"], rows: [
          ["Konfigurasi 50 switch", "1-2 hari", "1 menit (push playbook)"],
          ["Error rate", "~30% (typo, lupa step)", "<1% (validated config)"],
          ["Audit compliance", "Cek 1 switch, asumsi sama", "Report dari semua device"],
          ["Rollback", "Revert manual per device", "Git revert + push"],
        ]}},
        { type: "grid", content: [
          { title: "Ansible", desc: "Agentless via SSH. YAML playbook. Multi-vendor.", icon: "⚙️" },
          { title: "NAPALM", desc: "Python library. Abstraction multi-vendor (Cisco, Juniper, Arista).", icon: "🐍" },
          { title: "Netmiko", desc: "SSH automation Python. Simplify paramiko.", icon: "🔗" },
          { title: "REST API", desc: "Device modern punya REST API. JSON in/out.", icon: "🌐" },
        ]},
        { type: "info", content: "Prinsip penting: <b>Idempotency</b> — menjalankan playbook 1x = 100x hasilnya sama. <b>Validation</b> — validasi config sebelum apply. <b>Backup</b> — backup config sebelum perubahan." },
        { type: "subtitle", content: "Rangkuman" },
        { type: "text", content: "Network automation mengubah operasi jaringan: dari reaktif manual ke proaktif terprogram. Mulai dari backup config otomatis, lalu naik ke CI/CD untuk jaringan." },
      ], 1, 100),
      lab("Praktek: Network Automation", "Simulasi backup konfigurasi dan otomatisasi SSH", [
        { id: "s1", instruction: "Buat direktori backup network", hint: "mkdir -p ~/network-backup", validation: [{ type: "file_exists", path: "/root/network-backup" }] },
        { id: "s2", instruction: "Simulasikan backup config (c保存 output ip addr)", hint: "ip addr show > ~/network-backup/eth0.config && cat ~/network-backup/eth0.config", validation: [{ type: "file_exists", path: "/root/network-backup/eth0.config" }] },
        { id: "s3", instruction: "Simulasikan backup routing table", hint: "ip route show > ~/network-backup/routing.config && cat ~/network-backup/routing.config", validation: [{ type: "file_exists", path: "/root/network-backup/routing.config" }] },
        { id: "s4", instruction: "Simulasikan backup iptables", hint: "iptables-save > ~/network-backup/firewall.config 2>/dev/null && cat ~/network-backup/firewall.config | head -10", validation: [{ type: "file_exists", path: "/root/network-backup/firewall.config" }] },
        { id: "s5", instruction: "Buat script backup automation sederhana", hint: "echo '#!/bin/bash' > ~/network-backup/backup.sh && echo 'ip addr show > network-backup/config-\$(date +%Y%m%d)' >> ~/network-backup/backup.sh && chmod +x ~/network-backup/backup.sh && cat ~/network-backup/backup.sh", validation: [{ type: "file_contains", path: "/root/network-backup/backup.sh", contains: "ip addr show" }] },
        { id: "s6", instruction: "Verifikasi semua backup", hint: "ls -la ~/network-backup/", validation: [{ type: "dir_exists", path: "/root/network-backup" }] },
      ], 2, 200)
]

export default {
  title: "Network Automation",
  desc: "Ansible network, Python, REST API untuk perangkat jaringan",
  order: 9,
  xpReward: 150,
  scenarios,
}
