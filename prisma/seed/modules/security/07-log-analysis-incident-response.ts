import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Log Analysis for Security", "Membaca, menganalisis, dan mencari indikator kompromi di log", [
        { type: "subtitle", content: "Mengapa Log Penting?" },
        { type: "text", content: "Saat terjadi insiden, log adalah saksi pertama. Log menjawab: kapan, dari mana, bagaimana, apa yang diakses. Tanpa log, investigasi seperti detektif tanpa petunjuk." },
        { type: "table", content: { headers: ["File Log", "Isi", "Apa yang Dicari"], rows: [
          ["/var/log/auth.log", "Login SSH, sudo, su", "Failed password, invalid user, root login"],
          ["/var/log/syslog", "Kernel messages, system events", "Error disk, OOM killer, service crash"],
          ["/var/log/nginx/access.log", "HTTP request", "SQLi pattern (', UNION, --), scanner, admin path"],
          ["journalctl", "Semua log systemd", "Service failure, audit events"],
        ]}},
        { type: "code", content: "# Analisis brute force SSH\ngrep \"Failed password\" /var/log/auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -nr | head -10\n# Output: 1500 45.33.32.156 <- brute force!\n\n# Cek user yang dicoba\ngrep \"Failed password\" /var/log/auth.log | grep -oP 'invalid user \\K\\S+' | sort | uniq -c | sort -nr" },
        { type: "tip", content: "Grep adalah tools paling powerful untuk log analysis. Kuasai: grep -i (ignore case), grep -v (inverse), grep -A5 -B5 (context), grep -c (count)." },
      ], 1, 100),
      lesson("Incident Response Framework", "PICERL: Preparation, Identification, Containment, Eradication, Recovery, Lessons Learned", [
        { type: "flow", content: ["Preparation", "Identification", "Containment", "Eradication", "Recovery", "Lessons Learned"] },
        { type: "table", content: { headers: ["Fase", "Aktivitas", "Contoh"], rows: [
          ["Preparation", "Siapkan IR plan, tools, playbook", "IR toolkit, backup, contact list"],
          ["Identification", "Deteksi anomali, konfirmasi insiden", "Alert SIEM, user report"],
          ["Containment", "Isolasi sistem terinfeksi", "Matikan network, isolasi VM"],
          ["Eradication", "Hapus penyebab, patch", "Remove malware, patch kerentanan"],
          ["Recovery", "Kembalikan ke operasi normal", "Restore from backup, monitoring ketat"],
          ["Lessons Learned", "Post-mortem, improvement", "Root cause analysis, update playbook"],
        ]}},
        { type: "warning", content: "Jangan matikan server sebelum evidence dikumpulkan! Di forensik, urutan penting: capture RAM dulu (volatile), baru matikan. Gunakan LiME atau FTK Imager." },
      ], 2, 100),
      lab("Praktek: Log Analysis", "Analisis log sistem untuk indikator keamanan", [
        { id: "s1", instruction: "Cek log login (failed attempts)", hint: "journalctl -u sshd -n 30 2>/dev/null | grep -i \"fail\" || journalctl -n 30 2>/dev/null | head -20", validation: [{ type: "command_history", command: "journalctl" }] },
        { id: "s2", instruction: "Cari error di log", hint: "journalctl -p err -n 20", validation: [{ type: "command_history", command: "journalctl -p err" }] },
        { id: "s3", instruction: "Cari pattern mencurigakan", hint: "journalctl -n 200 | grep -i \"fail\\|error\\|denied\\|unauthorized\" | tail -20", validation: [{ type: "command_history", command: "grep -i" }] },
        { id: "s4", instruction: "Cek log hari ini", hint: "journalctl --since today | tail -20", validation: [{ type: "command_history", command: "--since" }] },
        { id: "s5", instruction: "Cek kernel log (hardware issues?)", hint: "dmesg | tail -20", validation: [{ type: "command_history", command: "dmesg" }] },
        { id: "s6", instruction: "Cek riwayat perintah shell", hint: "history | tail -20", validation: [{ type: "command_history", command: "history" }] },
      ], 3, 200, "/root", true)
]

export default {
  title: "Log Analysis & Incident Response",
  desc: "Analisis log keamanan, IR framework PICERL, forensik dasar",
  order: 7,
  xpReward: 150,
  scenarios,
}
