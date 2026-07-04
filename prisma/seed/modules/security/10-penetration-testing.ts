import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Pen Testing Lifecycle", "Fase-fase penetration testing dari recon sampai reporting", [
        { type: "subtitle", content: "Mengapa Pentest?" },
        { type: "text", content: "Security scan otomatis menemukan kerentanan umum. Penetration testing mensimulasikan serangan nyata — menggabungkan kerentanan untuk mencapai dampak maksimal. Pentest menjawab: 'seberapa buruk jika diserang sungguhan?'" },
        { type: "flow", content: ["Reconnaissance", "Scanning & Enumeration", "Exploitation", "Post-Exploitation", "Lateral Movement", "Reporting"] },
        { type: "table", content: { headers: ["Fase", "Aktivitas", "Tools Populer"], rows: [
          ["Reconnaissance", "Kumpulkan info target (passive)", "whois, nslookup, Google dorking, Shodan"],
          ["Scanning", "Deteksi port, service, OS", "nmap, masscan, rustscan"],
          ["Enumeration", "Gali detail service (version, CVE)", "gobuster, nikto, dirb"],
          ["Exploitation", "Eksploitasi kerentanan", "Metasploit, Burp Suite, SQLmap"],
          ["Post-Exploit", "Privilege escalation, persistence", "LinPEAS, WinPEAS, mimikatz"],
          ["Reporting", "Dokumentasi temuan", "Report template, CVSS scoring"],
        ]}},
        { type: "tip", content: "nmap -sV -sC -O target.com: deteksi versi service, default script, dan OS. Untuk cepat: nmap -T4 -F target.com (100 port teratas)." },
        { type: "warning", content: "PENTING: Hanya lakukan penetration testing dengan izin TERTULIS dari pemilik sistem (Rules of Engagement). Tanpa izin, ini ilegal — UU ITE Indonesia, Computer Fraud and Abuse Act (AS)." },
      ], 1, 100),
      lab("Praktek: Scanning & Recon", "Gunakan nmap dan tools untuk footprinting", [
        { id: "s1", instruction: "Scan port dengan nmap (localhost)", hint: "nmap -sV -p 22,80,443 localhost 2>/dev/null || echo 'nmap tidak tersedia, gunakan ss'", validation: [{ type: "command_history", command: "nmap" }] },
        { id: "s2", instruction: "Cek port terbuka dengan ss", hint: "ss -tln | grep LISTEN", validation: [{ type: "command_history", command: "ss -tln" }] },
        { id: "s3", instruction: "Cek OS fingerprint via TTL", hint: "ping -c 1 localhost | grep ttl || echo 'TTL info'", validation: [{ type: "command_history", command: "ttl" }] },
        { id: "s4", instruction: "DNS reconnaissance", hint: "dig google.com ANY +short 2>/dev/null | head -10", validation: [{ type: "command_history", command: "dig" }] },
        { id: "s5", instruction: "Simulasi dir busting", hint: "for dir in admin login api config backup; do echo \"Cek /$dir: $(curl -s -o /dev/null -w '%{http_code}' http://localhost/$dir 2>/dev/null || echo 'no')\"; done", validation: [{ type: "command_history", command: "for" }] },
        { id: "s6", instruction: "Cek service version", hint: "curl -sI http://localhost 2>/dev/null | grep -i server || echo 'Localhost tidak merespon HTTP'", validation: [{ type: "command_history", command: "server" }] },
      ], 2, 200, "/root", true),
      quiz("Kuis: Pentest", "Uji pemahaman penetration testing",
        "Apa yang harus dilakukan SEBELUM penetration testing?",
        ["Dapatkan izin tertulis (RoE)", "Langsung scan", "Beli tools mahal", "Buat backdoor"],
        0, "Izin tertulis adalah syarat MUTLAK. Tanpa izin, pentest adalah kejahatan siber. RoE mencakup scope, metode, timeline, dan aturan engagement.", 3)
]

export default {
  title: "Penetration Testing",
  desc: "Metodologi, tools, reporting, dan etika penetration testing",
  order: 10,
  xpReward: 150,
  scenarios,
}
