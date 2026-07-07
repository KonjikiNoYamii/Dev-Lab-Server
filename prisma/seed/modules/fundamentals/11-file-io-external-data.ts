import { S, lesson, lab, quiz, quizSet, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Membaca & Menulis File Teks", "Bekerja dengan file teks menggunakan Python — baca, tulis, append", [
    { type: "subtitle", content: "1. Membuka File" },
    { type: "text", content: "Fungsi <b>open()</b> adalah pintu ke semua operasi file. Mode menentukan apa yang bisa kamu lakukan:" },
    { type: "table", content: { headers: ["Mode", "Artinya", "Catatan"], rows: [
      ["'r'", "Read (baca)", "File harus sudah ada, error jika tidak"],
      ["'w'", "Write (tulis)", "Timpa file jika sudah ada, buat baru jika belum"],
      ["'a'", "Append (tambah)", "Tambah ke akhir file, buat baru jika belum"],
      ["'r+'", "Read + Write", "File harus sudah ada"],
    ]}},
    { type: "code", content: "# Cara 1: Manual close\nfile = open(\"catatan.txt\", \"w\")\nfile.write(\"Baris pertama\\n\")\nfile.close()  # WAJIB — atau file bisa korup!\n\n# Cara 2: With statement (AMAN, auto-close)\nwith open(\"catatan.txt\", \"w\") as file:\n    file.write(\"Baris pertama\\n\")\n    file.write(\"Baris kedua\\n\")\n# File otomatis ditutup di sini\n\n# Membaca file:\nwith open(\"catatan.txt\", \"r\") as file:\n    isi = file.read()        # Baca semua\n    baris = file.readlines()  # Baca sebagai list\n    for line in file:         # Baca baris per baris\n        print(line.strip())" },
    { type: "subtitle", content: "2. Bekerja dengan Path" },
    { type: "code", content: "import os\n\n# Cek apakah file/folder ada:\nprint(os.path.exists(\"catatan.txt\"))  # True/False\nprint(os.path.isfile(\"catatan.txt\"))  # True kalau file\nprint(os.path.isdir(\"folder\"))        # True kalau folder\n\n# Manipulasi path:\npath = os.path.join(\"folder\", \"sub\", \"file.txt\")\nnama = os.path.basename(path)    # \"file.txt\"\nfolder = os.path.dirname(path)   # \"folder/sub\"\nnama, ext = os.path.splitext(path)  # ('folder/sub/file', '.txt')\n\n# Daftar isi folder:\nfor item in os.listdir(\".\"):\n    print(item)" },
  ], 1, 100, "intermediate"),
  lesson("Format JSON & API Publik", "Membaca/menulis JSON dan memanggil API publik dari Python", [
    { type: "subtitle", content: "1. JSON — Bahasa Universal Data" },
    { type: "text", content: "JSON (JavaScript Object Notation) adalah format pertukaran data yang paling banyak dipakai di web. Strukturnya mirip dictionary/list Python." },
    { type: "code", content: "import json\n\n# Python dict → JSON string (serialize)\ndata = {\n    \"nama\": \"Budi\",\n    \"usia\": 25,\n    \"hobi\": [\"coding\", \"membaca\"],\n    \"status\": True\n}\njson_str = json.dumps(data, indent=2)\nprint(json_str)\n# Output:\n# {\n#   \"nama\": \"Budi\",\n#   \"usia\": 25,\n#   ...\n# }\n\n# JSON string → Python dict (deserialize)\ndata_kembali = json.loads(json_str)\nprint(data_kembali[\"nama\"])  # Budi\n\n# Simpan ke file:\nwith open(\"data.json\", \"w\") as f:\n    json.dump(data, f, indent=2)\n\n# Baca dari file:\nwith open(\"data.json\", \"r\") as f:\n    data = json.load(f)" },
    { type: "subtitle", content: "2. Memanggil API Publik" },
    { type: "text", content: "API (Application Programming Interface) adalah cara program berbicara satu sama lain lewat internet. Kamu bisa minta data dari server dan mendapatkannya dalam format JSON." },
    { type: "code", content: "import urllib.request\nimport json\n\n# Panggil API publik (contoh: data cuaca)\nurl = \"https://api.open-meteo.com/v1/forecast?latitude=-6.2&longitude=106.8&current_weather=true\"\n\nwith urllib.request.urlopen(url) as response:\n    data = json.loads(response.read())\n\nprint(data[\"current_weather\"])\n# Output: {'temperature': 28.3, 'windspeed': 12.5, ...}" },
  ], 2, 100, "intermediate"),
  lab("Praktek: Simpan Progress ke File", "Buat program yang menyimpan data secara persisten ke file JSON", [
    { id: "s1", instruction: "Buat file catatan.py dengan fungsi simpan_catatan() dan baca_catatan()", why: "Penyimpanan persistent memungkinkan data bertahan setelah program ditutup. File JSON adalah format paling sederhana.", hint: "echo 'import json, os' > /root/catatan.py && echo 'FILE = \"catatan.json\"' >> /root/catatan.py && echo 'def baca_catatan():' >> /root/catatan.py && echo '    if not os.path.exists(FILE): return []' >> /root/catatan.py && echo '    with open(FILE, \"r\") as f: return json.load(f)' >> /root/catatan.py", expectedOutput: "(tidak ada output)", explanation: "Fungsi baca_catatan() mengecek apakah file ada, lalu membaca dan mengembalikan data JSON sebagai list Python.", validation: [{ type: "file_exists", path: "/root/catatan.py" }] },
    { id: "s2", instruction: "Tambahkan fungsi simpan_catatan(isi) dan tambah_catatan(teks)", why: "Dua fungsi terpisah: satu untuk menimpa, satu untuk menambahkan catatan baru.", hint: "echo 'def simpan_catatan(isi):' >> /root/catatan.py && echo '    with open(FILE, \"w\") as f: json.dump(isi, f, indent=2)' >> /root/catatan.py && echo 'def tambah_catatan(teks):' >> /root/catatan.py && echo '    catatan = baca_catatan()' >> /root/catatan.py && echo '    catatan.append({\"teks\": teks, \"done\": False})' >> /root/catatan.py && echo '    simpan_catatan(catatan)' >> /root/catatan.py", expectedOutput: "(tidak ada output)", explanation: "tambah_catatan() membaca data lama, menambahkan item baru, lalu menyimpan kembali. Data tetap persisten.", validation: [{ type: "file_contains", path: "/root/catatan.py", contains: "def simpan_catatan" }] },
    { id: "s3", instruction: "Tambahkan fungsi tandai_selesai(index) untuk menandai catatan selesai", why: "Fungsi ini memodifikasi data yang sudah ada — latihan update data dalam JSON.", hint: "echo 'def tandai_selesai(index):' >> /root/catatan.py && echo '    catatan = baca_catatan()' >> /root/catatan.py && echo '    if 0 <= index < len(catatan):' >> /root/catatan.py && echo '        catatan[index][\"done\"] = True' >> /root/catatan.py && echo '        simpan_catatan(catatan)' >> /root/catatan.py && echo '        return True' >> /root/catatan.py && echo '    return False' >> /root/catatan.py", expectedOutput: "(tidak ada output)", explanation: "Validasi range index mencegah IndexError. Fungsi mengembalikan True/False sebagai indikator sukses.", validation: [{ type: "file_contains", path: "/root/catatan.py", contains: "def tandai_selesai" }] },
    { id: "s4", instruction: "Test dengan menambah 2 catatan, tandai selesai salah satu, lalu baca semua", why: "End-to-end test untuk seluruh fungsi CRUD (Create, Read, Update).", hint: "python3 -c \"exec(open('/root/catatan.py').read()); tambah_catatan('Belajar Python'); tambah_catatan('Buat proyek'); tandai_selesai(0); print(baca_catatan())\"", expectedOutput: "[{'teks': 'Belajar Python', 'done': True}, {'teks': 'Buat proyek', 'done': False}]", explanation: "Data tersimpan di file catatan.json. Catatan pertama ditandai selesai (True), catatan kedua belum.", validation: [{ type: "command_history", command: "python3" }] },
  ], 3, 200, "advanced"),
  quizSet("Kuis: File I/O & Data Eksternal", "Uji pemahaman tentang file I/O, JSON, dan API", [
    { question: "Apa keuntungan using 'with open()' dibanding open()/close() manual?", options: ["File otomatis ditutup meskipun terjadi error", "Kode berjalan lebih cepat", "File bisa dibuka di mode berbeda", "Tidak perlu import library"], correctIndex: 0, explanation: "With statement (context manager) menjamin file ditutup otomatis, bahkan jika terjadi exception di dalam blok." },
    { question: "Mode open() apa yang digunakan untuk menambah isi ke akhir file tanpa menghapus isi lama?", options: ["'a' (append)", "'w' (write)", "'r' (read)", "'r+' (read/write)"], correctIndex: 0, explanation: "Mode 'a' (append) menambahkan data ke akhir file. Mode 'w' justru menimpa file yang sudah ada." },
    { question: "Apa fungsi json.dumps() di Python?", options: ["Mengubah Python dict menjadi string JSON", "Mengubah string JSON menjadi Python dict", "Menyimpan JSON ke file", "Membaca JSON dari file"], correctIndex: 0, explanation: "json.dumps() = dump string — mengubah object Python menjadi string JSON. json.loads() = load string — kebalikannya." },
    { question: "Apa itu API dalam konteks pemrograman?", options: ["Antarmuka untuk program berkomunikasi satu sama lain", "Jenis database baru", "Bahasa pemrograman", "Format file"], correctIndex: 0, explanation: "API (Application Programming Interface) memungkinkan aplikasi yang berbeda saling bertukar data, biasanya lewat HTTP/HTTPS dalam format JSON." },
  ], 4, 100, "beginner"),
]

export default {
  title: "File I/O & Data Eksternal",
  desc: "Membaca/menulis file teks, JSON, memanggil API publik — program yang terhubung ke dunia luar",
  order: 11,
  xpReward: 175,
  scenarios,
}
