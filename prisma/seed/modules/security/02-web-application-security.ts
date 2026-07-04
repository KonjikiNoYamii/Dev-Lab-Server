import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Alat Web Audit", "Praktik: curl, grep, pipe, head, tail — command yang akan dipakai di lab", [
        { type: "subtitle", content: "Mengapa Perlu Alat Web Audit?" },
        { type: "text", content: "Sebelum memahami kerentanan web, kamu harus bisa memeriksa respons HTTP server. Di lab nanti, kamu akan audit security header website dan cari potensi injection. Tools utamanya: <b>curl</b> (kirim request HTTP), <b>grep</b> (cari pola di output), <b>head/tail</b> (potong output), <b>pipe |</b> (gabung perintah)." },
        { type: "subtitle", content: "1. curl — HTTP Client di Terminal" },
        { type: "text", content: "curl adalah tools nomor satu untuk debugging HTTP. Dia bisa mengirim GET, POST, HEAD request, lihat header, download file, dan banyak lagi." },
        { type: "table", content: { headers: ["Perintah", "Fungsi", "Contoh Output"], rows: [
          ["curl -sI https://example.com", "HEAD request — lihat header saja tanpa body", "HTTP/2 200\ncontent-type: text/html\nserver: Apache\n..."],
          ["curl -s https://example.com", "GET request — download body halaman", "<!DOCTYPE html><html>..."],
        ]}},
        { type: "code", content: "# curl -sI https://example.com\n# -s = silent (jangan tampilkan progress bar)\n# -I = HEAD request (hanya header, tanpa body)\n# 2>/dev/null = buang output error (jika koneksi gagal)\n\n# Output:\n# HTTP/2 200          ← status code\n# content-type: text/html\n# server: Apache\n# set-cookie: ...\n# \n# Status code penting:\n# 200 = OK, 301 = redirect, 401 = unauthorized, 403 = forbidden, 404 = not found, 500 = server error" },
        { type: "subtitle", content: "2. grep — Cari Kata dalam Output" },
        { type: "text", content: "grep (Global Regular Expression Print) mencari baris yang mengandung pola tertentu. Sangat berguna untuk filter output panjang." },
        { type: "code", content: "# curl -sI https://example.com | grep -i content-security\n#                                ^ pipe: kirim output curl ke grep\n#                                -i = case-insensitive (Content vs content)\n\n# Output: content-security-policy: default-src 'self';\n#         ^ hanya baris ini yang muncul (sisanya difilter)\n\n# grep -rn \"pola\" direktori/\n# -r = recursive (cari di semua file dalam folder)\n# -n = tampilkan nomor baris\n\n# grep bisa juga cek file: cat file | grep pola" },
        { type: "subtitle", content: "3. Pipe | — Sambung Output ke Input" },
        { type: "text", content: "Pipe adalah 'selang' yang mengalirkan output dari perintah kiri ke perintah kanan. Konsep ini adalah inti dari filosofi Unix: satu perintah melakukan satu hal kecil, pipe menggabungkannya." },
        { type: "code", content: "# ls -la /etc | head -5\n#          ^ | ^ kirim output ls ke head\n# Output: 5 baris pertama dari ls /etc\n\n# ls -la /etc | wc -l\n#          ^ |   hitung jumlah baris\n\n# curl -sI https://example.com | grep -i strict\n#           ^kirim header ke grep, cari HSTS" },
        { type: "subtitle", content: "4. head & tail — Lihat Awal/Akhir Output" },
        { type: "text", content: "Output panjang seringkali tidak muat di layar. head menunjukkan n baris pertama, tail menunjukkan n baris terakhir." },
        { type: "code", content: "# head -10 file.txt   → 10 baris PERTAMA\n# tail -20 file.txt   → 20 baris TERAKHIR\n# tail -f file.txt    → follow: terus update (untuk log realtime)\n\n# Contoh kombinasi:\n# curl -sI https://example.com | head -15\n#         (lihat 15 baris pertama header)\n\n# cat /var/log/syslog | tail -50\n#         (lihat 50 baris terakhir log)" },
        { type: "tip", content: "Kombinasi curl + grep + pipe sangat powerful: <code>curl -sI https://target.com | grep -i 'content-security\\|strict-transport\\|x-frame'</code> — audit header satu baris!" },
      ], 1, 100),
      lesson("OWASP Top 10 2021", "Kerentanan web paling kritis — penyebab, dampak, pencegahan", [
        { type: "subtitle", content: "Mengapa OWASP?" },
        { type: "text", content: "Setiap hari ditemukan kerentanan web baru. OWASP Top 10 adalah konsensus para ahli tentang risiko keamanan web paling kritis. Memahami ini adalah langkah pertama menjadi developer yang aman." },
        { type: "table", content: { headers: ["Rank", "Kerentanan", "Deskripsi", "Pencegahan"], rows: [
          ["A01", "Broken Access Control", "User akses resource orang lain", "Cek otorisasi setiap request"],
          ["A02", "Cryptographic Failure", "Data sensitif tidak dienkripsi", "HTTPS, enkripsi database"],
          ["A03", "Injection", "SQL, NoSQL, OS command", "Prepared statement, input validation"],
          ["A04", "Insecure Design", "Cacat arsitektur", "Threat modeling, secure design review"],
          ["A05", "Security Misconfig", "Default password, verbose error", "Hardening template, scan berkala"],
          ["A06", "Vulnerable Components", "Library usang", "SBOM, dependency check, update rutin"],
          ["A07", "Auth Failure", "Weak password, session fixation", "MFA, strong password policy"],
          ["A08", "Data Integrity Fail", "Deserialization, supply chain", "Signed artifacts, integrity check"],
          ["A09", "Logging Failure", "Tidak detect insiden", "Centralized logging, alerting"],
          ["A10", "SSRF", "Server request ke internal", "Whitelist URL, validasi input"],
        ]}},
        { type: "tip", content: "Security headers wajib: Content-Security-Policy (cegah XSS), Strict-Transport-Security (paksa HTTPS), X-Frame-Options (cegah clickjacking), X-Content-Type-Options (cegah MIME sniffing)." },
        { type: "subtitle", content: "Rangkuman" },
        { type: "text", content: "OWASP Top 10 adalah baseline. Bangun aplikasi dengan security by design, bukan security afterthought. Lakukan security review di setiap tahap SDLC." },
      ], 2, 100),
      lab("Praktek: Security Header", "Audit security header website", [
        { id: "s1", instruction: "Lihat semua response header dari server target", why: "Response header HTTP berisi instruksi keamanan yang dikirim server ke browser. curl -sI mengirim HEAD request untuk melihat header tanpa download body. Ini audit awal: header apa saja yang ada?", hint: "curl -sI https://example.com 2>/dev/null", expectedOutput: "HTTP/2 200\ncontent-type: text/html\nserver: Apache\n... (semua response header)", explanation: "Perhatikan ada/tidaknya header keamanan seperti Content-Security-Policy, Strict-Transport-Security, X-Frame-Options. Website yang baik harus punya sebagian besar header ini.", validation: [{ type: "command_history", command: "curl -sI" }] },
        { id: "s2", instruction: "Periksa Content-Security-Policy (CSP)", why: "CSP adalah pertahanan terkuat melawan XSS. Header ini memberitahu browser script dari domain mana yang diizinkan. Tanpa CSP, browser menjalankan script apa pun di halaman.", hint: "curl -sI https://example.com 2>/dev/null | grep -i content-security || echo 'Tidak ada CSP'", expectedOutput: "content-security-policy: default-src 'self'; script-src 'self' cdn.example.com; style-src 'self' fonts.googleapis.com", explanation: "CSP yang baik mendefinisikan sumber script, style, font, image yang diizinkan. 'self' = domain sendiri. Jika tidak ada CSP, website rentan XSS.", validation: [{ type: "command_history", command: "content-security" }] },
        { id: "s3", instruction: "Periksa Strict-Transport-Security (HSTS)", why: "HSTS memaksa browser hanya menggunakan HTTPS, tidak pernah HTTP. Mencegah serangan downgrade (HTTPS → HTTP) dan SSL stripping.", hint: "curl -sI https://example.com 2>/dev/null | grep -i strict-transport || echo 'Tidak ada HSTS'", expectedOutput: "strict-transport-security: max-age=31536000; includeSubDomains", explanation: "max-age = durasi dalam detik (31536000 = 1 tahun). includeSubDomains = berlaku juga untuk subdomain. Tanpa HSTS, attacker bisa intercept koneksi pertama via HTTP.", validation: [{ type: "command_history", command: "strict-transport" }] },
        { id: "s4", instruction: "Periksa X-Frame-Options (cegah clickjacking)", why: "Clickjacking: attacker menempatkan iframe transparan di atas tombol legitimate. User mengklik tombol yang terlihat, tapi sebenarnya mengklik iframe website korban.", hint: "curl -sI https://example.com 2>/dev/null | grep -i x-frame || echo 'Tidak ada'", expectedOutput: "x-frame-options: DENY", explanation: "DENY = tidak boleh diiframe oleh situs mana pun. SAMEORIGIN = hanya bisa diiframe oleh domain sendiri. Jika header ini tidak ada, website bisa di-clickjack.", validation: [{ type: "command_history", command: "x-frame" }] },
        { id: "s5", instruction: "Periksa X-Content-Type-Options (cegah MIME sniffing)", why: "Beberapa browser 'menebak' tipe file (MIME sniffing) meski server sudah declare Content-Type. Ini berbahaya: file gambar bisa dieksekusi sebagai JavaScript.", hint: "curl -sI https://example.com 2>/dev/null | grep -i x-content || echo 'Tidak ada'", expectedOutput: "x-content-type-options: nosniff", explanation: "nosniff = browser dilarang menebak tipe file. Harus percaya Content-Type dari server. Tanpa ini, attacker bisa upload .jpg berisi JavaScript yang akan dieksekusi.", validation: [{ type: "command_history", command: "x-content" }] },
        { id: "s6", instruction: "Periksa atribut cookie (Secure, HttpOnly, SameSite)", why: "Cookie tanpa flag Secure dikirim via HTTP polos — bisa dicuri. Tanpa HttpOnly, JavaScript bisa baca cookie (XSS → cookie theft). SameSite mencegah CSRF.", hint: "curl -sI https://example.com 2>/dev/null | grep -i set-cookie || echo 'Tidak ada cookie'", expectedOutput: "set-cookie: sessionid=abc123; Path=/; Secure; HttpOnly; SameSite=Lax", explanation: "Secure = hanya via HTTPS. HttpOnly = tidak bisa dibaca JavaScript. SameSite=Lax/Strict = tidak dikirim cross-origin. Ideal: ketiga flag ada di setiap cookie.", validation: [{ type: "command_history", command: "set-cookie" }] },
      ], 3, 200, "/root", true),
      lesson("Input Validation & Secure Coding", "Validasi input, output encoding, prinsip secure coding", [
        { type: "code", content: "# ❌ RENTAN SQL Injection\nquery = f\"SELECT * FROM users WHERE id = {user_id}\"\n\n# ✅ AMAN Prepared Statement\ncursor.execute(\"SELECT * FROM users WHERE id = ?\", (user_id,))\n\n# ❌ RENTAN XSS\ndocument.getElementById('output').innerHTML = userInput\n\n# ✅ AMAN\ndocument.getElementById('output').textContent = userInput" },
        { type: "warning", content: "JANGAN PERNAH percaya input user! Validasi di server (client-side bisa dilewati). Gunakan whitelist (izinkan pola tertentu) bukan blacklist (blokir pola bahaya)." },
      ], 4, 100),
      quiz("Kuis: OWASP", "Uji pemahaman OWASP Top 10",
        "Apa pencegahan utama SQL Injection?",
        ["Prepared statement / parameterized query", "Input validation saja", "WAF", "Enkripsi database"],
        0, "Prepared statement memisahkan query dari data secara sintaksis — input tidak pernah dieksekusi sebagai SQL.", 5)
]

export default {
  title: "Web Application Security",
  desc: "OWASP Top 10, security headers, input validation, secure coding",
  order: 2,
  xpReward: 150,
  scenarios,
}
