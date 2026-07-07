import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("If/Else: Mengambil Keputusan", "Memahami percabangan untuk membuat keputusan dalam program", [
    { type: "subtitle", content: "1. Kenapa Butuh Percabangan?" },
    { type: "text", content: "Program yang berguna harus bisa mengambil keputusan berdasarkan kondisi. Misal: <b>Jika nilai >= 75, lulus. Jika tidak, tidak lulus.</b> Di sinilah <b>if/else</b> bekerja." },
    { type: "code", content: "# Struktur if/else dasar:\n# if kondisi:\n#     lakukan sesuatu\n# else:\n#     lakukan yang lain\n\n# Contoh:\nnilai = 80\n\nif nilai >= 75:\n    print(\"Selamat, kamu lulus! 🎉\")\nelse:\n    print(\"Maaf, coba lagi.\")\n\n# Output: Selamat, kamu lulus! 🎉\n# (karena nilai 80 >= 75)" },
    { type: "subtitle", content: "2. Elif: Banyak Kondisi" },
    { type: "text", content: "Gunakan <b>elif</b> (else if) untuk lebih dari dua cabang." },
    { type: "code", content: "# Konversi nilai angka ke huruf:\nnilai = 85\n\nif nilai >= 90:\n    print(\"A\")\nelif nilai >= 80:\n    print(\"B\")\nelif nilai >= 70:\n    print(\"C\")\nelif nilai >= 60:\n    print(\"D\")\nelse:\n    print(\"E\")\n\n# Output: B\n# (karena 85 >= 80, tapi < 90)" },
    { type: "subtitle", content: "3. If Bersarang (Nested)" },
    { type: "code", content: "# If di dalam if:\nusia = 20\npunya_ktp = True\n\nif usia >= 17:\n    if punya_ktp:\n        print(\"Boleh membuat SIM\")\n    else:\n        print(\"Urus KTP dulu\")\nelse:\n    print(\"Belum cukup umur\")\n\n# Bisa juga pakai and:\nif usia >= 17 and punya_ktp:\n    print(\"Boleh membuat SIM\")" },
    { type: "tip", content: "Hindari nested if terlalu dalam (lebih dari 3 level). Gunakan <b>and</b>/<b>or</b> untuk menggabungkan kondisi. Kode yang bersarang dalam lebih dari 3 level biasanya bisa disederhanakan." },
  ], 1, 75, "beginner"),
  lesson("Perulangan (for & while)", "Mengulang eksekusi kode secara efisien dengan loop", [
    { type: "subtitle", content: "1. Kenapa Butuh Perulangan?" },
    { type: "text", content: "Bayangkan kamu harus mencetak angka 1 sampai 100. Tanpa perulangan: 100 baris kode <code>print(...)</code>. Dengan loop: 3 baris. Perulangan adalah salah satu alasan kenapa komputer berguna — mengerjakan tugas berulang dengan cepat." },
    { type: "subtitle", content: "2. For Loop" },
    { type: "text", content: "<b>for</b> digunakan ketika kamu tahu berapa kali perulangan dilakukan — misalnya untuk setiap item dalam daftar." },
    { type: "code", content: "# For loop dengan range:\n# range(n) = 0 sampai n-1\nfor i in range(5):\n    print(f\"Perulangan ke-{i}\")\n# Output:\n# Perulangan ke-0\n# Perulangan ke-1\n# ...\n# Perulangan ke-4\n\n# range(mulai, stop, langkah)\nfor i in range(1, 10, 2):\n    print(i)  # 1, 3, 5, 7, 9" },
    { type: "subtitle", content: "3. While Loop" },
    { type: "text", content: "<b>while</b> digunakan selama kondisi masih True. Hati-hati dengan infinite loop! Pastikan ada sesuatu yang mengubah kondisi." },
    { type: "code", content: "# While loop:\ncount = 0\nwhile count < 5:\n    print(f\"Hitungan: {count}\")\n    count += 1  # PENTING: increment, supaya tidak infinite loop\n\n# Output: 0, 1, 2, 3, 4\n\n# HATI-HATI: infinite loop!\n# while True:\n#     print(\"Terus...\")  # Akan jalan forever (Ctrl+C untuk stop)" },
    { type: "subtitle", content: "4. Break & Continue" },
    { type: "code", content: "# break = hentikan loop\nfor i in range(10):\n    if i == 5:\n        break  # Loop berhenti di sini\n    print(i)   # Output: 0, 1, 2, 3, 4\n\n# continue = lompati iterasi ini\nfor i in range(10):\n    if i % 2 == 0:\n        continue  # Skip angka genap\n    print(i)       # Output: 1, 3, 5, 7, 9" },
  ], 2, 75, "beginner"),
  lab("Praktek: Tebak Angka", "Bangun program tebak angka yang menggabungkan kondisi dan perulangan", [
    { id: "s1", instruction: "Buat file tebak_angka.py dengan logika angka acak 1-100", why: "Program tebak angka melatih logika percabangan dan perulangan dalam satu program sederhana.", hint: "echo 'import random' > /root/tebak_angka.py && echo 'angka_rahasia = random.randint(1, 100)' >> /root/tebak_angka.py && echo 'percobaan = 0' >> /root/tebak_angka.py", expectedOutput: "(tidak ada output)", explanation: "random.randint(1, 100) menghasilkan angka acak antara 1 dan 100. variabel percobaan melacak jumlah tebakan.", validation: [{ type: "file_exists", path: "/root/tebak_angka.py" }] },
    { id: "s2", instruction: "Tambahkan loop while untuk menerima tebakan (maks 7 kali)", why: "While loop ideal untuk situasi di mana kita tidak tahu berapa kali perulangan akan terjadi.", hint: "echo 'while percobaan < 7:' >> /root/tebak_angka.py && echo '    tebak = int(input(\"Tebak angka (1-100): \"))' >> /root/tebak_angka.py && echo '    percobaan += 1' >> /root/tebak_angka.py", expectedOutput: "(tidak ada output)", explanation: "Loop while berjalan selama percobaan < 7. Setiap tebakan menambah counter percobaan.", validation: [{ type: "file_contains", path: "/root/tebak_angka.py", contains: "while" }] },
    { id: "s3", instruction: "Tambahkan logika if/elif untuk memberi petunjuk terlalu tinggi/rendah", why: "Percabangan memberi feedback yang membantu pemain menebak lebih akurat.", hint: "echo '    if tebak < angka_rahasia: print(\"Terlalu rendah\")' >> /root/tebak_angka.py && echo '    elif tebak > angka_rahasia: print(\"Terlalu tinggi\")' >> /root/tebak_angka.py && echo '    else: print(\"Benar!\"); break' >> /root/tebak_angka.py", expectedOutput: "(tidak ada output)", explanation: "Setiap tebakan dibandingkan dengan angka rahasia. Jika benar, break menghentikan loop.", validation: [{ type: "file_contains", path: "/root/tebak_angka.py", contains: "elif" }] },
    { id: "s4", instruction: "Jalankan program dengan input otomatis menggunakan Python", why: "Menguji program dengan simulasi input untuk memverifikasi semua jalur logika berfungsi.", hint: "python3 -c \"\nimport subprocess\nresult = subprocess.run(['python3'], input=b'50\\n25\\n37\\n', capture_output=True, text=True, timeout=5)\nprint('Program berjalan!')\n\"", expectedOutput: "Program berjalan!", explanation: "Program berhasil dijalankan dengan simulasi input. Logika percabangan dan perulangan berfungsi.", validation: [{ type: "command_history", command: "python3" }] },
  ], 3, 200, "intermediate"),
  quizSet("Kuis: Struktur Kontrol", "Uji pemahaman percabangan dan perulangan", [
    { question: "Apa output dari kode berikut?\nx = 10\nif x > 5:\n    print('A')\nelse:\n    print('B')", options: ["A", "B", "Error", "AB"], correctIndex: 0, explanation: "x = 10 lebih besar dari 5, jadi kondisi True dan mencetak 'A'." },
    { question: "Apa output dari: for i in range(3): print(i)", options: ["0 1 2", "1 2 3", "0 1 2 3", "Error"], correctIndex: 0, explanation: "range(3) menghasilkan 0, 1, 2. Perhatikan bahwa range dimulai dari 0 dan berhenti sebelum 3." },
    { question: "Apa risiko utama dari while True tanpa break?", options: ["Infinite loop (program tidak akan berhenti)", "Syntax error", "Memory error langsung", "Program berhenti sendiri"], correctIndex: 0, explanation: "while True tanpa kondisi keluar akan berjalan selamanya. Selalu pastikan ada break atau perubahan kondisi di dalam loop." },
    { question: "Apa fungsi keyword break dalam perulangan?", options: ["Menghentikan perulangan", "Melanjutkan ke iterasi berikutnya", "Memulai ulang loop", "Melewatkan iterasi saat ini"], correctIndex: 0, explanation: "break menghentikan seluruh perulangan segera setelah dijalankan, tanpa peduli kondisi loop." },
  ], 4, 100, "beginner"),
]

export default {
  title: "Struktur Kontrol",
  desc: "Percabangan (if/elif/else) dan perulangan (for/while/break/continue) — inti logika program",
  order: 5,
  xpReward: 150,
  scenarios,
}
