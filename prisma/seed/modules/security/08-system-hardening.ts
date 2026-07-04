import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Hardening Checklist", "Langkah-langkah mengeraskan sistem Linux", [
        { type: "subtitle", content: "Mengapa Hardening?" },
        { type: "text", content: "Default instalasi Linux dirancang untuk kemudahan, bukan keamanan. Service tidak perlu berjalan, port tidak perlu terbuka, user tidak perlu ada. Hardening = mengurangi permukaan serangan." },
        { type: "table", content: { headers: ["Area", "Tindakan", "Prioritas"], rows: [
          ["Update", "Aktifkan auto security updates (unattended-upgrades)", "High"],
          ["SSH", "Nonaktifkan root login, gunakan key auth, ganti port", "High"],
          ["Firewall", "Default deny policy, buka hanya port perlu", "High"],
          ["User", "Hapus user tidak aktif, minimal sudoers, password kuat", "Medium"],
          ["Service", "Nonaktifkan service tidak perlu (FTP, Telnet, RPC)", "Medium"],
          ["File Permission", "Audit world-writable file, SUID/SGID", "Medium"],
          ["Audit", "Aktifkan auditd, file integrity (AIDE/Tripwire)", "Low"],
          ["Kernel", "Kernel hardening: sysctl, disable module loading", "Low"],
        ]}},
        { type: "warning", content: "Sebelum menonaktifkan password auth SSH, pastikan SSH key sudah terpasang dan berfungsi! Buka terminal kedua untuk testing, jangan tutup sesi pertama." },
        { type: "code", content: "# SSH hardening (/etc/ssh/sshd_config)\nPermitRootLogin no\nPasswordAuthentication no\nPubkeyAuthentication yes\nPort 2222  # Ganti port default\nAllowUsers admin devops\n\n# Kernel hardening (sysctl)\nnet.ipv4.tcp_syncookies = 1        # Cegah SYN flood\nnet.ipv4.conf.all.rp_filter = 1    # Cegah IP spoofing\nnet.ipv4.conf.all.accept_redirects = 0  # Cegah MITM" },
      ], 1, 100),
      lab("Praktek: System Hardening", "Audit dan terapkan hardening pada sistem", [
        { id: "s1", instruction: "Audit user dengan shell akses", hint: "cat /etc/passwd | grep -E '/bin/bash|/bin/sh|/bin/zsh' | cut -d: -f1", validation: [{ type: "command_history", command: "/etc/passwd" }] },
        { id: "s2", instruction: "Cek service berjalan (non-esensial?)", hint: "systemctl list-units --type=service --state=running | head -20", validation: [{ type: "command_history", command: "systemctl" }] },
        { id: "s3", instruction: "Cek port terbuka (apa yang listening?)", hint: "ss -tln", validation: [{ type: "command_history", command: "ss -tln" }] },
        { id: "s4", instruction: "Cek file world-writable di /etc", hint: "find /etc -perm -o+w -type f 2>/dev/null", validation: [{ type: "command_history", command: "find /etc" }] },
        { id: "s5", instruction: "Cek file SUID (risk privesc)", hint: "find /usr -perm -4000 -type f 2>/dev/null", validation: [{ type: "command_history", command: "4000" }] },
        { id: "s6", instruction: "Cek firewall rules", hint: "iptables -L -n 2>/dev/null || echo 'No iptables rules'", validation: [{ type: "command_history", command: "iptables -L" }] },
        { id: "s7", instruction: "Apply kernel hardening (read-only simulasi)", hint: "sysctl net.ipv4.tcp_syncookies=1 2>/dev/null && echo 'SYN cookies enabled'", validation: [{ type: "command_history", command: "sysctl" }] },
      ], 2, 200, "/root", true),
      quizSet("Kuis: System Hardening", "Uji pemahaman system hardening dan keamanan server", [
        { question: "Apa risiko menonaktifkan PasswordAuthentication SSH sebelum punya SSH key?", options: ["Terkunci dari server (locked out)", "SSH jadi lebih cepat", "Key jadi tidak perlu", "Password jadi tidak berguna"], correctIndex: 0, explanation: "Jika PasswordAuthentication dimatikan tanpa SSH key terpasang, kamu tidak bisa login sama sekali — terkunci dari server." },
        { question: "Apa prinsip 'least privilege'?", options: ["Berikan akses minimum yang diperlukan", "Semua user punya hak sama", "Root bisa melakukan apa saja", "Tidak perlu atur permission"], correctIndex: 0, explanation: "Least privilege: setiap user/service hanya punya akses minimum yang diperlukan untuk menjalankan tugasnya. Mengurangi risiko jika akun diretas." },
        { question: "Perintah Linux untuk mencari file dengan SUID bit?", options: ["find / -perm -4000", "ls -la /", "chmod 777", "grep SUID /etc"], correctIndex: 0, explanation: "find / -perm -4000 mencari file dengan SUID bit. File SUID dijalankan dengan privilege pemilik — berbahaya jika disalahgunakan untuk privilege escalation." },
      ], 3, 150),
]

export default {
  title: "System Hardening",
  desc: "OS hardening, SSH security, firewall, secure baseline",
  order: 8,
  xpReward: 150,
  scenarios,
}
