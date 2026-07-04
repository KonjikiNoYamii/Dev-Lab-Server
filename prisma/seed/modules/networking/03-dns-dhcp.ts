import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Cara Kerja DNS", "Recursive resolver, root server, TLD, authoritative", [
        { type: "subtitle", content: "Mengapa DNS?" },
        { type: "text", content: "Manusia mudah ingat kata (example.com) tapi sulit ingat angka (93.184.216.34). DNS adalah 'buku telepon internet' — terjemahkan domain ke IP." },
        { type: "flow", content: ["Browser", "Resolver (8.8.8.8)", "Root Server", "TLD (.com)", "Authoritative", "IP Address"] },
        { type: "table", content: { headers: ["Record", "Fungsi", "Contoh"], rows: [
          ["A", "IPv4 address", "93.184.216.34"],
          ["AAAA", "IPv6 address", "2606:2800:220::1"],
          ["CNAME", "Alias domain", "www → example.com"],
          ["MX", "Mail server", "mail.example.com"],
          ["TXT", "Text (SPF, DKIM)", "v=spf1 include:_spf.google.com"],
        ]}},
        { type: "code", content: "# Query DNS\ndig google.com              # A record\ndig google.com MX           # Mail server\ndig -x 8.8.8.8             # Reverse DNS\ndig +trace google.com       # Setiap langkah resolusi" },
      ], 1, 100),
      lesson("DHCP", "Dynamic Host Configuration Protocol", [
        { type: "subtitle", content: "Apa itu DHCP?" },
        { type: "text", content: "Bayangkan setiap connect WiFi harus manual isi IP, subnet, gateway, DNS. Merepotkan. DHCP memberikan konfigurasi network otomatis via proses DORA." },
        { type: "flow", content: ["DISCOVER (client broadcast)", "OFFER (server tawarkan IP)", "REQUEST (client terima)", "ACKNOWLEDGE (server konfirmasi)"] },
        { type: "text", content: "DHCP memberikan lebih dari IP: subnet mask, gateway, DNS, lease time. Setelah 50% lease time, client akan perpanjang." },
      ], 2, 100),
      lab("Praktek: DNS Query", "Gunakan dig dan nslookup", [
        { id: "s1", instruction: "Resolve domain", hint: "nslookup google.com", validation: [{ type: "command_history", command: "nslookup" }] },
        { id: "s2", instruction: "Dig short (hanya IP)", hint: "dig +short google.com", validation: [{ type: "command_history", command: "dig +short" }] },
        { id: "s3", instruction: "Cek MX record", hint: "dig google.com MX", validation: [{ type: "command_history", command: "dig" }] },
        { id: "s4", instruction: "Reverse DNS", hint: "dig -x 8.8.8.8", validation: [{ type: "command_history", command: "dig -x" }] },
        { id: "s5", instruction: "Cek resolv.conf", hint: "cat /etc/resolv.conf", validation: [{ type: "command_history", command: "/etc/resolv.conf" }] },
      ], 3, 200)
]

export default {
  title: "DNS & DHCP",
  desc: "Domain Name System dan DHCP",
  order: 3,
  xpReward: 150,
  scenarios,
}
