import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Anatomi Pesan Error", "Memahami struktur error Python — membaca, memahami, dan memperbaiki", [
    { type: "subtitle", content: "1. Error Adalah Teman, Bukan Musuh" },
    { type: "text", content: "Error bukan kegagalan — error adalah PETUNJUK. Setiap pesan error memberitahu:<br>1. <b>Dimana</b> error terjadi (file + baris)<br>2. <b>Apa yang salah</b> (nama error)<br>3. <b>Mengapa</b> terjadi (deskripsi)<br><br>Programmer handal bukan yang tidak pernah error — tapi yang bisa membaca dan memperbaiki error dengan cepat." },
    { type: "subtitle", content: "2. Traceback — Jejak Error" },
    { type: "code", content: "# Contoh traceback Python:\n# Traceback (most recent call last):\n#   File \"main.py\", line 3, in <module>\n#     print(10 / 0)\n#           ~~~^~~\n# ZeroDivisionError: division by zero\n# ^              ^\n# |              └─ Deskripsi (pembagian dengan nol)\n# └─ Jenis error (ZeroDivisionError)\n#\n# Cara baca: baris 3 di main.py, operasi 10/0\n# menghasilkan ZeroDivisionError karena pembagi 0." },
    { type: "subtitle", content: "3. Jenis Error Umum" },
    { type: "table", content: { headers: ["Error", "Penyebab", "Contoh"], rows: [
      ["SyntaxError", "Salah nulis kode (kurang :, tutup kurung)", "if x > 5 print('x')  # kurang :"],
      ["NameError", "Variabel belum didefinisikan", "print(x)  # x belum pernah dibuat"],
      ["TypeError", "Operasi pada tipe data yang salah", "\"5\" + 3  # string + integer"],
      ["IndexError", "Index di luar jangkauan list", "list[100]  # list cuma 5 item"],
      ["KeyError", "Key tidak ada di dictionary", "dict[\"x\"]  # x tidak ada"],
      ["ValueError", "Nilai tidak sesuai", "int(\"abc\")  # bukan angka"],
      ["ZeroDivisionError", "Pembagian dengan nol", "10 / 0"],
      ["FileNotFoundError", "File tidak ditemukan", "open(\"nope.txt\")"],
    ]}},
    { type: "tip", content: "Baca error dari BAWAH ke ATAS. Baris paling bawah adalah penyebab langsung. Baris di atas adalah jejak panggilan fungsi — siapa yang memanggil apa." },
  ], 1, 50, "beginner"),
  lesson("Try/Except: Menangani Error", "Mencegah program crash dengan menangani error secara terkendali", [
    { type: "subtitle", content: "1. Try/Except Block" },
    { type: "text", content: "Kadang error tidak bisa dihindari — misalnya user input angka tapi ngetik huruf. Gunakan <b>try/except</b> untuk menangkap error dan memberikan respons yang baik, bukan crash." },
    { type: "code", content: "# Try/except dasar:\ntry:\n    angka = int(input(\"Masukkan angka: \"))\n    print(f\"Angka kamu: {angka}\")\nexcept ValueError:\n    print(\"Itu bukan angka! Silakan masukkan angka.\")\n\n# Kalau user ketik \"lima\", output:\n# Itu bukan angka! Silakan masukkan angka.\n# Program TIDAK crash — berjalan terus." },
    { type: "subtitle", content: "2. Multiple Except & Finally" },
    { type: "code", content: "# Multiple except untuk error yang berbeda:\ntry:\n    x = int(input(\"Angka: \"))\n    y = int(input(\"Pembagi: \"))\n    hasil = x / y\n    print(f\"Hasil: {hasil}\")\nexcept ValueError:\n    print(\"Input harus angka!\")\nexcept ZeroDivisionError:\n    print(\"Tidak bisa dibagi nol!\")\nexcept Exception as e:\n    print(f\"Error tak terduga: {e}\")\nfinally:\n    print(\"Blok ini SELALU jalan, error atau tidak.\")" },
    { type: "subtitle", content: "3. Raise — Melempar Error Sendiri" },
    { type: "code", content: "# Membuat error sendiri:\ndef cek_usia(usia):\n    if usia < 0:\n        raise ValueError(\"Usia tidak boleh negatif!\")\n    if usia > 150:\n        raise ValueError(\"Usia tidak realistis!\")\n    return f\"Usia {usia} valid\"\n\ntry:\n    print(cek_usia(-5))\nexcept ValueError as e:\n    print(f\"Error: {e}\")  # Error: Usia tidak boleh negatif!" },
    { type: "tip", content: "Gunakan try/except secara selektif — jangan bungkus SEMUA kode dalam try. Fokus pada bagian yang memang berpotensi error (input user, koneksi jaringan, akses file)." },
  ], 2, 100, "intermediate"),
  lab("Praktek: Program Anti-Crash", "Buat program yang tidak crash oleh input tidak valid", [
    { id: "s1", instruction: "Buat file anti_crash.py dengan fungsi input_angka() yang aman", why: "Fungsi input yang aman mencegah program crash akibat input user yang tidak terduga.", hint: "echo 'def input_angka(pesan):' > /root/anti_crash.py && echo '    while True:' >> /root/anti_crash.py && echo '        try:' >> /root/anti_crash.py && echo '            return float(input(pesan))' >> /root/anti_crash.py && echo '        except ValueError:' >> /root/anti_crash.py && echo '            print(\"Input harus angka!\")' >> /root/anti_crash.py", expectedOutput: "(tidak ada output)", explanation: "While True + try/except membuat fungsi terus meminta input sampai user memasukkan angka yang valid.", validation: [{ type: "file_exists", path: "/root/anti_crash.py" }] },
    { id: "s2", instruction: "Tambahkan fungsi hitung_rata_rata() yang menerima list angka dan mengembalikan rata-rata", why: "Fungsi ini harus menangani list kosong (ZeroDivisionError) dan error lainnya.", hint: "echo '' >> /root/anti_crash.py && echo 'def hitung_rata_rata(angka):' >> /root/anti_crash.py && echo '    try:' >> /root/anti_crash.py && echo '        return sum(angka) / len(angka)' >> /root/anti_crash.py && echo '    except ZeroDivisionError:' >> /root/anti_crash.py && echo '        return 0' >> /root/anti_crash.py", expectedOutput: "(tidak ada output)", explanation: "sum() / len() — kalau list kosong, len = 0 menyebabkan ZeroDivisionError yang ditangkap except.", validation: [{ type: "file_contains", path: "/root/anti_crash.py", contains: "def hitung_rata_rata" }] },
    { id: "s3", instruction: "Test fungsi dengan menjumlahkan [10, 20, 'abc', 30] — harus tetap berhasil", why: "Program anti-crash harus bisa menangani data campuran valid dan invalid.", hint: "python3 -c \"\ndata = [10, 20, 'abc', 30]\nangka_valid = []\nfor x in data:\n    try:\n        angka_valid.append(float(x))\n    except (ValueError, TypeError):\n        print(f'Skip: {x}')\nprint(f'Rata-rata: {sum(angka_valid)/len(angka_valid)}')\n\"", expectedOutput: "Skip: abc\nRata-rata: 20.0", explanation: "Program melewati data invalid ('abc') dan menghitung rata-rata dari data valid (10+20+30)/3 = 20.", validation: [{ type: "command_history", command: "python3" }] },
  ], 3, 175, "advanced"),
  lesson("Teknik Debugging", "Strategi mencari dan memperbaiki bug secara sistematis", [
    { type: "subtitle", content: "1. Print Debugging" },
    { type: "text", content: "Cara paling sederhana dan sering paling efektif: cetak nilai variabel di titik-titik strategis untuk melihat apa yang terjadi." },
    { type: "code", content: "# Print debugging:\ndef hitung_diskon(harga, persen):\n    print(f\"DEBUG: harga={harga}, persen={persen}\")\n    diskon = harga * (persen / 100)\n    print(f\"DEBUG: diskon={diskon}\")\n    return harga - diskon\n\nprint(hitung_diskon(50000, 10))\n\n# Output:\n# DEBUG: harga=50000, persen=10\n# DEBUG: diskon=5000.0\n# 45000\n\n# Kalau hasil salah, kamu bisa lihat di print mana logikanya meleset." },
    { type: "subtitle", content: "2. Bug Umum Pemula" },
    { type: "table", content: { headers: ["Bug", "Contoh", "Solusi"], rows: [
      ["Off-by-one", "range(5) → cuma 0-4", "Ingat: range(n) = 0 sampai n-1"],
      ["Typo variabel", "nama vs namaa", "Cek ejaan, gunakan autocomplete"],
      ["Mutable default arg", "def f(x=[])", "Gunakan None, inisialisasi di dalam"],
      ["Indentasi salah", "if di dalam if", "Pastikan indentasi konsisten"],
      ["Mengubah saat iterasi", "for x in list: hapus(x)", "Iterasi salinan: list[:]"],
    ]}},
    { type: "code", content: "# Contoh off-by-one:\ndef cetak_angka(n):\n    for i in range(n):  # Mencetak 0 sampai n-1\n        print(i)\n\ncetak_angka(5)  # Output: 0, 1, 2, 3, 4 (bukan 1-5!)\n\n# Kalau mau 1-5: range(1, n+1)\n# Kalau mau 0-4: range(n) — benar" },
    { type: "tip", content: "Debugging adalah skill yang dipelajari dengan PRAKTIK, bukan dibaca. Semakin sering error, semakin cepat kamu bisa memperbaikinya. Programmer senior bukan yang jarang error — tapi yang cepat menemukan penyebabnya." },
  ], 4, 100, "beginner"),
  quizSet("Kuis: Debugging & Error Handling", "Uji pemahaman tentang error handling dan debugging", [
    { question: "Apa fungsi blok finally dalam try/except?", options: ["Selalu dijalankan, baik error maupun tidak", "Hanya jalan saat error", "Hanya jalan saat tidak error", "Menghentikan program"], correctIndex: 0, explanation: "finally selalu dijalankan, cocok untuk cleanup (tutup file, koneksi database) yang harus tetap jalan." },
    { question: "Bagaimana cara terbaik membaca traceback Python?", options: ["Dari bawah ke atas — penyebab ada di baris paling bawah", "Dari atas ke bawah — urutan kronologis", "Baca baris pertama saja", "Traceback tidak perlu dibaca"], correctIndex: 0, explanation: "Baris paling bawah traceback adalah lokasi error sebenarnya. Baris di atas adalah jejak panggilan fungsi." },
    { question: "Apa yang terjadi jika kode di dalam try menghasilkan error yang tidak disebut di except?", options: ["Error naik ke stackframe berikutnya (bisa crash)", "Error diabaikan", "Program otomatis restart", "Python mencetak warning"], correctIndex: 0, explanation: "Jika tidak ada except yang cocok, error akan naik ke pemanggil sampai ditangani atau menyebabkan program crash." },
    { question: "Apa penyebab IndexError?", options: ["Mengakses index list di luar jangkauan", "Membagi dengan nol", "Salah tipe data", "Variabel tidak didefinisikan"], correctIndex: 0, explanation: "IndexError terjadi ketika kamu mencoba akses list[index] dengan index yang tidak ada (misal list 5 item tapi akses index 10)." },
  ], 5, 100, "beginner"),
]

export default {
  title: "Debugging & Error Handling",
  desc: "Membaca error, try/except/finally, membuat program anti-crash, dan teknik debugging sistematis",
  order: 8,
  xpReward: 150,
  scenarios,
}
