import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Troubleshooting Methodology", "Pendekatan sistematis diagnosis masalah jaringan dari layer 1 sampai 7", [
        { type: "subtitle", content: "Mengapa Perlu Metodologi?" },
        { type: "text", content: "Saat jaringan bermasalah, reaksi pertama adalah panik dan coba-coba gonta-ganti konfigurasi. Ini berbahaya — bisa memperparah masalah. Metodologi troubleshooting memastikan langkah terukur, terdokumentasi, dan reproducible." },
        { type: "subtitle", content: "Bottom-Up vs Top-Down" },
        { type: "table", content: { headers: ["Pendekatan", "Cara", "Kapan"], rows: [
          ["Bottom-Up", "Mulai dari Layer 1 (fisik) naik ke atas", "Masalah total: tidak ada koneksi sama sekali"],
          ["Top-Down", "Mulai dari Layer 7 (aplikasi) turun ke bawah", "Satu aplikasi tertentu bermasalah"],
          ["Divide & Conquer", "Mulai dari layer tengah (3-4), lalu melebar", "Tim berpengalaman, gejala jelas"],
        ]}},
        { type: "subtitle", content: "Framework Troubleshooting" },
        { type: "flow", content: ["Identifikasi Gejala", "Teori Penyebab", "Uji Teori", "Buat Rencana Aksi", "Implementasi", "Verifikasi", "Dokumentasi"] },
        { type: "subtitle", content: "Rangkuman" },
        { type: "text", content: "Troubleshooting bukan tebakan — ikuti metodologi. Dokumentasikan setiap langkah. Jika ada perubahan, catat sebelum dan sesudah. Tim yang baik punya runbook untuk masalah umum." },
      ], 1, 100),
      lesson("Tools Diagnosis", "Ping, traceroute, tcpdump, mtr, wireshark — cara pakai dan interpretasi", [
        { type: "table", content: { headers: ["Tool", "Layer", "Fungsi", "Output Kunci"], rows: [
          ["ping", "3 (Network)", "Tes konektivitas ICMP", "packet loss %, RTT"],
          ["traceroute", "3 (Network)", "Lihat setiap hop", "Latency per hop, * * * (timeout)"],
          ["mtr", "3 (Network)", "Kombinasi ping + traceroute", "Loss% per hop real-time"],
          ["tcpdump", "2-4 (Link-Transport)", "Capture paket real-time", "Flags SYN/ACK, retransmit"],
          ["ss", "4 (Transport)", "Cek socket & koneksi", "State LISTEN/ESTAB, queue"],
          ["curl -v", "7 (Application)", "HTTP request detail", "DNS lookup, SSL handshake, status"],
        ]}},
        { type: "code", content: "# tcpdump: analisis TCP handshake\ntcpdump -i any -nn 'tcp port 80'\n# Output: Flags [S] (SYN), [S.] (SYN-ACK), [.] (ACK)\n# Retransmit: banyak '[R]' = packet loss\n\n# mtr: real-time hop analysis\nmtr -r -c 10 google.com\n# Loss di hop awal = masalah lokal\n# Loss di hop akhir = masalah remote" },
        { type: "tip", content: "Packet loss di traceroute tidak selalu berarti masalah. Banyak router prioritasikan forwarding, bukan response ICMP. Fokus pada RTT dan loss di hop terakhir." },
      ], 2, 100),
      lab("Praktek: Network Troubleshoot", "Gunakan tools diagnosis untuk analisis jaringan", [
        { id: "s1", instruction: "Cek semua interface network status", hint: "ip link show", validation: [{ type: "command_history", command: "ip link" }] },
        { id: "s2", instruction: "Tes konektivitas dasar", hint: "ping -c 4 localhost", validation: [{ type: "command_history", command: "ping" }] },
        { id: "s3", instruction: "Cek port listening", hint: "ss -tlnp", validation: [{ type: "command_history", command: "ss -tlnp" }] },
        { id: "s4", instruction: "Cek koneksi established", hint: "ss -tan | head -20", validation: [{ type: "command_history", command: "ss -tan" }] },
        { id: "s5", instruction: "Traceroute ke google", hint: "traceroute -n google.com", validation: [{ type: "command_history", command: "traceroute" }] },
        { id: "s6", instruction: "Cek DNS resolution", hint: "dig +short google.com", validation: [{ type: "command_history", command: "dig +short" }] },
        { id: "s7", instruction: "Cek HTTP response", hint: "curl -sI https://example.com 2>/dev/null | head -10", validation: [{ type: "command_history", command: "curl -sI" }] },
        { id: "s8", instruction: "Cek ARP cache dan routing", hint: "ip neigh && ip route show", validation: [{ type: "command_history", command: "ip neigh" }] },
      ], 3, 200),
      quiz("Kuis: Troubleshooting", "Uji pemahaman diagnosis jaringan",
        "Apa kelebihan mtr dibanding traceroute biasa?",
        ["Menunjukkan packet loss per hop secara real-time", "Lebih cepat", "Bisa capture paket", "Untuk HTTP saja"],
        0, "MTR mengkombinasikan ping dan traceroute, memberikan hasil loss% dan RTT per hop secara kontinu.", 4)
]

export default {
  title: "Network Troubleshooting",
  desc: "Diagnosis, metodologi, dan tools analisis masalah jaringan",
  order: 7,
  xpReward: 150,
  scenarios,
}
