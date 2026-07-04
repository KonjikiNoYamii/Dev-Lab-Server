import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("IDS, IPS, dan Honeypot", "Deteksi dan pencegahan intrusi jaringan", [
        { type: "subtitle", content: "Mengapa Network Security?" },
        { type: "text", content: "Firewall memblokir traffic yang jelas-jelas berbahaya, tapi bagaimana dengan serangan sophisticated yang terlihat normal? IDS/IPS menganalisis traffic secara mendalam untuk deteksi anomali." },
        { type: "table", content: { headers: ["Sistem", "Aksi", "Contoh"], rows: [
          ["IDS (Intrusion Detection)", "Deteksi + alert, tidak blokir", "Snort, Suricata (mode IDS)"],
          ["IPS (Intrusion Prevention)", "Deteksi + blokir otomatis", "Snort inline, Cisco Firepower"],
          ["Honeypot", "Umpan untuk pelajari attacker", "Cowrie (SSH honeypot)"],
          ["NDR", "Network Detection & Response", "Darktrace, Vectra"],
        ]}},
        { type: "grid", content: [
          { title: "Signature-based", desc: "Cocokkan pola serangan dikenal. Cepat, akurat untuk known threat.", icon: "📋" },
          { title: "Anomaly-based", desc: "Deteksi penyimpangan dari traffic normal. Deteksi unknown threat.", icon: "📊" },
          { title: "Honeypot", desc: "Server palsu menarik attacker. Pelajari TTPs tanpa risiko data real.", icon: "🍯" },
        ]},
        { type: "info", content: "Honeypot adalah 'server umpan' yang sengaja dibuat rentan. Attacker mengira menyerang server sungguhan, padahal semua aktivitas dipantau. Berguna untuk mempelajari teknik attacker." },
      ], 1, 100),
      lab("Praktek: Network Monitoring", "Monitoring traffic dan deteksi anomali", [
        { id: "s1", instruction: "Cek semua koneksi network", hint: "ss -tuln", validation: [{ type: "command_history", command: "ss -tuln" }] },
        { id: "s2", instruction: "Cek koneksi established (curiga)", hint: "ss -tan | grep ESTAB", validation: [{ type: "command_history", command: "ESTAB" }] },
        { id: "s3", instruction: "Cek statistik interface (packet drop?)", hint: "ip -s link", validation: [{ type: "command_history", command: "ip -s link" }] },
        { id: "s4", instruction: "Cek listening process dan PID", hint: "ss -tlnp", validation: [{ type: "command_history", command: "ss -tlnp" }] },
        { id: "s5", instruction: "Cek firewall log", hint: "journalctl -k -n 20 2>/dev/null | grep -i firewall || echo 'No firewall logs'", validation: [{ type: "command_history", command: "firewall" }] },
        { id: "s6", instruction: "Cek DNS query log", hint: "journalctl -n 20 2>/dev/null | grep -i \"dns\\|query\" || echo 'No DNS logs'", validation: [{ type: "command_history", command: "dns" }] },
      ], 2, 200)
]

export default {
  title: "Network Security & IDS",
  desc: "Intrusion detection, prevention, honeypot, network monitoring",
  order: 5,
  xpReward: 150,
  scenarios,
}
