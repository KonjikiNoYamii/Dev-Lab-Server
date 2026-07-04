import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("IPv6 Addressing Deep Dive", "Format 128-bit, notasi heksadesimal, jenis address", [
        { type: "subtitle", content: "Mengapa IPv6?" },
        { type: "text", content: "IPv4 hanya ~4.3 miliar address — tidak cukup untuk populasi 8 miliar + IoT. IPv6: 340 undecillion address (2^128). Setiap orang bisa punya miliaran IP." },
        { type: "table", content: { headers: ["Aspek", "IPv4", "IPv6"], rows: [
          ["Bit", "32", "128"],
          ["Format", "192.168.1.1 (dotted decimal)", "2001:db8::1 (hex, colon)"],
          ["Total Address", "~4.3 miliar", "~340 undecillion"],
          ["NAT", "Umum", "Tidak perlu (native)"],
          ["Header", "Variable length", "Fixed 40 bytes (lebih cepat)"],
          ["Security", "IPSec opsional", "IPSec built-in"],
        ]}},
        { type: "subtitle", content: "Jenis IPv6 Address" },
        { type: "grid", content: [
          { title: "Unicast", desc: "Satu interface. Global (2000::/3), Unique Local (fd00::/8), Link-Local (fe80::/10).", icon: "↔️" },
          { title: "Multicast", desc: "Satu ke banyak (ff00::/8). Ganti broadcast IPv4.", icon: "📡" },
          { title: "Anycast", desc: "Satu address ke banyak device, routing ke terdekat.", icon: "🎯" },
        ]},
        { type: "code", content: "# IPv6 address example\n# 2001:0db8:85a3:0000:0000:8a2e:0370:7334\n# Bisa disingkat:\n# 2001:db8:85a3::8a2e:370:7334\n# (hilangkan leading zero, satu grup :: kompresi)\n\n# Cek IPv6 di sistem\nip -6 addr show\nip -6 route show\nss -tln6  # Socket IPv6 saja" },
        { type: "tip", content: "Link-Local address (fe80::/10) otomatis dibuat setiap interface. Gunakan untuk routing lokal. Tidak bisa di-route." },
      ], 1, 100),
      lesson("Transisi ke IPv6", "Dual stack, tunneling, NAT64", [
        { type: "flow", content: ["Aplikasi", "Dual Stack (IPv4 + IPv6)", "Network IPv4", "Network IPv6"] },
        { type: "table", content: { headers: ["Metode", "Cara", "Kapan"], rows: [
          ["Dual Stack", "Kedua stack berjalan bersamaan", "Paling direkomendasikan"],
          ["Tunneling (6to4)", "IPv6 dienkapsulasi dalam IPv4", "Transisi, tidak ada native IPv6"],
          ["NAT64/DNS64", "IPv6-only client akses IPv4 server", "Client IPv6-only"],
        ]}},
      ], 2, 100),
      lab("Praktek: IPv6", "Eksplorasi dan konfigurasi IPv6 dasar", [
        { id: "s1", instruction: "Cek IPv6 address interface", hint: "ip -6 addr show", validation: [{ type: "command_history", command: "ip -6 addr" }] },
        { id: "s2", instruction: "Cek IPv6 routing table", hint: "ip -6 route show", validation: [{ type: "command_history", command: "ip -6 route" }] },
        { id: "s3", instruction: "Cek socket IPv6", hint: "ss -tln6", validation: [{ type: "command_history", command: "ss -tln6" }] },
        { id: "s4", instruction: "Ping6 ke localhost", hint: "ping6 -c 2 ::1 2>/dev/null || ping -6 -c 2 ::1 2>/dev/null || echo 'IPv6 ping not available'", validation: [{ type: "command_history", command: "ping6" }] },
        { id: "s5", instruction: "DNS lookup IPv6 (AAAA record)", hint: "dig google.com AAAA +short", validation: [{ type: "command_history", command: "AAAA" }] },
        { id: "s6", instruction: "Cek /etc/hosts untuk IPv6", hint: "grep -i ipv6 /etc/hosts || cat /etc/hosts | grep '::1'", validation: [{ type: "command_history", command: "/etc/hosts" }] },
      ], 3, 200)
]

export default {
  title: "IPv6",
  desc: "IPv6 addressing, jenis address, transisi dari IPv4",
  order: 11,
  xpReward: 150,
  scenarios,
}
