import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Model OSI vs TCP/IP", "Tujuh lapisan OSI dan empat lapisan TCP/IP", [
        { type: "subtitle", content: "Mengapa Model Berlapis?" },
        { type: "text", content: "Jaringan komputer sangat kompleks. Agar manageable, fungsi jaringan dibagi menjadi lapisan-lapisan. Setiap lapisan punya tanggung jawab spesifik. Ini seperti organisasi: direktur tidak perlu tahu cara mengetik." },
        { type: "table", content: { headers: ["Layer OSI", "Nama", "Protokol", "Unit Data"], rows: [
          ["7", "Application", "HTTP, DNS, SSH, SMTP", "Data"],
          ["6", "Presentation", "SSL/TLS, JPEG", "Data"],
          ["5", "Session", "NetBIOS, RPC", "Data"],
          ["4", "Transport", "TCP, UDP", "Segment"],
          ["3", "Network", "IP, ICMP, ARP", "Packet"],
          ["2", "Data Link", "Ethernet, WiFi", "Frame"],
          ["1", "Physical", "Kabel, fiber, sinyal", "Bits"],
        ]}},
        { type: "subtitle", content: "Encapsulation" },
        { type: "flow", content: ["Data (Browser)", "HTTP Header", "TCP Header", "IP Header", "Ethernet Header", "Bits di kabel"] },
        { type: "text", content: "Setiap turun satu lapisan, ditambahkan header. Proses encapsulation seperti mengirim paket: tulis surat (data), amplop (L4), alamat (L3), kirim via pos (L2). Di penerima: decapsulation — buka header setiap lapisan." },
      ], 1, 100),
      lesson("TCP & UDP", "Perbedaan, three-way handshake, flow control", [
        { type: "grid", content: [
          { title: "TCP", desc: "Connection-oriented, reliable, sequencing. Cocok: HTTP, email, SSH.", icon: "🔗" },
          { title: "UDP", desc: "Connectionless, no guarantee, low latency. Cocok: DNS, VoIP, gaming.", icon: "⚡" },
        ]},
        { type: "subtitle", content: "Three-Way Handshake" },
        { type: "flow", content: ["Client: SYN", "Server: SYN-ACK", "Client: ACK", "Koneksi terbentuk"] },
        { type: "code", content: "# Analisis handshake dengan tcpdump\ntcpdump -i any -nn 'tcp port 80'\n# Output:\n# Flags [S]  seq=100  (SYN)\n# Flags [S.] seq=300 ack=101 (SYN-ACK)\n# Flags [.]  ack=301 (ACK)" },
        { type: "info", content: "Three-way handshake mencegah kebingungan akibat paket lama. Tapi overhead ini bikin TCP lebih lambat dari UDP untuk koneksi pendek." },
      ], 2, 100),
      lesson("Alat Analisis Jaringan", "Praktik: ss, ip, ping — command yang akan dipakai di lab", [
        { type: "subtitle", content: "Mengapa Perlu Alat Analisis Jaringan?" },
        { type: "text", content: "Jaringan adalah 'pipa' yang menghubungkan semua sistem. Kalau ada masalah (lambat, error, tidak bisa akses), kamu perlu tools untuk diagnosis. Tiga tools utama: <b>ss</b> (lihat koneksi/port), <b>ip</b> (lihat interface/routing), <b>ping</b> (tes koneksi)." },
        { type: "subtitle", content: "1. ss — Socket Statistics (Lihat Koneksi & Port)" },
        { type: "text", content: "Bayangkan ss seperti 'CCTV' yang menunjukkan semua koneksi jaringan masuk/keluar sistem. Setiap baris = satu koneksi atau satu port yang menunggu." },
        { type: "table", content: { headers: ["Perintah", "Fungsi", "Contoh Output"], rows: [
          ["ss -tln", "Port TCP yang menunggu koneksi", "LISTEN 0.0.0.0:22 (SSH)"],
          ["ss -tan", "Koneksi TCP yang sedang aktif", "ESTAB 192.168.1.5:22 → 10.0.0.2:54321"],
          ["ss -uan", "Port UDP yang menunggu", "UNCONN 127.0.0.1:53 (DNS)"],
        ]}},
        { type: "code", content: "# ss -tln\n# -t = TCP, -l = listening (port yg nunggu), -n = numeric (jangan terjemahin nama port)\n# Output: LISTEN  0.0.0.0:22 → SSH terbuka ke SEMUA IP\n#          LISTEN  127.0.0.1:5432 → PostgreSQL hanya lokal\n\n# ss -tan\n# -a = all (termasuk established), -n = numeric\n# Output: ESTAB  → koneksi aktif\n#          TIME-WAIT → koneksi yg baru ditutup" },
        { type: "subtitle", content: "2. ip — Lihat Interface & Routing" },
        { type: "text", content: "ip adalah 'pengganti ifconfig' modern. Satu tool untuk lihat IP address, routing table, ARP table, statistik interface. Format dasar: <b>ip [objek] [perintah]</b>" },
        { type: "table", content: { headers: ["Perintah", "Fungsi", "Contoh"], rows: [
          ["ip addr", "Lihat IP semua interface", "eth0: 192.168.1.10/24, lo: 127.0.0.1/8"],
          ["ip route", "Lihat rute jaringan", "default via 192.168.1.1 (gateway)"],
          ["ip neigh", "Lihat tabel ARP (IP ↔ MAC)", "192.168.1.1 dev eth0 lladdr aa:bb:cc:dd:ee:ff"],
          ["ip -s link", "Lihat statistik (packet masuk/keluar, error)", "RX: packets 500, errors 0, dropped 0"],
          ["ip link show", "Lihat detail interface + MTU", "eth0 mtu 1500, lo mtu 65536"],
        ]}},
        { type: "code", content: "# ip addr  → lihat semua interface & IP\n# 1: lo: <LOOPBACK,UP> inet 127.0.0.1/8  ← loopback (komunikasi internal)\n# 2: eth0: <BROADCAST,UP> inet 192.168.1.10/24  ← ethernet (jaringan nyata)\n\n# ip route → lihat kemana paket dikirim\n# default via 192.168.1.1 dev eth0  ← gateway ke internet\n# 192.168.1.0/24 dev eth0  ← jaringan lokal langsung" },
        { type: "subtitle", content: "3. ping — Tes Koneksi Dasar (ICMP)" },
        { type: "text", content: "ping mengirim paket ICMP Echo Request ke host tujuan, lalu menunggu balasan. Berguna untuk:<br>- Cek apakah host tujuan hidup<br>- Ukur latensi (waktu bolak-balik)<br>- Deteksi packet loss" },
        { type: "code", content: "# ping -c 4 localhost\n# -c 4 = kirim 4 paket lalu berhenti (tanpa -c, ping terus sampai Ctrl+C)\n\n# Output:\n# 64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.032ms\n# --- ping statistics ---\n# 4 packets transmitted, 4 received, 0% packet loss\n#                               ^ 0% = sempurna! >0% = ada masalah" },
        { type: "subtitle", content: "4. Pipe | dan grep — Filter Output" },
        { type: "text", content: "Seringkali output perintah terlalu panjang. Pipe (|) mengirim output ke perintah lain, grep mencari kata kunci." },
        { type: "code", content: "# | (pipe) = sambung output kiri ke input kanan\n# grep = cari baris yang mengandung kata tertentu\n\n# Contoh: cari MTU dari semua interface\nip link show | grep mtu\n#               ^ output ip link dikirim ke grep, cari baris berisi 'mtu'\n# Output: 1: lo: ... mtu 65536\n#         2: eth0: ... mtu 1500" },
        { type: "tip", content: "Di lab nanti, kamu akan coba semua command di atas satu per satu. Coba variasikan flag-nya — misal ss -tln vs ss -tuln, lihat perbedaannya!" },
      ], 3, 100),
      lab("Praktek: TCP/IP Tools", "Analisis jaringan dengan ss, ip, ping", [
        { id: "s1", instruction: "Lihat semua port TCP yang sedang menunggu koneksi (listening)", why: "ss (socket statistics) adalah tools modern pengganti netstat. -t=TCP, -l=listening, -n=numeric. Service yang listening = pintu masuk ke sistem — penting untuk audit.", hint: "ss -tln", expectedOutput: "State   Recv-Q  Send-Q   Local Address:Port    Peer Address:Port\nLISTEN  0       ...        0.0.0.0:22           0.0.0.0:*\nLISTEN  0       ...        127.0.0.1:5432        0.0.0.0:*", explanation: "Port 22 (SSH) listening di semua IP (0.0.0.0). Port 5432 (PostgreSQL) hanya di localhost. 0.0.0.0 = terbuka untuk semua koneksi. 127.0.0.1 = hanya lokal.", validation: [{ type: "command_history", command: "ss -tln" }] },
        { id: "s2", instruction: "Cek koneksi TCP yang sedang aktif (established)", why: "established = koneksi yang benar-benar terhubung. Mengetahui siapa yang terhubung ke sistem kita penting untuk deteksi akses mencurigakan.", hint: "ss -tan", expectedOutput: "State       Recv-Q  Send-Q   Local Address:Port      Peer Address:Port\nESTAB       0       ...       192.168.1.5:22          10.0.0.2:54321\n... (koneksi aktif lainnya)", explanation: "ESTAB = koneksi aktif. Local = IP+port kita. Peer = IP+port lawan. Jika ada koneksi dari IP asing yang tidak dikenal, bisa jadi indikasi serangan.", validation: [{ type: "command_history", command: "ss -tan" }] },
        { id: "s3", instruction: "Cek socket UDP yang listening", why: "UDP berbeda dari TCP — tidak ada handshake, tidak ada koneksi. Service UDP (DNS, DHCP) tetap 'mendengarkan' meski tanpa koneksi formal.", hint: "ss -uan", expectedOutput: "State       Recv-Q  Send-Q   Local Address:Port      Peer Address:Port\nUNCONN      0       ...        127.0.0.1:53           0.0.0.0:*\n...", explanation: "UNCONN = unconnected (UDP tidak punya state connected seperti TCP). Port 53 = DNS resolver. UDP cocok untuk query cepat karena tanpa overhead handshake.", validation: [{ type: "command_history", command: "ss -uan" }] },
        { id: "s4", instruction: "Cek semua interface jaringan dan IP address", why: "'ip addr' menampilkan semua interface (eth0, lo, wlan0) dan IP masing-masing. Penting: interface mana yang terhubung ke internet? IP berapa?", hint: "ip addr show", expectedOutput: "1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500\n    inet 192.168.1.10/24 brd ...", explanation: "lo = loopback (127.0.0.1 — komunikasi internal). eth0 = ethernet (koneksi ke jaringan). inet = IPv4. /24 = subnet mask. UP = interface aktif.", validation: [{ type: "command_history", command: "ip addr" }] },
        { id: "s5", instruction: "Tes koneksi ke localhost dengan ping (ICMP)", why: "ping mengirim paket ICMP Echo Request dan tunggu balasan. Berguna untuk tes konektivitas dasar: apakah stack TCP/IP berfungsi? Apakah host tujuan hidup?", hint: "ping -c 4 localhost", expectedOutput: "PING localhost (127.0.0.1) 56(84) bytes of data.\n64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.032 ms\n...\n--- localhost ping statistics ---\n4 packets transmitted, 4 received, 0% packet loss", explanation: "4 packets transmitted, 4 received, 0% loss = koneksi sempurna. time=0.032ms = latensi sangat rendah (karena loopback). Packet loss > 0% menandakan masalah jaringan.", validation: [{ type: "command_history", command: "ping" }] },
        { id: "s6", instruction: "Cek Maximum Transmission Unit (MTU) interface", why: "MTU adalah ukuran paket maksimum yang bisa dikirim. Kebanyakan jaringan: 1500 byte. MTU terlalu besar bisa sebabkan fragmentasi atau packet loss.", hint: "ip link show | grep mtu", expectedOutput: "1: lo: <LOOPBACK,UP> mtu 65536\n2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500", explanation: "lo punya MTU 65536 (loopback — paket besar tidak masalah). eth0 MTU 1500 (standar ethernet). Jika MTU tidak cocok antar router, koneksi bisa bermasalah (PMTUD).", validation: [{ type: "command_history", command: "mtu" }] },
      ], 4, 200),
      quiz("Kuis: TCP/IP", "Uji pemahaman TCP", "Tujuan three-way handshake?", ["Menyepakati initial sequence number", "Mengirim data pertama", "Menutup koneksi", "Cek kecepatan"], 0, "Three-way handshake menyepakati ISN di kedua sisi.", 5)
]

export default {
  title: "TCP/IP & OSI Model",
  desc: "Protokol jaringan, encapsulation, model referensi",
  order: 1,
  xpReward: 150,
  scenarios,
}
