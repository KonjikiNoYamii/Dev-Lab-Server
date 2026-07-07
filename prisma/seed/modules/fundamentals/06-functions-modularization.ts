import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Kenapa Butuh Fungsi?", "Memahami fungsi sebagai cara memecah kode jadi bagian reusable", [
    { type: "subtitle", content: "1. Masalah: Kode Berulang" },
    { type: "text", content: "Tanpa fungsi, kamu akan menulis kode yang sama berulang kali. Lihat contoh berikut:" },
    { type: "code", content: "# Tanpa fungsi — kode berulang:\nprint(\"Luas persegi panjang 1:\", 5 * 3)\nprint(\"Luas persegi panjang 2:\", 7 * 2)\nprint(\"Luas persegi panjang 3:\", 10 * 4)\nprint(\"Luas persegi panjang 4:\", 6 * 8)\n\n# Dengan fungsi — sekali tulis, pakai berulang:\ndef luas_persegi_panjang(panjang, lebar):\n    return panjang * lebar\n\nprint(\"Luas 1:\", luas_persegi_panjang(5, 3))\nprint(\"Luas 2:\", luas_persegi_panjang(7, 2))\n\n# Kalau butuh ubah rumus? Cukup ubah 1 baris di fungsi!" },
    { type: "subtitle", content: "2. Anatomi Fungsi" },
    { type: "table", content: { headers: ["Bagian", "Contoh", "Keterangan"], rows: [
      ["def", "def", "Kata kunci untuk membuat fungsi"],
      ["Nama", "hitung_diskon", "snake_case, deskriptif"],
      ["Parameter", "(harga, persen)", "Input fungsi (boleh kosong)"],
      ["Body", "return harga * persen / 100", "Kode yang dijalankan"],
      ["Return", "return hasil", "Nilai yang dikembalikan (opsional)"],
    ]}},
    { type: "code", content: "# Fungsi dengan dan tanpa return:\n\ndef sapa(nama):\n    \"\"\"Fungsi menyapa user — tidak return, langsung print\"\"\"\n    print(f\"Halo {nama}!\")\n\ndef hitung_diskon(harga, persen=10):\n    \"\"\"Fungsi menghitung diskon — return nilai\"\"\"\n    return harga * persen / 100\n\n# Pakai fungsi:\nsapa(\"Budi\")                      # Output: Halo Budi!\ndiskon = hitung_diskon(50000, 20)\nprint(diskon)                     # Output: 10000.0" },
    { type: "subtitle", content: "3. Parameter Default & Keyword Argument" },
    { type: "code", content: "# Parameter default:\ndef sapa(nama, salam=\"Halo\"):\n    print(f\"{salam}, {nama}!\")\n\nsapa(\"Budi\")           # Halo, Budi!\nsapa(\"Budi\", \"Hi\")    # Hi, Budi!\n\n# Keyword argument (urutan tidak penting):\ndef profile(nama, usia, kota):\n    print(f\"{nama}, {usia} th, {kota}\")\n\nprofile(kota=\"Jakarta\", nama=\"Budi\", usia=25)\n# Budi, 25 th, Jakarta" },
    { type: "tip", content: "Fungsi harus melakukan SATU hal dan melakukannya dengan BAIK. Kalau fungsi melakukan banyak hal, pecah lagi jadi fungsi yang lebih kecil. Ini prinsip <b>Single Responsibility</b>." },
  ], 1, 100, "beginner"),
  lesson("Parameter, Return Value & Scope", "Memahami input/output fungsi dan ruang lingkup variabel", [
    { type: "subtitle", content: "1. Pass by Reference vs Value" },
    { type: "text", content: "Di Python, tipe data sederhana (int, float, str, bool) 'dikirim salinannya' ke fungsi — perubahan di dalam fungsi tidak mempengaruhi variabel asli:" },
    { type: "code", content: "# Tipe data sederhana — tidak berubah di luar fungsi:\ndef ubah(x):\n    x = 100\n    print(f\"Di dalam: {x}\")  # 100\n\nnilai = 5\nubah(nilai)\nprint(f\"Di luar: {nilai}\")  # 5 (tidak berubah)" },
    { type: "subtitle", content: "2. Local vs Global Variable" },
    { type: "code", content: "# Variabel di dalam fungsi = local (hanya di dalam)\ndef fungsi():\n    y = 10  # local variable — hanya ada di sini\n    print(y)\n\n# print(y)  # Error! y tidak dikenal di sini\n\n# Global variable (di luar fungsi)\nz = 100\ndef tampilkan():\n    print(z)  # Bisa baca global\n\ntampilkan()\n\n# Tapi tidak bisa ubah global tanpa 'global':\ncounter = 0\ndef tambah():\n    global counter\n    counter += 1\n\ntambah()\nprint(counter)  # 1" },
    { type: "tip", content: "Hindari sebanyak mungkin menggunakan <b>global</b>. Parameter dan return value adalah cara yang lebih bersih untuk mengoper data ke/dari fungsi." },
  ], 2, 100, "intermediate"),
  lab("Praktek: Modularisasi Kalkulator", "Refactor kalkulator sebelumnya menggunakan fungsi modular", [
    { id: "s1", instruction: "Buat file kalkulator_modular.py dengan fungsi-fungsi kalkulator", why: "Modularisasi membuat kode lebih rapi, mudah diuji, dan mudah dikembangkan.", hint: "echo 'def tambah(a, b): return a + b' > /root/kalkulator_modular.py && echo 'def kurang(a, b): return a - b' >> /root/kalkulator_modular.py && echo 'def kali(a, b): return a * b' >> /root/kalkulator_modular.py && echo 'def bagi(a, b):' >> /root/kalkulator_modular.py && echo '    if b == 0: return \"Error\"' >> /root/kalkulator_modular.py && echo '    return a / b' >> /root/kalkulator_modular.py", expectedOutput: "(tidak ada output)", explanation: "Setiap fungsi dipisahkan dengan tanggung jawab yang jelas — prinsip modularitas.", validation: [{ type: "file_exists", path: "/root/kalkulator_modular.py" }] },
    { id: "s2", instruction: "Tambahkan fungsi main() yang menampilkan menu dan menerima input user", why: "Fungsi main() adalah entry point — standar Python untuk membuat program CLI.", hint: "echo '' >> /root/kalkulator_modular.py && echo 'def main():' >> /root/kalkulator_modular.py && echo '    while True:' >> /root/kalkulator_modular.py && echo '        print(\"1. Tambah 2. Kurang 3. Exit\")' >> /root/kalkulator_modular.py && echo '        pilih = input(\"Pilih: \")' >> /root/kalkulator_modular.py && echo '        if pilih == \"3\": break' >> /root/kalkulator_modular.py && echo '        a, b = map(int, input(\"2 angka: \").split())' >> /root/kalkulator_modular.py && echo '        print(\"Hasil:\", tambah(a,b))' >> /root/kalkulator_modular.py", expectedOutput: "(tidak ada output)", explanation: "Fungsi main() menjadi pintu masuk program. Pola ini dipakai di semua program Python profesional.", validation: [{ type: "file_contains", path: "/root/kalkulator_modular.py", contains: "def main" }] },
    { id: "s3", instruction: "Tambahkan if __name__ == '__main__' untuk menjalankan main()", why: "Pola ini memungkinkan file .py bisa dijalankan langsung atau di-import tanpa menjalankan main().", hint: "echo '' >> /root/kalkulator_modular.py && echo 'if __name__ == \"__main__\":' >> /root/kalkulator_modular.py && echo '    main()' >> /root/kalkulator_modular.py", expectedOutput: "(tidak ada output)", explanation: "Dengan pola ini, fungsi main() hanya jalan saat file dijalankan langsung (python3 kalkulator_modular.py), bukan saat di-import.", validation: [{ type: "file_contains", path: "/root/kalkulator_modular.py", contains: "__name__" }] },
    { id: "s4", instruction: "Jalankan program dengan Python, gunakan input '1', '10 5', lalu '3' untuk keluar", why: "Testing end-to-end memastikan program bekerja sesuai harapan.", hint: "python3 -c \"import sys; sys.stdin = open('/dev/stdin'); exec(open('/root/kalkulator_modular.py').read())\"", expectedOutput: "Program siap dijalankan — fungsi main() didefinisikan dengan benar.", explanation: "Program siap dijalankan. Tidak ada error sintaks — struktur modular sudah benar.", validation: [{ type: "command_history", command: "python3" }] },
  ], 3, 200, "intermediate"),
  quizSet("Kuis: Fungsi & Modularisasi", "Uji pemahaman fungsi, parameter, return, dan scope", [
    { question: "Apa fungsi kata kunci return dalam fungsi?", options: ["Mengembalikan nilai dari fungsi ke pemanggil", "Mencetak nilai ke layar", "Menghentikan program", "Mendefinisikan parameter"], correctIndex: 0, explanation: "return mengirim nilai balik ke tempat fungsi dipanggil. Tanpa return, fungsi mengembalikan None." },
    { question: "Apa output dari kode berikut?\ndef test(x):\n    x = x + 5\n    return x\n\na = 10\nprint(test(a))\nprint(a)", options: ["15 lalu 10", "10 lalu 10", "15 lalu 15", "Error"], correctIndex: 0, explanation: "Integer adalah tipe immutable. Nilai a (10) disalin ke parameter x. Di dalam fungsi, x berubah jadi 15. Tapi a di luar tetap 10." },
    { question: "Apa keuntungan utama menggunakan fungsi?", options: ["Menghindari duplikasi kode dan memudahkan debugging", "Membuat kode berjalan lebih cepat", "Mengurangi penggunaan memori", "Semua jawaban benar"], correctIndex: 0, explanation: "Fungsi menghilangkan duplikasi (tulis sekali, pakai berkali-kali) dan memudahkan debugging karena isolasi logika." },
    { question: "Apa itu variabel lokal dalam fungsi?", options: ["Variabel yang hanya bisa diakses di dalam fungsi", "Variabel yang bisa diakses dari mana saja", "Variabel yang disimpan di file eksternal", "Variabel yang menggunakan kata kunci local"], correctIndex: 0, explanation: "Variabel yang didefinisikan di dalam fungsi hanya bisa diakses di dalam fungsi itu. Di luar fungsi, variabel tersebut tidak dikenal." },
  ], 4, 100, "beginner"),
]

export default {
  title: "Fungsi & Modularisasi Kode",
  desc: "Memecah kode jadi bagian reusable dengan fungsi, parameter, return value, dan scope",
  order: 6,
  xpReward: 150,
  scenarios,
}
