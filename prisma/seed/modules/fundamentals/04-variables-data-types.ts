import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Variabel & Tipe Data", "Konsep variabel sebagai kotak penyimpanan dan tipe data dasar Python", [
    { type: "subtitle", content: "1. Apa itu Variabel?" },
    { type: "text", content: "Variabel adalah 'kotak' berlabel yang menyimpan data. Kamu memberi nama kotaknya, lalu mengisi nilainya. Nama variabel bisa dipakai untuk mengambil atau mengubah isinya nanti.<br><br>Di Python (dan sebagian besar bahasa), variabel tidak perlu dideklarasikan tipenya — Python bisa menebak dari isinya." },
    { type: "code", content: "# Variabel di Python:\nnama = \"Budi\"         # String (teks)\numur = 25            # Integer (angka bulat)\ntinggi = 175.5       # Float (angka desimal)\nsiswa = True         # Boolean (True/False)\n\n# Cetak isi variabel:\nprint(nama)    # Output: Budi\nprint(umur)    # Output: 25\n\n# Ganti nilai:\nprint(umur)    # Sekarang: 26" },
    { type: "subtitle", content: "2. Aturan Penamaan Variabel" },
    { type: "text", content: "Penamaan variabel yang baik membuat kode lebih mudah dibaca. Aturan dasarnya:" },
    { type: "table", content: { headers: ["Aturan", "Contoh ✅", "❌"], rows: [
      ["Huruf, angka, underscore", "nama_siswa, umur1", "nama-siswa, 1nomor"],
      ["Case-sensitive", "Nama ≠ nama", "—"],
      ["Tidak boleh kata kunci", "nama, data", "if, while, class, for"],
      ["Gunakan snake_case (Python)", "total_harga", "totalHarga, totalharga"],
    ]}},
    { type: "subtitle", content: "3. Tipe Data Dasar Python" },
    { type: "table", content: { headers: ["Tipe", "Contoh", "Keterangan"], rows: [
      ["int", "25, -3, 0, 1000", "Bilangan bulat"],
      ["float", "3.14, -0.5, 2.0", "Bilangan desimal"],
      ["str", "\"Halo\", 'Python'", "Teks (string), pakai ' atau \""],
      ["bool", "True, False", "Nilai kebenaran (boolean)"],
      ["NoneType", "None", "Tidak ada nilai (null)"],
    ]}},
    { type: "code", content: "# Cek tipe data pakai type():\nprint(type(42))          # <class 'int'>\nprint(type(3.14))        # <class 'float'>\nprint(type(\"Halo\"))     # <class 'str'>\nprint(type(True))        # <class 'bool'>\nprint(type(None))        # <class 'NoneType'>" },
  ], 1, 75, "beginner"),
  lesson("Operator & Ekspresi", "Operator aritmatika, perbandingan, dan logika dalam Python", [
    { type: "subtitle", content: "1. Operator Aritmatika" },
    { type: "table", content: { headers: ["Operator", "Nama", "Contoh", "Hasil"], rows: [
      ["+", "Tambah", "5 + 3", "8"],
      ["-", "Kurang", "10 - 4", "6"],
      ["*", "Kali", "4 * 3", "12"],
      ["/", "Bagi (float)", "10 / 3", "3.33..."],
      ["//", "Bagi bulat", "10 // 3", "3"],
      ["%", "Modulus (sisa)", "10 % 3", "1"],
      ["**", "Pangkat", "2 ** 3", "8"],
    ]}},
    { type: "code", content: "# Contoh operator aritmatika:\ntotal_belanja = 50000 + 25000 + 15000  # 90000\ndiskon = total_belanja * 0.1           # 9000\nsetelah_diskon = total_belanja - diskon # 81000\nprint(f\"Total: {total_belanja}\")\nprint(f\"Setelah diskon: {setelah_diskon}\")" },
    { type: "subtitle", content: "2. Operator Perbandingan" },
    { type: "table", content: { headers: ["Operator", "Artinya", "Contoh", "Hasil"], rows: [
      ["==", "Sama dengan", "5 == 5", "True"],
      ["!=", "Tidak sama", "5 != 3", "True"],
      [">", "Lebih besar", "5 > 3", "True"],
      ["<", "Lebih kecil", "5 < 3", "False"],
      [">=", ">= lebih besar sama dengan", "5 >= 5", "True"],
      ["<=", "<= lebih kecil sama dengan", "5 <= 3", "False"],
    ]}},
    { type: "subtitle", content: "3. Operator Logika" },
    { type: "text", content: "Digunakan untuk menggabungkan kondisi boolean." },
    { type: "code", content: "# and = kedua kondisi harus True\nprint(True and True)    # True\nprint(True and False)   # False\n\n# or = salah satu True\nprint(True or False)    # True\nprint(False or False)   # False\n\n# not = kebalikan\nprint(not True)         # False\n\n# Contoh nyata:\nnilai = 85\nprint(nilai >= 75 and nilai <= 100)   # True (lulus)" },
  ], 2, 75, "beginner"),
  lab("Praktek: Kalkulator Sederhana", "Praktik variabel, tipe data, dan operator dengan membuat kalkulator CLI", [
    { id: "s1", instruction: "Buat file kalkulator.py dengan fungsi penjumlahan dua angka", why: "Fungsi penjumlahan adalah fondasi untuk semua operasi kalkulator.", hint: "echo 'def tambah(a, b):' > /root/kalkulator.py && echo '    return a + b' >> /root/kalkulator.py", expectedOutput: "(tidak ada output)", explanation: "Kamu membuat file Python dengan fungsi tambah yang menerima 2 parameter dan mengembalikan jumlah.", validation: [{ type: "file_exists", path: "/root/kalkulator.py" }] },
    { id: "s2", instruction: "Tambahkan fungsi kurang, kali, bagi ke dalam file", why: "Kalkulator yang lengkap butuh 4 operasi dasar aritmatika.", hint: "echo '' >> /root/kalkulator.py && echo 'def kurang(a, b): return a - b' >> /root/kalkulator.py && echo 'def kali(a, b): return a * b' >> /root/kalkulator.py && echo 'def bagi(a, b): return a / b if b != 0 else \"Error: division by zero\"' >> /root/kalkulator.py", expectedOutput: "(tidak ada output)", explanation: "Setiap fungsi melakukan satu operasi aritmatika. Fungsi bagi juga menangani pembagian dengan nol.", validation: [{ type: "file_contains", path: "/root/kalkulator.py", contains: "def kali" }] },
    { id: "s3", instruction: "Jalankan Python dan test fungsi tambah dengan angka 10 dan 5", why: "Menguji fungsi yang sudah dibuat memastikan kode berjalan dengan benar.", hint: "python3 -c \"exec(open('/root/kalkulator.py').read()); print(tambah(10, 5))\"", expectedOutput: "15", explanation: "python3 -c menjalankan perintah Python dari command line. Fungsi tambah(10, 5) mengembalikan 15.", validation: [{ type: "command_history", command: "python3" }] },
    { id: "s4", instruction: "Test semua fungsi: kurang(20,7), kali(4,6), bagi(15,3)", why: "Verifikasi bahwa semua operasi kalkulator bekerja dengan benar.", hint: "python3 -c \"exec(open('/root/kalkulator.py').read()); print(kurang(20,7), kali(4,6), bagi(15,3))\"", expectedOutput: "13 24 5.0", explanation: "20-7=13, 4*6=24, 15/3=5.0. Semua fungsi berjalan dengan benar.", validation: [{ type: "command_history", command: "kali" }] },
  ], 3, 200, "beginner"),
  quizSet("Kuis: Variabel & Tipe Data", "Uji pemahaman variabel, tipe data, dan operator Python", [
    { question: "Apa tipe data dari nilai 3.14 di Python?", options: ["float", "int", "str", "bool"], correctIndex: 0, explanation: "3.14 adalah bilangan desimal, tipenya float di Python." },
    { question: "Operator apa yang menghasilkan sisa pembagian?", options: ["% (modulus)", "/ (bagi)", "// (bagi bulat)", "** (pangkat)"], correctIndex: 0, explanation: "Operator % mengembalikan sisa pembagian. Contoh: 10 % 3 = 1." },
    { question: "Apa hasil dari ekspresi berikut: (5 > 3) and (10 < 5)?", options: ["False", "True", "Error", "None"], correctIndex: 0, explanation: "5 > 3 adalah True, tapi 10 < 5 adalah False. and membutuhkan kedua True, hasilnya False." },
    { question: "Manakah nama variabel yang VALID di Python?", options: ["total_harga", "total-harga", "1total", "class"], correctIndex: 0, explanation: "total_harga menggunakan snake_case yang valid. total-harga menggunakan strip (-), bukan underscore. 1total diawali angka. class adalah kata kunci." },
  ], 4, 100, "beginner"),
]

export default {
  title: "Variabel, Tipe Data & Operator",
  desc: "Dasar penyimpanan dan manipulasi data dalam Python: variabel, tipe data, operator aritmatika & perbandingan",
  order: 4,
  xpReward: 150,
  scenarios,
}
