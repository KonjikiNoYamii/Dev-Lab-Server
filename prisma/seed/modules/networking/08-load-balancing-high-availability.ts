import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Konsep Load Balancing", "Mengapa, bagaimana, dan jenis load balancer", [
        { type: "subtitle", content: "Mengapa Load Balancer?" },
        { type: "text", content: "Satu server bisa melayani ribuan request per detik, tapi bagaimana dengan jutaan? Jawabannya: sebarkan beban ke banyak server. Load balancer bertindak sebagai 'resepsionis' yang mengarahkan tamu (request) ke server yang tersedia." },
        { type: "table", content: { headers: ["Tipe", "Cara Kerja", "Contoh"], rows: [
          ["Layer 4 (Transport)", "Forward TCP/UDP, tidak lihat isi paket", "HAProxy TCP mode, NLB"],
          ["Layer 7 (Application)", "Lihat HTTP header, URL, cookie", "NGINX, HAProxy HTTP, ALB"],
          ["DNS Load Balancing", "Multiple A record, round-robin", "Route53, Cloud DNS"],
          ["Anycast", "Satu IP dari banyak lokasi", "Cloudflare, DNS root server"],
        ]}},
        { type: "subtitle", content: "Algoritma Distribusi" },
        { type: "grid", content: [
          { title: "Round Robin", desc: "Giliran ke tiap server. Cocok server identik.", icon: "🔄" },
          { title: "Least Connections", desc: "Ke server dengan koneksi paling sedikit. Cocok request durasi beda.", icon: "⚖️" },
          { title: "IP Hash", desc: "Hash IP client. Sticky session tanpa cookie.", icon: "🔑" },
          { title: "Weighted", desc: "Bobot sesuai kapasitas server.", icon: "⚡" },
        ]},
        { type: "info", content: "Sticky session memastikan request dari user yang sama menuju server yang sama. Penting untuk stateful aplikasi yang simpan session lokal. Alternatif modern: simpan session di Redis — stateless, server mana saja bisa handle." },
        { type: "subtitle", content: "Rangkuman" },
        { type: "text", content: "Load balancer mendistribusikan traffic, mendeteksi server mati (health check), dan menyediakan satu entry point. Layer 4 lebih cepat, Layer 7 lebih pintar. Pilih sesuai kebutuhan." },
      ], 1, 100),
      lesson("Health Check & High Availability", "Deteksi kegagalan, failover, dan redundancy", [
        { type: "table", content: { headers: ["Jenis Health Check", "Cara", "Kegunaan"], rows: [
          ["ICMP (ping)", "Cek apakah server hidup", "Paling dasar, cepat"],
          ["TCP port", "Cek apakah port terbuka", "Service level check"],
          ["HTTP endpoint", "Cek /health, harapkan 200 OK", "Application level check"],
          ["Script", "Jalankan script kustom", "Complex health logic"],
        ]}},
        { type: "flow", content: ["Client", "Load Balancer", "Health Check → Server 1 (OK)", "Health Check → Server 2 (DOWN)", "→ Server 1 (saja)"] },
        { type: "tip", content: "Buat endpoint /health yang cek dependencies (database, cache, API downstream). Jika Redis mati, health check gagal — traffic tidak dikirim ke server yang rusak." },
      ], 2, 100),
      lab("Praktek: Simulasi Load Balancing", "Konfigurasi round-robin dengan HAProxy/NGINX", [
        { id: "s1", instruction: "Cek apakah HAProxy atau NGINX tersedia", hint: "which haproxy || which nginx || echo 'not installed'", validation: [{ type: "command_history", command: "which" }] },
        { id: "s2", instruction: "Cek port yang tersedia untuk simulasi", hint: "ss -tln | head -10", validation: [{ type: "command_history", command: "ss -tln" }] },
        { id: "s3", instruction: "Simulasi multiple backend dengan curl ke beda port", hint: "echo 'Simulasi: 3 backend server di port 8001, 8002, 8003'", validation: [{ type: "command_history", command: "echo" }] },
        { id: "s4", instruction: "Cek koneksi round-robin simulasi", hint: "for i in 1 2 3; do echo \"Server $i: $(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080 2>/dev/null || echo 'down')\"; done", validation: [{ type: "command_history", command: "for" }] },
        { id: "s5", instruction: "Cek IP source untuk sticky session simulasi", hint: "ip addr show | grep inet | head -5", validation: [{ type: "command_history", command: "ip addr" }] },
      ], 3, 200)
]

export default {
  title: "Load Balancing & High Availability",
  desc: "Load balancer, algoritma, health check, redundancy",
  order: 8,
  xpReward: 150,
  scenarios,
}
