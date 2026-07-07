import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Kenapa Butuh Database?", "Memahami kapan dan mengapa perlu database — dari spreadsheet ke SQL", [
    { type: "subtitle", content: "1. Masalah: Data di File Teks" },
    { type: "text", content: "Menyimpan data di file teks/JSON sederhana memang mudah, tapi punya keterbatasan:<br><br>1. <b>Kecepatan</b> — mencari 1 data dari 1 juta baris? Harus baca semua file.<br>2. <b>Konkurensi</b> — 2 user nulis file yang sama? Data bisa korup.<br>3. <b>Konsistensi</b> — bagaimana memastikan data transaksi cocok dengan total saldo?<br>4. <b>Relasi</b> — data siswa dan nilai disimpan terpisah, bagaimana menghubungkannya?<br><br>Database Management System (DBMS) — seperti PostgreSQL, MySQL, SQLite — memecahkan semua masalah ini." },
    { type: "table", content: { headers: ["Aspek", "File Teks/JSON", "Database (SQL)"], rows: [
      ["Kecepatan cari", "Baca semua file", "Index — detakan langsung ke data"],
      ["Data terstruktur", "Manual", "Schema — tipe data, constraint"],
      ["Relasi", "Manual link via ID", "JOIN — gabung tabel dalam 1 query"],
      ["Konkurensi", "Rawan korup", "Transaction — aman meski 1000 user"],
      ["Validasi", "Kode manual", "Constraint NOT NULL, UNIQUE, FOREIGN KEY"],
    ]}},
    { type: "subtitle", content: "2. SQL — Bahasa Database" },
    { type: "text", content: "SQL (Structured Query Language) adalah bahasa universal untuk berbicara dengan database. Semua database relasional (PostgreSQL, MySQL, SQLite) menggunakan SQL yang hampir sama.<br><br>Ada 4 operasi dasar yang disebut <b>CRUD</b>:<br>• <b>C</b>reate — INSERT<br>• <b>R</b>ead — SELECT<br>• <b>U</b>pdate — UPDATE<br>• <b>D</b>elete — DELETE" },
  ], 1, 50, "beginner"),
  lesson("SELECT, WHERE, ORDER BY", "Query dasar untuk mengambil data dari database", [
    { type: "subtitle", content: "1. SELECT — Ambil Data" },
    { type: "text", content: "SELECT adalah query paling dasar. Fungsinya: mengambil data dari tabel." },
    { type: "code", content: "-- Ambil semua kolom dari tabel siswa:\nSELECT * FROM siswa;\n\n-- Ambil kolom tertentu:\nSELECT nama, email FROM siswa;\n\n-- Beri alias kolom:\nSELECT nama AS \"Nama Lengkap\", email FROM siswa;\n\n-- Hitung jumlah:\nSELECT COUNT(*) FROM siswa;\n\n-- Ambil unik:\nSELECT DISTINCT jurusan FROM siswa;" },
    { type: "subtitle", content: "2. WHERE — Filter Data" },
    { type: "code", content: "-- Operator perbandingan:\nSELECT * FROM siswa WHERE nilai >= 75;\nSELECT * FROM siswa WHERE jurusan = 'Informatika';\n\n-- AND/OR:\nSELECT * FROM siswa \nWHERE jurusan = 'Informatika' AND nilai >= 80;\n\n-- IN (salah satu dari):\nSELECT * FROM siswa \nWHERE jurusan IN ('Informatika', 'Sistem Informasi');\n\n-- LIKE (pencocokan pola):\nSELECT * FROM siswa WHERE nama LIKE '%Budi%';" },
    { type: "subtitle", content: "3. ORDER BY — Urutkan" },
    { type: "code", content: "-- Urutkan ascending (ASC = default):\nSELECT nama, nilai FROM siswa ORDER BY nilai;\n\n-- Urutkan descending (DESC):\nSELECT nama, nilai FROM siswa ORDER BY nilai DESC;\n\n-- Urutkan 2 level:\nSELECT * FROM siswa \nORDER BY jurusan ASC, nilai DESC;\n\n-- Batasi jumlah hasil:\nSELECT * FROM siswa \nORDER BY nilai DESC \nLIMIT 5;" },
  ], 2, 100, "beginner"),
  lesson("JOIN & Relasi Tabel", "Menghubungkan data dari beberapa tabel", [
    { type: "subtitle", content: "1. Kenapa Butuh JOIN?" },
    { type: "text", content: "Data di database relasional disimpan di tabel terpisah. Misal: tabel <b>siswa</b> dan tabel <b>nilai</b>. Untuk melihat nilai siswa beserta namanya, kamu perlu menggabungkan (JOIN) kedua tabel." },
    { type: "code", content: "-- Tabel siswa:\n-- id | nama    | jurusan\n-- 1  | Budi    | Informatika\n-- 2  | Siti    | Sistem Informasi\n\n-- Tabel nilai:\n-- id | siswa_id | mata_kuliah  | nilai\n-- 1  | 1        | Algoritma    | 85\n-- 2  | 1        | Basis Data   | 90\n-- 3  | 2        | Algoritma    | 78\n\n-- JOIN:\nSELECT siswa.nama, nilai.mata_kuliah, nilai.nilai\nFROM siswa\nJOIN nilai ON siswa.id = nilai.siswa_id;\n\n-- Hasil:\n-- Budi | Algoritma  | 85\n-- Budi | Basis Data | 90\n-- Siti | Algoritma  | 78" },
    { type: "subtitle", content: "2. Jenis JOIN" },
    { type: "table", content: { headers: ["JOIN", "Hasil"], rows: [
      ["INNER JOIN", "Hanya data yang cocok di kedua tabel"],
      ["LEFT JOIN", "Semua data tabel kiri, yang tidak cocok jadi NULL"],
      ["RIGHT JOIN", "Semua data tabel kanan, yang tidak cocok jadi NULL"],
      ["FULL JOIN", "Semua data kedua tabel"],
    ]}},
    { type: "code", content: "-- LEFT JOIN: semua siswa, walau tidak punya nilai\nSELECT siswa.nama, nilai.mata_kuliah\nFROM siswa\nLEFT JOIN nilai ON siswa.id = nilai.siswa_id;\n\n-- Aggregate + GROUP BY:\nSELECT siswa.nama, AVG(nilai.nilai) as rata_rata\nFROM siswa\nJOIN nilai ON siswa.id = nilai.siswa_id\nGROUP BY siswa.id\nHAVING rata_rata >= 80;" },
  ], 3, 100, "intermediate"),
  lab("Praktek: Query Explorer", "Jawab pertanyaan bisnis dengan query SQL menggunakan SQLite", [
    { id: "s1", instruction: "Buat database SQLite dengan tabel siswa dan nilai", why: "Praktik langsung membuat tabel dan mengisi data adalah cara terbaik memahami SQL.", hint: "sqlite3 /root/sekolah.db \"CREATE TABLE siswa (id INTEGER PRIMARY KEY, nama TEXT, jurusan TEXT);\"", expectedOutput: "(tidak ada output — sqlite3 diam kalau berhasil)", explanation: "sqlite3 membuat file database dan menjalankan query CREATE TABLE.", validation: [{ type: "file_exists", path: "/root/sekolah.db" }] },
    { id: "s2", instruction: "Insert data siswa (Budi-Informatika, Siti-SI, Agus-Informatika)", why: "INSERT menambahkan data ke tabel untuk diquery nanti.", hint: "sqlite3 /root/sekolah.db \"INSERT INTO siswa VALUES (1, 'Budi', 'Informatika'), (2, 'Siti', 'SI'), (3, 'Agus', 'Informatika');\"", expectedOutput: "(tidak ada output)", explanation: "Satu statement INSERT bisa memasukkan multiple baris sekaligus.", validation: [{ type: "command_history", command: "INSERT" }] },
    { id: "s3", instruction: "Query SELECT untuk menampilkan semua siswa jurusan Informatika", why: "Filter data dengan WHERE adalah skill SQL paling dasar dan paling sering dipakai.", hint: "sqlite3 /root/sekolah.db \"SELECT * FROM siswa WHERE jurusan = 'Informatika';\"", expectedOutput: "1|Budi|Informatika\n3|Agus|Informatika", explanation: "WHERE jurusan = 'Informatika' memfilter hanya baris dengan jurusan yang sesuai.", validation: [{ type: "command_history", command: "SELECT" }] },
    { id: "s4", instruction: "Hitung jumlah siswa per jurusan menggunakan GROUP BY", why: "GROUP BY mengelompokkan data untuk perhitungan agregat seperti COUNT, SUM, AVG.", hint: "sqlite3 /root/sekolah.db \"SELECT jurusan, COUNT(*) FROM siswa GROUP BY jurusan;\"", expectedOutput: "Informatika|2\nSI|1", explanation: "GROUP BY jurusan mengelompokkan baris berdasarkan jurusan, lalu COUNT(*) menghitung anggota tiap grup.", validation: [{ type: "command_history", command: "GROUP BY" }] },
  ], 4, 200, "intermediate"),
  quizSet("Kuis: Dasar Basis Data & SQL", "Uji pemahaman database dan SQL dasar", [
    { question: "Apa kepanjangan dari SQL?", options: ["Structured Query Language", "Simple Query Language", "Standard Query Logic", "Structured Question Language"], correctIndex: 0, explanation: "SQL = Structured Query Language, bahasa standar untuk mengelola database relasional." },
    { question: "Perintah SQL mana untuk mengambil data dari tabel?", options: ["SELECT", "GET", "FETCH", "READ"], correctIndex: 0, explanation: "SELECT adalah perintah SQL untuk mengambil (query) data dari satu atau lebih tabel." },
    { question: "Apa fungsi dari WHERE dalam query SQL?", options: ["Memfilter baris berdasarkan kondisi", "Mengurutkan hasil", "Menggabungkan tabel", "Menghitung jumlah baris"], correctIndex: 0, explanation: "WHERE digunakan untuk memfilter baris yang memenuhi kondisi tertentu, mirip if dalam programming." },
    { question: "Jenis JOIN mana yang hanya mengembalikan data yang cocok di kedua tabel?", options: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL JOIN"], correctIndex: 0, explanation: "INNER JOIN hanya mengembalikan baris yang memiliki kecocokan di kedua tabel. Data tanpa pasangan akan diabaikan." },
  ], 5, 100, "beginner"),
]

export default {
  title: "Dasar Basis Data & SQL",
  desc: "Konsep database relasional, SELECT, WHERE, JOIN, GROUP BY — keterampilan lintas-bidang yang dipakai di semua spesialisasi",
  order: 9,
  xpReward: 150,
  scenarios,
}
