import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Cross-Site Scripting (XSS)", "Reflected, stored, DOM-based — cara kerja dan pencegahan", [
        { type: "subtitle", content: "Apa itu XSS?" },
        { type: "text", content: "XSS memungkinkan attacker menyisipkan script berbahaya ke halaman web yang dilihat user lain. Script bisa mencuri cookie, redirect ke phishing, atau mengubah tampilan." },
        { type: "grid", content: [
          { title: "Reflected XSS", desc: "Payload di URL, langsung dieksekusi. Contoh: ?q=<script>alert(1)</script>", icon: "🔗" },
          { title: "Stored XSS", desc: "Payload disimpan server (komentar, profile). Semua pengunjung kena.", icon: "💾" },
          { title: "DOM-based XSS", desc: "Client-side: innerHTML, document.write, eval dari input user.", icon: "📜" },
        ]},
        { type: "code", content: "# ❌ BERBAHAYA (Stored XSS)\ncomment = request.form['comment']\nsave_to_db(comment)  # <script> disimpan!\n\ntemplate: <div>{{ comment|safe }}</div>  # AKTIF!\n\n# ✅ AMAN (Flask auto-escape)\ntemplate: <div>{{ comment }}</div>  # < > di-encode" },
        { type: "tip", content: "CSP (Content-Security-Policy) header adalah pertahanan lapisan kedua. Contoh: script-src 'self' cdn.example.com — hanya script dari domain sendiri & CDN yang boleh jalan." },
      ], 1, 100),
      lesson("CSRF & Clickjacking", "Serangan cross-origin dan UI redressing", [
        { type: "table", content: { headers: ["Serangan", "Cara", "Dampak", "Pencegahan"], rows: [
          ["CSRF", "User diklik link jahat → request ke bank", "Transfer uang tanpa sadar", "CSRF token, SameSite cookie"],
          ["Clickjacking", "iframe transparan di atas tombol legit", "User klik tombol tak terlihat", "X-Frame-Options: DENY"],
          ["Session Hijacking", "Curi cookie session", "Akun diambil alih", "HttpOnly cookie, HTTPS, regenerate session"],
        ]}},
        { type: "flow", content: ["User Login", "Dapat Session Cookie", "Attacker Curi Cookie", "Gunakan Cookie → Akses Akun"] },
        { type: "warning", content: "Set cookie dengan flag Secure (hanya HTTPS), HttpOnly (tidak bisa diakses JavaScript), SameSite=Lax/Strict (tidak dikirim cross-origin)." },
      ], 2, 100),
      lab("Praktek: Deteksi XSS", "Audit kode dan header untuk kerentanan XSS", [
        { id: "s1", instruction: "Cari innerHTML di potensi kode", hint: "grep -rn \"innerHTML\\|outerHTML\" /tmp 2>/dev/null || echo 'Not found'", validation: [{ type: "command_history", command: "innerHTML" }] },
        { id: "s2", instruction: "Cari dangerouslySetInnerHTML (React)", hint: "grep -rn \"dangerouslySetInnerHTML\" /tmp 2>/dev/null || echo 'Not found'", validation: [{ type: "command_history", command: "dangerouslySetInnerHTML" }] },
        { id: "s3", instruction: "Cek CSP header di response", hint: "curl -sI https://example.com 2>/dev/null | grep -i content-security-policy || echo 'Tidak ada CSP'", validation: [{ type: "command_history", command: "content-security-policy" }] },
        { id: "s4", instruction: "Cek X-Frame-Options (cegah clickjacking)", hint: "curl -sI https://example.com 2>/dev/null | grep -i x-frame || echo 'Tidak ada'", validation: [{ type: "command_history", command: "x-frame" }] },
        { id: "s5", instruction: "Cek cookie attributes", hint: "curl -sI https://example.com 2>/dev/null | grep -i set-cookie || echo 'No cookies'", validation: [{ type: "command_history", command: "set-cookie" }] },
      ], 3, 200),
      quiz("Kuis: XSS & CSRF", "Uji pemahaman client-side attacks",
        "Apa pencegahan paling efektif untuk CSRF?",
        ["CSRF token unik per session", "Enkripsi password", "Input validation", "Rate limiting"],
        0, "CSRF token adalah nilai random yang di-generate server dan dimasukkan di setiap form. Tanpa token valid, request ditolak.", 4)
]

export default {
  title: "XSS, CSRF & Client Attacks",
  desc: "Cross-site scripting, CSRF, clickjacking, session hijacking",
  order: 4,
  xpReward: 150,
  scenarios,
}
