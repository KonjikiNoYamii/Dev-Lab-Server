import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("IPv4 Addressing", "Struktur IP, kelas, public vs private", [
        { type: "table", content: { headers: ["Kelas", "Range", "Default Mask", "Host per Network"], rows: [
          ["A", "1.0.0.0 - 126.255.255.255", "/8", "16,777,214"],
          ["B", "128.0.0.0 - 191.255.255.255", "/16", "65,534"],
          ["C", "192.0.0.0 - 223.255.255.255", "/24", "254"],
        ]}},
        { type: "grid", content: [
          { title: "Loopback (127.0.0.0/8)", desc: "localhost — tes stack TCP/IP lokal.", icon: "🔄" },
          { title: "Private (RFC 1918)", desc: "10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. Tidak bisa di-route internet.", icon: "🔒" },
        ]},
        { type: "tip", content: "Rumus host usable: 2^(32-CIDR) - 2. Contoh /26: 2^(32-26) - 2 = 64 - 2 = 62 host. Dikurangi network & broadcast." },
      ], 1, 100),
      lab("Praktek: IP & Subnet", "Cek konfigurasi IP", [
        { id: "s1", instruction: "Lihat alamat IP semua interface jaringan", why: "Setiap interface (LAN, WiFi, loopback) punya IP sendiri. Kamu perlu tahu IP perangkatmu untuk konfigurasi jaringan, SSH, atau debugging.", hint: "ip addr", expectedOutput: "1: lo: <LOOPBACK,UP> ...\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP> ...\n    inet 192.168.1.10/24 brd 192.168.1.255 scope global eth0", explanation: "Perhatikan format 'IP/CIDR': 192.168.1.10/24 = IP 192.168.1.10 dengan subnet mask 255.255.255.0 (/24 = 24 bit network, 8 bit host).", validation: [{ type: "command_history", command: "ip addr" }] },
        { id: "s2", instruction: "Lihat tabel routing (kemana paket dikirim)", why: "Routing table menentukan: ke mana paket harus dikirim berdasarkan IP tujuan. Tanpa routing yang benar, paket tidak sampai ke tujuan.", hint: "ip route", expectedOutput: "default via 192.168.1.1 dev eth0\n192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.10", explanation: "Baris 'default' = gateway: semua paket ke internet dikirim ke 192.168.1.1 (router). Baris kedua: paket ke 192.168.1.0/24 langsung dikirim via eth0 (LAN lokal).", validation: [{ type: "command_history", command: "ip route" }] },
        { id: "s3", instruction: "Lihat tabel ARP (hubungan IP ↔ MAC address)", why: "ARP (Address Resolution Protocol) memetakan IP address ke MAC address fisik. Tanpa ARP, komputer tidak tahu ke mana harus mengirim frame ethernet.", hint: "ip neigh", expectedOutput: "192.168.1.1 dev eth0 lladdr aa:bb:cc:dd:ee:ff STALE\n192.168.1.5 dev eth0 lladdr 11:22:33:44:55:66 REACHABLE", explanation: "lladdr = MAC address hardware. REACHABLE = entri valid. STALE = sudah kadaluarsa, butuh refresh. ARP penting: spoofing ARP adalah teknik serangan MITM.", validation: [{ type: "command_history", command: "ip neigh" }] },
        { id: "s4", instruction: "Lihat statistik setiap interface (packet, error, drop)", why: "Statistik interface menunjukkan apakah ada masalah hardware: packet errors, drops, overruns. Jika error tinggi, ada masalah fisik atau konfigurasi.", hint: "ip -s link", expectedOutput: "1: lo: ...\n    RX: bytes  packets  errors  dropped  ...\n    TX: bytes  packets  errors  dropped  ...\n2: eth0: ...\n    RX: ...", explanation: "RX = received (data masuk). TX = transmitted (data keluar). errors = frame error (kabel rusak/noise). dropped = buffer penuh. Jika errors > 0 banyak, cek kabel jaringan.", validation: [{ type: "command_history", command: "ip -s link" }] },
        { id: "s5", instruction: "Cari default gateway (pintu ke internet)", why: "Default gateway adalah router yang menghubungkan jaringan lokal ke internet. Tanpa gateway, kamu bisa akses LAN tapi tidak internet.", hint: "ip route | grep default", expectedOutput: "default via 192.168.1.1 dev eth0", explanation: "192.168.1.1 adalah IP router/modem kamu. Semua traffic internet melewati IP ini. Jika tidak ada baris 'default', kamu tidak punya koneksi internet.", validation: [{ type: "command_history", command: "grep default" }] },
      ], 2, 200),
      quiz("Kuis: Subnetting", "Uji pemahaman subnet", "Jumlah host usable di /26?", ["62", "64", "126", "30"], 0, "/26 = 2^(32-26) - 2 = 64 - 2 = 62 host usable.", 3)
]

export default {
  title: "IP Addressing & Subnetting",
  desc: "IPv4, CIDR, subnet mask, VLSM",
  order: 2,
  xpReward: 150,
  scenarios,
}
