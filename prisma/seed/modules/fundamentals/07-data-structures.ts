import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("List/Array Dasar", "Menyimpan dan mengelola kumpulan data dengan list Python", [
    { type: "subtitle", content: "1. Apa itu List?" },
    { type: "text", content: "List adalah kumpulan data berurutan yang bisa diubah (mutable). Bayangkan list sebagai <b>kereta api</b> — setiap gerbong berisi satu data, dan kamu bisa akses gerbong mana pun dengan nomornya (index)." },
    { type: "code", content: "# Membuat list:\nbuah = [\"apel\", \"mangga\", \"jeruk\", \"pisang\"]\nangka = [1, 2, 3, 4, 5]\ncampuran = [\"teks\", 42, 3.14, True]\nlist_kosong = []\n\n# Akses item dengan index (mulai dari 0):\nprint(buah[0])    # apel\nprint(buah[1])    # mangga\nprint(buah[-1])   # pisang (index negatif = dari belakang)\n\n# Ubah item:\nbuah[1] = \"anggur\"\nprint(buah)       # [\"apel\", \"anggur\", \"jeruk\", \"pisang\"]" },
    { type: "subtitle", content: "2. Operasi List" },
    { type: "code", content: "# Menambah item:\nbuah.append(\"durian\")       # Tambah di akhir\nbuah.insert(1, \"nanas\")    # Sisip di index 1\n\n# Menghapus item:\nbuah.remove(\"apel\")        # Hapus berdasarkan nilai\nbuah.pop()                 # Hapus & ambil item terakhir\nbuah.pop(0)                # Hapus & ambil index 0\ndel buah[1]                # Hapus index 1\nbuah.clear()               # Hapus semua\n\n# Informasi:\nprint(len(buah))           # Panjang list\nprint(\"apel\" in buah)      # Cek apakah ada (True/False)\nprint(buah.index(\"jeruk\")) # Cari index item" },
    { type: "subtitle", content: "3. Slicing — Memotong List" },
    { type: "code", content: "# Slicing: list[mulai:berhenti:langkah]\nangka = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]\n\nprint(angka[2:6])     # [2, 3, 4, 5] (index 2 sampai 5)\nprint(angka[:4])      # [0, 1, 2, 3] (dari awal sampai 3)\nprint(angka[6:])      # [6, 7, 8, 9] (dari 6 sampai akhir)\nprint(angka[::2])     # [0, 2, 4, 6, 8] (genap)\nprint(angka[::-1])    # [9, 8, 7, ..., 0] (terbalik)" },
  ], 1, 75, "beginner"),
  lesson("Dictionary & Set", "Menyimpan data dengan key-value pair dan kumpulan unik", [
    { type: "subtitle", content: "1. Dictionary (dict)" },
    { type: "text", content: "Dictionary menyimpan data dalam pasangan <b>key: value</b>. Bedanya dengan list: list pakai nomor index (0,1,2...), dictionary pakai key yang bisa string atau angka." },
    { type: "code", content: "# Membuat dictionary:\nsiswa = {\n    \"nama\": \"Budi\",\n    \"umur\": 25,\n    \"jurusan\": \"Informatika\",\n    \"lulus\": False\n}\n\n# Akses value:\nprint(siswa[\"nama\"])      # Budi\nprint(siswa.get(\"alamat\", \"Tidak ada\"))  # Aman, pakai default\n\n# Ubah/tambah:\nsiswa[\"umur\"] = 26        # Ubah\nsiswa[\"alamat\"] = \"Jakarta\"  # Tambah baru\n\n# Hapus:\ndel siswa[\"lulus\"]\n\n# Loop dictionary:\nfor key, value in siswa.items():\n    print(f\"{key}: {value}\")\n\n# Cek key:\nprint(\"nama\" in siswa)    # True" },
    { type: "subtitle", content: "2. Set — Kumpulan Unik" },
    { type: "text", content: "Set adalah kumpulan data yang TIDAK berurutan dan tidak boleh duplikat. Berguna untuk menghilangkan duplikat atau operasi himpunan." },
    { type: "code", content: "# Membuat set:\nwarna = {\"merah\", \"biru\", \"hijau\", \"merah\"}\nprint(warna)  # {\"merah\", \"biru\", \"hijau\"} — merah hanya sekali\n\n# Operasi set:\nwarna.add(\"kuning\")\nwarna.remove(\"biru\")\n\n# Operasi himpunan:\nset_a = {1, 2, 3, 4}\nset_b = {3, 4, 5, 6}\nprint(set_a & set_b)  # Irisan: {3, 4}\nprint(set_a | set_b)  # Gabung: {1, 2, 3, 4, 5, 6}\nprint(set_a - set_b)  # Selisih: {1, 2}" },
  ], 2, 100, "intermediate"),
  lab("Praktek: Mini Sistem Inventaris", "Gabungkan list, dictionary, dan fungsi untuk sistem catat barang sederhana", [
    { id: "s1", instruction: "Buat file inventaris.py dengan dictionary kosong untuk menyimpan barang", why: "Dictionary cocok untuk menyimpan data dengan key unik — dalam hal ini nama barang sebagai key.", hint: "echo 'inventaris = {}' > /root/inventaris.py", expectedOutput: "(tidak ada output)", explanation: "Dictionary kosong akan menampung data barang. Key = nama barang, value = jumlah.", validation: [{ type: "file_exists", path: "/root/inventaris.py" }] },
    { id: "s2", instruction: "Tambahkan fungsi tambah_barang(nama, jumlah) dan hapus_barang(nama)", why: "Fungsi mengorganisir kode jadi modul yang bisa dipanggil berulang.", hint: "echo '' >> /root/inventaris.py && echo 'def tambah_barang(nama, jumlah):' >> /root/inventaris.py && echo '    inventaris[nama] = inventaris.get(nama, 0) + jumlah' >> /root/inventaris.py && echo 'def hapus_barang(nama):' >> /root/inventaris.py && echo '    return inventaris.pop(nama, None)' >> /root/inventaris.py", expectedOutput: "(tidak ada output)", explanation: "get(nama, 0) memastikan jika barang belum ada, mulai dari 0. pop() menghapus dan mengembalikan nilai.", validation: [{ type: "file_contains", path: "/root/inventaris.py", contains: "def tambah_barang" }] },
    { id: "s3", instruction: "Tambahkan fungsi cari_barang(nama) yang mengembalikan info barang", why: "Fungsi pencarian memudahkan user mengecek stok barang tertentu.", hint: "echo 'def cari_barang(nama):' >> /root/inventaris.py && echo '    if nama in inventaris:' >> /root/inventaris.py && echo '        return f\"{nama}: {inventaris[nama]} unit\"' >> /root/inventaris.py && echo '    return \"Barang tidak ditemukan\"' >> /root/inventaris.py", expectedOutput: "(tidak ada output)", explanation: "Menggunakan operator 'in' untuk cek keberadaan key di dictionary.", validation: [{ type: "file_contains", path: "/root/inventaris.py", contains: "def cari_barang" }] },
    { id: "s4", instruction: "Tambahkan 3 barang ke inventaris dan cari salah satunya menggunakan Python", why: "Menguji seluruh fungsi yang sudah dibuat dengan skenario nyata.", hint: "python3 -c \"exec(open('/root/inventaris.py').read()); tambah_barang('apel', 10); tambah_barang('pisang', 5); tambah_barang('apel', 3); print(cari_barang('apel'))\"", expectedOutput: "apel: 13 unit", explanation: "Fungsi tambah_barang('apel', 10) + tambah_barang('apel', 3) = 13. Dictionary berhasil mengakumulasi stok.", validation: [{ type: "command_history", command: "python3" }] },
  ], 3, 200, "advanced"),
  quizSet("Kuis: Struktur Data Dasar", "Uji pemahaman list, dictionary, set, dan operasinya", [
    { question: "Apa output dari: angka = [1, 2, 3]; print(angka[-1])", options: ["3", "1", "Error", "[1,2,3]"], correctIndex: 0, explanation: "Index negatif mengakses dari belakang. -1 = item terakhir = 3." },
    { question: "Apa perbedaan utama list dan dictionary?", options: ["List pakai index angka, dictionary pakai key", "List lebih cepat", "Dictionary hanya bisa string", "Tidak ada perbedaan"], correctIndex: 0, explanation: "List diakses dengan index numerik (0, 1, 2...), dictionary diakses dengan key yang bisa berupa string/angka." },
    { question: "Apa output dari: print(len([1, 2, 3, 4, 5]))", options: ["5", "4", "[1,2,3,4,5]", "Error"], correctIndex: 0, explanation: "len() mengembalikan jumlah elemen dalam list, yaitu 5." },
    { question: "Operasi set manakah yang menghasilkan irisan (anggota yang sama di kedua set)?", options: ["set_a & set_b", "set_a | set_b", "set_a - set_b", "set_a ^ set_b"], correctIndex: 0, explanation: "& (intersection) mengembalikan elemen yang ada di kedua set. | = union (gabung), - = difference (selisih)." },
  ], 4, 100, "beginner"),
]

export default {
  title: "Struktur Data Dasar",
  desc: "List, dictionary, dan set — menyimpan, mengelola, dan memanipulasi kumpulan data",
  order: 7,
  xpReward: 150,
  scenarios,
}
