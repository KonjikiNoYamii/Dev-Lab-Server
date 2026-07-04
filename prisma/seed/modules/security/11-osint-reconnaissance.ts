import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("OSINT Fundamentals", "Teknik mengumpulkan informasi dari sumber terbuka", [
        { type: "subtitle", content: "Apa itu OSINT?" },
        { type: "text", content: "OSINT (Open Source Intelligence) adalah teknik mengumpulkan informasi dari sumber publik. Digunakan oleh pentester, investigator, marketer — bahkan stalker. Informasi publik bisa sangat detail jika dikumpulkan dengan benar." },
        { type: "grid", content: [
          { title: "Google Dorking", desc: "site:, filetype:, inurl:, intitle: — operator pencarian lanjutan.", icon: "🔍" },
          { title: "Shodan", desc: "Search engine untuk perangkat IoT dan server. Cari port, service, vulnerability.", icon: "📡" },
          { title: "Wayback Machine", desc: "Riwayat website. File ter-expose, versi lama, hidden endpoint.", icon: "🕰️" },
          { title: "GitHub", desc: "Cari kredensial, API key, konfigurasi ter-expose di public repo.", icon: "📦" },
          { title: "Whois/DNS", desc: "Informasi domain: registrar, expiry, nameserver, kadang kontak.", icon: "🌐" },
          { title: "Social Media", desc: "LinkedIn (posisi), Twitter (teknologi dipakai), Facebook (info pribadi).", icon: "📱" },
        ]},
        { type: "code", content: "# Google Dorking Examples\nsite:example.com filetype:pdf          # Dokumen PDF\ninurl:admin intitle:login              # Halaman login admin\nfiletype:env \"DB_PASSWORD\"             # File .env ter-expose\ninurl:wp-content/uploads               # WordPress uploads\n\n# Whois\nwhois example.com                      # Info domain owner" },
        { type: "tip", content: "Google dorking sangat ampuh, tapi Google bisa rate-limit automated queries. Gunakan tool seperti dork-search atau manual dari browser biasa." },
      ], 1, 100),
      lab("Praktek: OSINT", "Teknik OSINT dasar untuk footprinting", [
        { id: "s1", instruction: "Whois domain", hint: "whois google.com 2>/dev/null | head -10 || echo 'whois not available'", validation: [{ type: "command_history", command: "whois" }] },
        { id: "s2", instruction: "DNS enumeration", hint: "dig google.com ANY +short 2>/dev/null || nslookup google.com", validation: [{ type: "command_history", command: "dig" }] },
        { id: "s3", instruction: "Cek subdomain dengan dig", hint: "dig www.google.com +short && dig mail.google.com +short", validation: [{ type: "command_history", command: "dig" }] },
        { id: "s4", instruction: "Cek MX record (mail server)", hint: "dig google.com MX +short", validation: [{ type: "command_history", command: "MX" }] },
        { id: "s5", instruction: "Cek header untuk info server", hint: "curl -sI https://example.com 2>/dev/null | head -15", validation: [{ type: "command_history", command: "curl -sI" }] },
        { id: "s6", instruction: "Cek server technology (dari header)", hint: "curl -sI https://google.com 2>/dev/null | grep -iE 'server|x-powered' || echo 'No server header'", validation: [{ type: "command_history", command: "server" }] },
      ], 2, 200, "/root", true)
]

export default {
  title: "OSINT & Reconnaissance",
  desc: "Open Source Intelligence, teknik footprinting, OSINT tools",
  order: 11,
  xpReward: 150,
  scenarios,
}
