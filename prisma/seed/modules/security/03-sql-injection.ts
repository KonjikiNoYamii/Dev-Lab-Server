import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("SQL Injection Deep Dive", "In-band, blind, out-of-band — cara kerja dan deteksi", [
        { type: "subtitle", content: "Apa itu SQL Injection?" },
        { type: "text", content: "SQL Injection terjadi saat aplikasi menyisipkan input user langsung ke query SQL tanpa sanitasi. Attacker bisa membaca, mengubah, atau menghapus data di database." },
        { type: "table", content: { headers: ["Tipe", "Metode", "Deteksi"], rows: [
          ["In-band", "Error-based (lihat error SQL) / Union-based (gabung hasil)", "Error message, data tambahan"],
          ["Blind Boolean", "Analisis true/false dari response", "Response berbeda (200 vs 404)"],
          ["Blind Time", "Delay response dengan SLEEP()", "Response lambat"],
          ["Out-of-band", "Data dikirim ke server external", "DNS/HTTP callback"],
        ]}},
        { type: "code", content: "# Contoh klasik SQLi\n# URL: https://site.com/product?id=1\n# Query: SELECT * FROM products WHERE id = 1\n\n# Coba: id = 1' OR '1'='1\n# Query: SELECT * FROM products WHERE id = 1' OR '1'='1\n# -> SEMUA PRODUCTS!\n\n# Union-based: id = 1 UNION SELECT username,password FROM admins\n# Blind: id = 1 AND SLEEP(5)" },
        { type: "warning", content: "Prepared Statement adalah satu-satunya pertahanan 100% efektif. ORM (Sequelize, Prisma, Hibernate) sudah pakai prepared statement — tapi pastikan tidak ada raw query." },
      ], 1, 100),
      lab("Praktek: Deteksi Injection", "Cari potensi SQL injection di kode", [
        { id: "s1", instruction: "Cari file konfigurasi yang mengandung pola query SQL", why: "File konfigurasi (.conf, .php, .py, .js) kadang berisi query SQL. grep -rn mencari secara rekursif (-r) dan menampilkan nomor baris (-n). Kita mulai dari /etc karena banyak konfigurasi di sini.", hint: "grep -rn \"SELECT\\|INSERT\\|UPDATE\\|DELETE\" /etc 2>/dev/null | head -10 || echo 'No SQL in /etc'", expectedOutput: "/etc/mysql/my.cnf:  ... (jika ada) atau 'No SQL in /etc'", explanation: "Jika muncul file dengan query SQL, perhatikan apakah query menggunakan string concatenation (+) atau parameterized query (?). Concatenation = rentan SQL injection.", validation: [{ type: "command_history", command: "SELECT" }] },
        { id: "s2", instruction: "Cari pola string concatenation dalam query SQL", why: "Tanda bahaya terbesar: query SQL yang dibangun dengan menggabungkan string (+). Contoh: 'SELECT * FROM users WHERE id = ' + user_id. Ini 100% rentan SQLi.", hint: "grep -rn \"SELECT.*+\\|exec.*+\" /tmp 2>/dev/null | head -10 || echo 'None found'", expectedOutput: "'None found' (kemungkinan besar, karena /tmp kosong)", explanation: "Di lab ini /tmp kosong, jadi tidak ditemukan. Di dunia nyata, cari pola: 'SELECT * FROM ' + table + ' WHERE id = ' + id. Setiap '+' dalam query SQL = red flag besar!", validation: [{ type: "command_history", command: "SELECT.*+" }] },
        { id: "s3", instruction: "Cari fungsi eval() yang berbahaya", why: "eval() mengeksekusi string sebagai kode — sangat berbahaya jika input user di-pass ke eval(). Attacker bisa menjalankan kode PHP/JavaScript/ Python apapun.", hint: "grep -rn \"eval(\" /var/www 2>/dev/null || echo 'No /var/www'", expectedOutput: "'No /var/www' (folder web tidak ada di lab ini)", explanation: "eval() adalah salah satu fungsi paling berbahaya dalam programming. Di PHP: eval($user_input); — attacker bisa eksekusi system('rm -rf /'). Di Python: eval() juga sama berbahayanya.", validation: [{ type: "command_history", command: "eval" }] },
        { id: "s4", instruction: "Cek log sistem untuk error SQL atau injection attempt", why: "Log sering menyimpan bukti serangan: SQL error (tanda SQLi), pola 'union select', 'sleep(', atau karakter aneh. Deteksi dini dari log bisa cegah kerusakan lebih lanjut.", hint: "tail -20 /var/log/syslog 2>/dev/null | grep -i \"error\\|sql\" || echo 'No relevant logs'", expectedOutput: "'No relevant logs' (log sistem tidak menyimpan SQL error di lab ini)", explanation: "Di production, SQL injection sering meninggalkan jejak di log: 'You have an error in your SQL syntax', atau pola 'union', '1=1', 'admin'--. Selalu monitor log untuk pola ini.", validation: [{ type: "command_history", command: "sql" }] },
      ], 2, 200),
      lesson("NoSQL & Command Injection", "Injection pada MongoDB dan system call", [
        { type: "subtitle", content: "NoSQL Injection (MongoDB)" },
        { type: "text", content: "MongoDB menggunakan query object. Jika input user langsung di-pass: db.users.find({ username: req.body.username })<br/>Input: { \"$gt\": \"\" } -> query jadi { username: { \"$gt\": \"\" } } = SEMUA USER!" },
        { type: "subtitle", content: "OS Command Injection" },
        { type: "code", content: "# ❌ RENTAN (Java)\nRuntime.getRuntime().exec(\"ping -c 2 \" + ipAddress)\n# Input: 8.8.8.8; cat /etc/passwd\n# Eksekusi: ping -c 2 8.8.8.8; cat /etc/passwd\n\n# ✅ AMAN: gunakan argumen array\nRuntime.getRuntime().exec([\"ping\", \"-c\", \"2\", ipAddress])" },
      ], 3, 100)
]

export default {
  title: "SQL Injection",
  desc: "Types, exploitation, detection, dan pencegahan SQL injection",
  order: 3,
  xpReward: 150,
  scenarios,
}
