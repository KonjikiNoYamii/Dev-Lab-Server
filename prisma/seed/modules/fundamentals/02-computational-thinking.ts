import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Apa itu Algoritma?", "Memahami konsep algoritma sebagai langkah-langkah logis untuk menyelesaikan masalah — sebelum menulis kode", [
    { type: "subtitle", content: "1. Algoritma dalam Kehidupan Sehari-hari" },
    { type: "text", content: "Algoritma bukan hal asing. Kamu sudah menjalankan algoritma setiap hari tanpa sadar. Contoh: resep masak — ada urutan langkah yang harus diikuti, kalau langkah 3 dilewat, hasilnya gagal. Sama persis dengan program komputer.<br><br>Algoritma adalah: <b>serangkaian langkah terbatas dan terurut untuk menyelesaikan masalah</b>.<br><br>Ciri-ciri algoritma yang baik:<br>1. <b>Input</b> — Ada data yang masuk (bisa 0 atau lebih)<br>2. <b>Output</b> — Ada hasil yang keluar (minimal 1)<br>3. <b>Finite</b> — Langkahnya terbatas, tidak tak terhingga<br>4. <b>Definite</b> — Setiap langkah jelas, tidak ambigu<br>5. <b>Effective</b> — Dapat dikerjakan dalam waktu wajar" },
    { type: "code", content: "# Algoritma membuat kopi:\n# 1. Siapkan cangkir\n# 2. Masukkan kopi bubuk ke cangkir\n# 3. Panaskan air hingga mendidih\n# 4. Tuang air panas ke cangkir\n# 5. Aduk hingga rata\n# 6. Diamkan 3 menit\n# 7. Kopi siap diminum\n\n# Kalau langkah 3 dan 4 ditukar?\n# Hasilnya: air dingin + kopi — tidak enak!\n# Urutan langkah PENTING dalam algoritma." },
    { type: "subtitle", content: "2. Pseudocode — Algoritma yang Mirip Kode" },
    { type: "text", content: "Pseudocode adalah cara menulis algoritma mirip kode tapi tanpa aturan bahasa pemrograman tertentu. Fokusnya ke LOGIKA, bukan syntax. Kamu bisa pakai bahasa sehari-hari." },
    { type: "code", content: "# Pseudocode: Cek apakah angka genap atau ganjil\nINPUT angka\nIF angka dibagi 2 sisa 0 THEN\n    TAMPILKAN \"Genap\"\nELSE\n    TAMPILKAN \"Ganjil\"\nEND IF" },
    { type: "subtitle", content: "3. Studi Kasus: Algoritma Login" },
    { type: "text", content: "Sistem login di aplikasi apa pun menjalankan algoritma ini setiap kali user masuk:" },
    { type: "code", content: "# Algoritma login sederhana:\n# 1. User memasukkan email dan password\n# 2. Cek apakah email terdaftar\n# 3. Jika tidak, tampilkan \"Email tidak ditemukan\"\n# 4. Jika ya, cek apakah password cocok\n# 5. Jika tidak, tampilkan \"Password salah\"\n# 6. Jika cocok, beri akses ke dashboard" },
    { type: "subtitle", content: "4. Latihan: Susun Algoritma" },
    { type: "text", content: "Coba susun algoritma untuk kasus berikut dalam bentuk langkah bernomor:<br><br><b>Kasus: Menentukan bilangan terbesar dari 3 angka</b><br><br>Tulis langkah-langkahnya seperti pedoman masak. Tidak perlu kode — cukup langkah logis dalam bahasa sehari-hari." },
    { type: "tip", content: "Ingat: Algoritma adalah FONDASI semua programming. Sebelum nulis kode, biasakan tulis algoritmanya dulu dalam bahasa manusia. Ini yang membedakan programmer sejati dari yang asal nulis." },
  ], 1, 50, "beginner"),
  lesson("Dekomposisi Masalah", "Cara memecah masalah besar menjadi bagian-bagian kecil yang bisa diselesaikan satu per satu", [
    { type: "subtitle", content: "1. Apa itu Dekomposisi?" },
    { type: "text", content: "Dekomposisi adalah cara berpikir: <b>pecah masalah besar → masalah kecil → selesaikan satu-satu</b>. Ini skill PALING PENTING dalam programming. Programmer profesional tidak menulis ribuan baris kode sekaligus — mereka memecah fitur menjadi tugas-tugas kecil.<br><br>Contoh klasik: Gimana cara merencanakan pesta ulang tahun?" },
    { type: "code", content: "# Masalah BESAR: Rencanakan pesta ulang tahun\n\n# Dekomposisi ke sub-masalah:\n# 1. TAMU      → buat daftar undangan, kirim undangan\n# 2. MAKANAN   → tentukan menu, beli bahan, masak\n# 3. TEMPAT    → pilih lokasi, dekorasi, kursi & meja\n# 4. HIBURAN   → pilih musik, siapkan games\n# 5. ANGGARAN  → hitung total biaya, siapkan dana\n\n# Masing-masing sub-masalah bisa dipecah lagi:\n# 1.1 Buat daftar teman yang diundang\n# 1.2 Cek alamat masing-masing\n# 1.3 Tulis undangan\n# 1.4 Kirim undangan (pos/whatsapp)" },
    { type: "subtitle", content: "2. Dekomposisi dalam Programming" },
    { type: "text", content: "Di dunia nyata, programmer memecah fitur besar seperti ini. Contoh: fitur 'Keranjang Belanja' di aplikasi e-commerce." },
    { type: "code", content: "# Fitur: Keranjang Belanja\n#\n# Pecah menjadi tugas kecil:\n# 1. TAMBAH ITEM       → user klik 'Beli', item masuk keranjang\n# 2. LIHAT KERANJANG   → tampilkan semua item yang sudah dipilih\n# 3. UBAH JUMLAH       → user bisa tambah/kurangi jumlah item\n# 4. HAPUS ITEM        → user bisa hapus item dari keranjang\n# 5. HITUNG TOTAL      → jumlahkan harga semua item\n# 6. CHECKOUT          → proses pembayaran\n\n# Tanpa dekomposisi: 'Bikin fitur keranjang' — terlalu besar!\n# Dengan dekomposisi: 6 tugas kecil, bisa dikerjakan 1 per 1" },
    { type: "subtitle", content: "3. Teknik: Top-Down vs Bottom-Up" },
    { type: "table", content: { headers: ["Pendekatan", "Cara", "Kapan Dipakai"], rows: [
      ["Top-Down", "Mulai dari masalah besar → pecah terus sampai detail", "Masalahnya sudah jelas, tinggal eksekusi"],
      ["Bottom-Up", "Mulai dari komponen kecil → gabung sampai jadi sistem", "Belum tahu bentuk akhir, eksplorasi dulu"],
    ]}},
    { type: "text", content: "Dekomposisi adalah kebalikan dari <b>overwhelmed</b> (kewalahan). Ketika tugas terasa berat, tandanya kamu belum memecahnya cukup kecil. Terus pecah sampai setiap sub-tugas bisa dikerjakan dalam satu duduk." },
    { type: "tip", content: "Latihan: Ambil satu fitur di aplikasi yang sering kamu pakai (misal: fitur 'Upload Foto' di Instagram). Tuliskan dekomposisinya jadi 5-10 langkah kecil. Latihan ini akan mengubah cara kamu memandang masalah." },
  ], 2, 75, "beginner"),
  lesson("Flowchart & Logika Percabangan", "Memvisualisasikan algoritma dengan diagram alur untuk memahami percabangan kondisi", [
    { type: "subtitle", content: "1. Apa itu Flowchart?" },
    { type: "text", content: "Flowchart adalah diagram yang merepresentasikan alur algoritma secara visual. Dengan melihat flowchart, kamu bisa langsung paham bagaimana suatu program bekerja tanpa membaca satupun baris kode." },
    { type: "table", content: { headers: ["Simbol", "Nama", "Artinya"], rows: [
      ["⚪", "Start/End", "Mulai atau akhir program"],
      ["▱ (Persegi Panjang)", "Proses", "Langkah atau operasi"],
      ["◇ (Belah Ketupat)", "Decision", "Percabangan (Ya/Tidak)"],
      ["▱ (Jajar Genjang)", "Input/Output", "Baca data atau tampilkan hasil"],
      ["➡", "Arrow", "Arah aliran"],
    ]}},
    { type: "subtitle", content: "2. Contoh Flowchart: Cek Suhu Air" },
    { type: "text", content: "Flowchart berikut menunjukkan logika untuk menentukan wujud air berdasarkan suhu:" },
    { type: "code", content: "# Start\n#    ↓\n# Input suhu\n#    ↓\n# ◇ Apakah suhu <= 0?\n#  /         \\\n# Ya         Tidak\n#  ↓           ↓\n# Beku    ◇ Apakah suhu >= 100?\n#           /         \\\n#         Ya         Tidak\n#          ↓           ↓\n#        Gas         Cair\n#          ↓           ↓\n#      ──── Tampilkan hasil ────\n#                ↓\n#              End" },
    { type: "subtitle", content: "3. Logika Percabangan dalam Pseudocode" },
    { type: "text", content: "Percabangan mengikuti pola: <b>JIKA kondisi terpenuhi → lakukan A, JIKA TIDAK → lakukan B</b>. Ini adalah cara komputer mengambil keputusan." },
    { type: "code", content: "# Percabangan sederhana:\nINPUT nilai\nIF nilai >= 75 THEN\n    TAMPILKAN \"Lulus\"\nELSE\n    TAMPILKAN \"Tidak lulus\"\nEND IF\n\n# Percabangan bertingkat:\nINPUT suhu\nIF suhu <= 0 THEN\n    TAMPILKAN \"Beku\"\nELSE IF suhu >= 100 THEN\n    TAMPILKAN \"Gas\"\nELSE\n    TAMPILKAN \"Cair\"\nEND IF" },
  ], 3, 100, "beginner"),
  quizSet("Kuis: Computational Thinking", "Uji pemahaman tentang algoritma, dekomposisi, dan logika percabangan", [
    { question: "Apa ciri utama algoritma yang baik?", options: ["Langkahnya jelas, terbatas, dan efektif", "Panjang dan detail", "Menggunakan bahasa pemrograman tertentu", "Hanya bisa dijalankan komputer"], correctIndex: 0, explanation: "Algoritma yang baik harus definite (jelas), finite (terbatas), dan effective (bisa dikerjakan)." },
    { question: "Apa itu dekomposisi dalam pemrograman?", options: ["Memecah masalah besar menjadi bagian kecil", "Menggabungkan beberapa program", "Menulis kode secepat mungkin", "Menghapus bagian yang tidak perlu"], correctIndex: 0, explanation: "Dekomposisi adalah memecah masalah kompleks menjadi sub-masalah yang lebih kecil dan mudah dikelola." },
    { question: "Simbol belah ketupat (◇) di flowchart mewakili apa?", options: ["Decision/Percabangan", "Proses", "Input/Output", "Start/End"], correctIndex: 0, explanation: "Belah ketupat melambangkan titik keputusan dengan dua cabang (Ya/Tidak)." },
    { question: "Manakah yang merupakan contoh dekomposisi yang baik?", options: ["'Bikin aplikasi e-commerce' → 'Bikin fitur login, keranjang, pembayaran'", "'Bikin aplikasi' → 'Coding'", "'Belajar programming' → 'Baca buku'", "'Selesaikan tugas' → 'Kerjakan'"], correctIndex: 0, explanation: "Dekomposisi yang baik memecah masalah sampai ke sub-tugas yang spesifik dan bisa dikerjakan." },
  ], 4, 100, "beginner"),
  lab("Praktek: Pseudocode ke Flowchart", "Praktik membuat pseudocode dan flowchart untuk algoritma sederhana", [
    { id: "s1", instruction: "Buat file algoritma-login.txt berisi pseudocode untuk sistem login sederhana", why: "Pseudocode adalah jembatan antara ide manusia dan kode komputer. Latihan ini melatih kamu berpikir terstruktur.", hint: "Gunakan echo untuk menulis file: echo 'INPUT email, password' > /root/algoritma-login.txt", expectedOutput: "(tidak ada output — file dibuat)", explanation: "Kamu membuat file teks berisi pseudocode login. Isi file bisa ditambahkan baris per baris.", validation: [{ type: "file_exists", path: "/root/algoritma-login.txt" }] },
    { id: "s2", instruction: "Isi file dengan pseudocode login yang lengkap", why: "Pseudocode yang baik mencakup semua kemungkinan skenario, bukan hanya jalur sukses.", hint: "echo 'Cek email terdaftar' >> /root/algoritma-login.txt && echo 'Cek password cocok' >> /root/algoritma-login.txt", expectedOutput: "(tidak ada output — sukses)", explanation: "'>>' menambahkan baris baru ke file. Sekarang file berisi langkah-langkah login.", validation: [{ type: "file_contains", path: "/root/algoritma-login.txt", contains: "Cek" }] },
    { id: "s3", instruction: "Buat file dekomposisi.txt dan tulis dekomposisi fitur 'Upload Foto ke Media Sosial'", why: "Latihan dekomposisi dengan contoh nyata melatih otak memecah masalah secara otomatis.", hint: "echo '1. Pilih foto dari galeri' > /root/dekomposisi.txt", expectedOutput: "(tidak ada output)", explanation: "Mulai dengan satu baris, lalu tambahkan langkah berikutnya.", validation: [{ type: "file_exists", path: "/root/dekomposisi.txt" }] },
    { id: "s4", instruction: "Verifikasi kedua file dengan ls -la", why: "Pastikan file yang kamu buat benar-benar ada dan ukurannya wajar.", hint: "ls -la /root/algoritma-login.txt /root/dekomposisi.txt", expectedOutput: "-rw-r--r-- ... algoritma-login.txt\n-rw-r--r-- ... dekomposisi.txt", explanation: "ls -la menunjukkan detail file termasuk ukuran (bytes).", validation: [{ type: "command_history", command: "ls -la" }] },
  ], 5, 150, "beginner"),
]

export default {
  title: "Computational Thinking & Logika Pemrograman",
  desc: "Algoritma, dekomposisi masalah, flowchart, dan cara berpikir seperti programmer — sebelum menulis kode",
  order: 2,
  xpReward: 150,
  scenarios,
}
