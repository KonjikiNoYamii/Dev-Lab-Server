import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Cyber Security Foundations", "CIA Triad, AAA, STRIDE, prinsip keamanan", [
        { type: "subtitle", content: "Mengapa Cyber Security?" },
        { type: "text", content: "Bayangkan data karyawan, database pelanggan, rahasia perusahaan bocor semua. Atau server tiba-tiba lumpuh karena ransomware. Cyber security bukan hanya tentang teknologi — ini tentang melindungi bisnis, reputasi, dan kepercayaan." },
        { type: "grid", content: [
          { title: "Confidentiality", desc: "Data hanya diakses yang berwenang. Enkripsi + access control.", icon: "🔒" },
          { title: "Integrity", desc: "Data tidak diubah tanpa izin. Hashing + digital signature.", icon: "✅" },
          { title: "Availability", desc: "Sistem tersedia saat dibutuhkan. Redundancy + backup.", icon: "⚡" },
        ]},
        { type: "subtitle", content: "STRIDE Threat Model (Microsoft)" },
        { type: "table", content: { headers: ["Ancaman", "Deskripsi", "Contoh"], rows: [
          ["Spoofing", "Memalsukan identitas", "Phishing email, IP spoofing"],
          ["Tampering", "Mengubah data", "SQL injection, MITM"],
          ["Repudiation", "Menyangkal aksi", "Tidak ada audit log"],
          ["Info Disclosure", "Kebocoran informasi", "Data breach, directory listing"],
          ["Denial of Service", "Ganggu ketersediaan", "DDoS, ransomware"],
          ["Elevation of Priv", "Naikkan hak akses", "Privilege escalation, zero-day"],
        ]}},
        { type: "tip", content: "Prinsip <b>Least Privilege</b>: beri akses minimum yang diperlukan. User biasa tidak perlu sudo. Admin tidak perlu akses ke semua server. <b>Defense in Depth</b>: lapisan keamanan berlapis." },
        { type: "subtitle", content: "Rangkuman" },
        { type: "text", content: "CIA triad adalah fondasi. STRIDE membantu identifikasi ancaman. Defense in Depth memastikan jika satu lapisan tembus, masih ada lapisan lain." },
      ], 1, 100),
      lesson("Risk Management", "Identifikasi, analisis, mitigasi, dan monitoring risiko keamanan", [
        { type: "table", content: { headers: ["Tahap", "Aktivitas", "Output"], rows: [
          ["Identification", "Identifikasi aset, ancaman, kerentanan", "Risk register"],
          ["Analysis", "Hitung probability (1-5) & impact (1-5)", "Risk score = P × I"],
          ["Evaluation", "Bandingkan dengan risk appetite", "Prioritas risiko"],
          ["Treatment", "Mitigate (kurangi), Transfer (asuransi), Avoid (hindari), Accept (terima)", "Action plan"],
          ["Monitoring", "Review berkala, deteksi risiko baru", "Updated risk register"],
        ]}},
        { type: "info", content: "Contoh: risiko 'database tanpa backup'. Probability: 4 (sering maintenance). Impact: 5 (data hilang total). Score: 20. Treatment: Mitigate — setup backup otomatis harian." },
      ], 2, 100),
      lesson("Alat Audit Keamanan Linux", "Praktik: file sistem, awk, find, systemctl, ss, iptables — command yang akan dipakai di lab", [
        { type: "subtitle", content: "Mengapa Perlu Belajar Tools Ini?" },
        { type: "text", content: "Security audit tanpa tools seperti detektif tanpa kaca pembesar. Kamu harus bisa 'baca' sistem Linux: siapa user-nya, service apa yang jalan, port apa yang terbuka, apakah ada backdoor. Semua tools di sini GRATIS dan sudah terinstall di lab." },
        { type: "subtitle", content: "1. /etc/passwd — Daftar Semua User" },
        { type: "text", content: "File <b>/etc/passwd</b> berisi daftar semua user di sistem. Setiap baris = 1 user, formatnya:<br><code>nama_user:x:UID:GID:deskripsi:/home/dir:/bin/bash</code><br>Kolom dipisah oleh tanda <b>:</b> (colon). Kolom ke-3 adalah UID (User ID). UID 0 = root (super admin)." },
        { type: "code", content: "# Contoh isi /etc/passwd\nroot:x:0:0:root:/root:/bin/bash\n  ^   ^\n  |   UID=0 = root\n  nama user\n\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nkamu:x:1000:1000:Kamu:/home/kamu:/bin/bash\n  ^\n  UID=1000 = user biasa" },
        { type: "subtitle", content: "2. awk — Alat Baca Kolom di File" },
        { type: "text", content: "Bayangkan file /etc/passwd seperti tabel Excel dengan kolom dipisah titik dua (:). Awk adalah alat untuk 'ambil kolom tertentu' dari file tabel.<br><br>Struktur command:<br><code>awk -F':' 'kondisi{print $kolom}' namafile</code><br>- <b>-F':'</b> = kolom dipisah oleh titik dua<br>- <b>$3==0</b> = kondisi: kolom ke-3 sama dengan 0<br>- <b>{print $1}</b> = kalau kondisi true, cetak kolom ke-1" },
        { type: "table", content: { headers: ["Bagian Command", "Artinya"], rows: [
          ["awk", "Nama program"],
          ["-F:", "Kolom dipisah tanda titik dua (:) — seperti split di Excel"],
          ["'$3==0{print $1}'", "Cari baris dimana kolom3 = 0, lalu cetak kolom1"],
          ["/etc/passwd", "File yang mau dibaca"],
        ]}},
        { type: "code", content: "# Contoh: awk -F: '$3==0{print $1}' /etc/passwd\n# Artinya: di file /etc/passwd, pisah kolom pakai ':',\n# lalu cari baris dimana kolom-3 (UID) = 0,\n# kalau ketemu cetak kolom-1 (nama user).\n\n# Output: root\n# (karena hanya root yang punya UID 0)" },
        { type: "subtitle", content: "3. find — Cari File dengan Kriteria" },
        { type: "text", content: "find adalah 'search engine' untuk file Linux. Kamu bisa cari file berdasarkan nama, ukuran, jenis, izin akses, dll.<br><br>Struktur: <b>find [folder] [kriteria] [aksi]</b>" },
        { type: "code", content: "# Cari file dengan permission SUID (set user ID)\nfind / -perm -4000 -type f 2>/dev/null | head -10\n#          ^        ^        ^          ^\n#   dari root   izin    tipe file   sembunyiin error\n#             -4000 = SUID\n# SUID = file bisa jalan dengan hak pemilik (biasanya root)" },
        { type: "info", content: "SUID (Set User ID) adalah permission khusus. File SUID berjalan seolah-olah dijalankan oleh pemiliknya (root). Contoh sah: /usr/bin/sudo, /usr/bin/passwd. Tapi attacker juga suka pakai SUID untuk naikkan akses." },
        { type: "subtitle", content: "4. systemctl — Kelola Service" },
        { type: "text", content: "systemctl adalah 'remote control' untuk service di Linux. Kamu bisa lihat service mana yang berjalan, stop, start, restart.<br><br><code>systemctl list-units --type=service --state=running</code> = tampilkan semua service yang sedang aktif." },
        { type: "code", content: "# systemctl adalah perintah utama untuk mengelola service\n# Contoh: lihat status SSH\nsystemctl status sshd\n\n# Contoh: lihat semua service yang berjalan\nsystemctl list-units --type=service --state=running | head -15" },
        { type: "subtitle", content: "5. ss — Lihat Port & Koneksi" },
        { type: "text", content: "ss (socket statistics) adalah jendela ke semua koneksi jaringan di sistem. Port yang 'listening' = pintu terbuka ke sistem.<br><br><code>ss -tuln</code> = tampilkan semua port yang menunggu koneksi (l) dalam format angka (n), baik TCP (t) maupun UDP (u)." },
        { type: "code", content: "# ss -tuln\n# -t = TCP (koneksi yang handal)\n# -u = UDP (koneksi cepat tanpa jaminan)\n# -l = listening (port yang menunggu)\n# -n = numeric (jangan terjemahin nama port)\n\n# Contoh output:\n# LISTEN  0.0.0.0:22   -> SSH terbuka ke semua IP\n# LISTEN  127.0.0.1:5432 -> PostgreSQL hanya lokal" },
        { type: "subtitle", content: "6. iptables — Firewall Linux" },
        { type: "text", content: "iptables adalah firewall bawaan Linux. Dia menentukan paket data mana yang boleh masuk (INPUT), keluar (OUTPUT), atau diteruskan (FORWARD).<br><br>Policy DEFAULT di chain INPUT menentukan: apakah semua koneksi masuk diizinkan (ACCEPT) atau ditolak (DROP)?" },
        { type: "code", content: "# iptables -L -n -v\n# -L = list rules\n# -n = numeric (jangan resolve hostname)\n# -v = verbose (detail)\n\n# Perhatikan baris PERTAMA:\n# Chain INPUT (policy ACCEPT)  <- TIDAK AMAN!\n# Chain INPUT (policy DROP)    <- AMAN (harus buka port manual)" },
      ], 3, 100),
      lab("Praktek: Security Audit Dasar", "Audit keamanan dasar sistem Linux", [
        { id: "s1", instruction: "Cari user selain root yang memiliki UID 0", why: "Di Linux, root adalah satu-satunya user dengan UID 0 (akses penuh ke sistem). Jika ada user lain dengan UID 0, itu indikasi backdoor — seseorang telah memberikan akses root ke user biasa.", hint: "awk -F: '$3==0{print $1}' /etc/passwd", expectedOutput: "root", explanation: "Jika hanya 'root' yang muncul, aman. Jika muncul 'toor', 'admin', atau nama lain — segera investigasi! Itu bisa berarti sistem sudah dikompromikan.", validation: [{ type: "command_history", command: "$3==0" }] },
        { id: "s2", instruction: "Cari user yang tidak memiliki password", why: "User tanpa password (field kosong atau '!' di /etc/shadow) bisa login tanpa autentikasi. Ini lubang keamanan besar — siapa pun bisa masuk sebagai user itu.", hint: "awk -F: '($2==\"\"||$2==\"!\"){print $1}' /etc/shadow 2>/dev/null || echo 'no access'", expectedOutput: "daemon\nbin\nsys\n... (atau 'no access' jika tidak bisa baca)", explanation: "Di sistem Linux modern, /etc/shadow hanya bisa dibaca root. User seperti daemon, bin, sys biasanya punya '!' atau '*' — artinya login dinonaktifkan, AMAN. Tapi jika ada user reguler dengan '!' atau kosong, itu berbahaya.", validation: [{ type: "command_history", command: "$2==" }] },
        { id: "s3", instruction: "Cari file SUID (Set User ID) — potensi privilege escalation", why: "File SUID berjalan dengan hak pemiliknya (biasanya root), bukan user yang menjalankan. Attacker sering eksploitasi SUID untuk naikkan akses dari user biasa ke root.", hint: "find / -perm -4000 -type f 2>/dev/null | head -10", expectedOutput: "/usr/bin/su\n/usr/bin/sudo\n/usr/bin/passwd\n/usr/bin/mount\n... (10 file SUID pertama)", explanation: "sudo, su, passwd adalah file SUID yang SAH — memang perlu akses root. Tapi jika ada file mencurigakan di /tmp atau /home yang SUID, itu indikasi serangan.", validation: [{ type: "command_history", command: "4000" }] },
        { id: "s4", instruction: "Cek semua service systemd yang sedang berjalan", why: "Service yang tidak dikenal bisa jadi malware, backdoor, atau crypto miner. Audit service membantu mendeteksi aktivitas mencurigakan.", hint: "systemctl list-units --type=service --state=running | head -15", expectedOutput: "UNIT                     LOAD   ACTIVE SUB\nsshd.service             loaded active running\ncron.service             loaded active running\n... (15 baris service aktif)", explanation: "Perhatikan: apakah ada service dengan nama aneh (misal 'systemd-update', 'mysql-backdoor')? Service legitimate biasanya: sshd, cron, nginx, docker, systemd-*.", validation: [{ type: "command_history", command: "systemctl" }] },
        { id: "s5", instruction: "Cek port TCP/UDP yang terbuka (listening)", why: "Setiap port terbuka = pintu masuk potensial ke sistem. Semakin banyak port, semakin besar surface area serangan. Hanya port yang diperlukan yang boleh terbuka.", hint: "ss -tuln", expectedOutput: "Netid  State   Recv-Q  Send-Q  Local Address:Port\nudp    UNCONN  0       0       127.0.0.1:53\nudp    UNCONN  0       0       0.0.0.0:68\ntcp    LISTEN  0       128     0.0.0.0:22\ntcp    LISTEN  0       128     127.0.0.1:5432", explanation: "SSH (port 22) terbuka ke semua IP — wajar untuk server. PostgreSQL (5432) hanya di localhost — aman. Jika ada port tidak dikenal terbuka ke 0.0.0.0, curigai.", validation: [{ type: "command_history", command: "ss -tuln" }] },
        { id: "s6", instruction: "Cek aturan firewall (iptables)", why: "Firewall adalah garis pertahanan pertama. iptables mengontrol paket mana yang diizinkan/ditolak. Pastikan policy default-nya DROP atau REJECT, bukan ACCEPT.", hint: "iptables -L -n -v 2>/dev/null | head -20", expectedOutput: "Chain INPUT (policy ACCEPT ...)\n pkts bytes target     prot opt in     out     source       destination\n...\nChain FORWARD (policy ACCEPT ...)\n...\nChain OUTPUT (policy ACCEPT ...)\n...", explanation: "Jika policy ACCEPT di INPUT, artinya SEMUA koneksi masuk diizinkan — TIDAK AMAN. Idealnya: policy DROP, lalu buka port spesifik (22, 80, 443) dengan aturan allow.", validation: [{ type: "command_history", command: "iptables -L" }] },
      ], 4, 200, "/root", true, {
        "etc/passwd": "root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nbin:x:2:2:bin:/bin:/usr/sbin/nologin\nsys:x:3:3:sys:/dev:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nbackup:x:34:34:backup:/var/backups:/usr/sbin/nologin\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n",
        "etc/shadow": "root:$6$rounds=4096$saltsalt$longhash:19000:0:99999:7::::\ndaemon:*:19000:0:99999:7::::\nbin:*:19000:0:99999:7::::\nsys:*:19000:0:99999:7::::\nwww-data::19000:0:99999:7::::\nbackup:!:19000:0:99999:7::::\nnobody:*:19000:0:99999:7::::\n",
        "etc/ssh/ssh_host_rsa_key": "-----BEGIN OPENSSH PRIVATE KEY-----\n(simulated key — not real)\n-----END OPENSSH PRIVATE KEY-----\n",
        "etc/ssh/ssh_host_rsa_key.pub": "ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC... root@devlab\n",
      }),
      quiz("Kuis: Security Fundamentals", "Uji pemahaman dasar keamanan",
        "Apa yang dilindungi oleh Integrity dalam CIA triad?",
        ["Data tidak diubah tanpa izin", "Data hanya untuk yang berwenang", "Sistem tersedia", "Koneksi aman"],
        0, "Integrity menggunakan hashing (SHA-256) dan digital signature untuk verifikasi data tidak berubah.", 5)
]

export default {
  title: "Security Fundamentals",
  desc: "CIA triad, threat modeling, risk management, security principles",
  order: 1,
  xpReward: 150,
  scenarios,
}
