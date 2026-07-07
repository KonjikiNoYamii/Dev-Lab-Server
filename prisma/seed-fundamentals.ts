import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function getOrCreateTrack() {
  let track = await prisma.track.findUnique({ where: { slug: 'fundamentals' } })
  if (!track) {
    track = await prisma.track.create({
      data: { slug: 'fundamentals', name: 'Fundamentals', desc: 'Dasar-dasar yang wajib dikuasai sebelum belajar DevOps, Networking, atau Security.', icon: 'terminal', order: 0 },
    })
  }
  return track
}

async function getOrCreateModule(trackId: string, title: string, desc: string, order: number, xpReward = 100) {
  let mod = await prisma.module.findFirst({ where: { trackId, title } })
  if (!mod) {
    mod = await prisma.module.create({ data: { trackId, title, desc, order, xpReward } })
  }
  return mod
}

async function createScenario(moduleId: string, title: string, desc: string, instructions: string, type: string, config: any, order: number, difficulty = 'beginner', xpReward = 100) {
  const existing = await prisma.scenario.findFirst({ where: { moduleId, title } })
  if (existing) {
    console.log(`  EXISTS: ${title}`)
    return
  }
  await prisma.scenario.create({
    data: {
      moduleId, title, desc, instructions, type,
      config: JSON.stringify(config),
      order, difficulty, xpReward,
    },
  })
  console.log(`  CREATED: ${title} (${type})`)
}

async function main() {
  console.log('\n=== Seeding Fundamentals Track ===\n')
  const track = await getOrCreateTrack()

  // ─── MODULE 1: Terminal & CLI Dasar ───
  const m1 = await getOrCreateModule(track.id, 'Terminal & CLI Dasar',
    'Kuasai terminal Linux, perintah dasar, shell scripting, dan administrasi sistem — fondasi utama seorang engineer.',
    0, 150)

  // Keep existing 5 scenarios, add new ones starting at order 6
  const existingM1 = await prisma.scenario.count({ where: { moduleId: m1.id } })
  let order = existingM1 + 1

  // 6. File Permissions & Ownership
  await createScenario(m1.id,
    'File Permissions & Ownership',
    'Pahami sistem izin file Linux: rwx, chmod, chown, dan special permissions.',
    `# File Permissions & Ownership\n\nLinux adalah sistem multi-user. Setiap file dan direktori memiliki izin yang menentukan siapa saja yang bisa membaca, menulis, atau mengeksekusinya.\n\n## 1. Melihat Izin File\nGunakan \`ls -l\` untuk melihat izin:\n\`\`\`\n-rw-r--r--  1 user group 1024 Jan 1 12:00 file.txt\n\`\`\`\n\n10 karakter pertama:\n- Karakter 1: tipe file (- file, d direktori, l symlink)\n- Karakter 2-4: izin pemilik (owner)\n- Karakter 5-7: izin grup\n- Karakter 8-10: izin lainnya (others)\n\n## 2. Notasi Numerik (Octal)\n- r = 4, w = 2, x = 1\n- rwx = 7, rw- = 6, r-x = 5, r-- = 4\n- Contoh: chmod 755 script.sh\n\n## 3. Mengubah Izin dengan chmod\n- chmod u+x file (tambah execute untuk user)\n- chmod g-w file (hapus write untuk group)\n- chmod o=r file (set read-only untuk others)\n- chmod -R 755 folder (rekursif)\n\n## 4. Mengubah Kepemilikan dengan chown\n- chown user file\n- chown user:group file\n- chown -R user:group folder\n\n## 5. Special Permissions\n- SUID (4000): Program jalan sebagai pemilik\n- SGID (2000): File baru di folder mewarisi grup\n- Sticky Bit (1000): Hanya pemilik bisa hapus file\n\n## 6. Umask\nUmask menentukan izin default file baru:\n- umask 022 → file 644, folder 755\n- umask 077 → file 600, folder 700`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Permission Penting?' },
      { type: 'text', content: 'Tanpa izin akses, user A bisa menghapus file user B. Sistem permission Linux adalah fondasi keamanan multi-user. Di server produksi, kesalahan permission bisa menyebabkan kebocoran data atau downtime.' },
      { type: 'subtitle', content: 'Struktur Izin File' },
      { type: 'code', content: '$ ls -l script.sh\n-rwxr-xr--  1 aldi devops 1024 Jan 1 12:00 script.sh' },
      { type: 'text', content: 'Baris di atas berarti: file biasa (-), owner punya rwx, group punya r-x, others punya r--. Pemiliknya adalah aldi, grupnya devops.' },
      { type: 'subtitle', content: 'Praktik Terbaik' },
      { type: 'list', items: ['File konfigurasi: 600 (hanya owner)', 'Script yang dijalankan: 755', 'Folder publik: 755', 'File sensitif (.env, key): 400', 'Jangan pernah chmod 777 di produksi'] },
    ]},
    order++, 'beginner', 80)

  // 7. Text Processing
  await createScenario(m1.id,
    'Text Processing dengan grep, sed, awk',
    'Pelajari tools manipulasi teks paling powerful di Linux: grep untuk pencarian, sed untuk substitusi, awk untuk pemrosesan kolom.',
    `# Text Processing di Terminal\n\nKemampuan memproses teks adalah skill paling penting di terminal. Log file, output command, konfigurasi — semuanya teks.\n\n## 1. grep — Filter Baris\nMencari baris yang cocok dengan pattern:\n\`\`\`\ngrep "error" app.log\ngrep -i "warning" app.log    # case-insensitive\ngrep -r "TODO" ./src/        # rekursif\ngrep -c "failed" *.log       # hitung jumlah\ngrep -E "error|critical" log # regex extended\n\`\`\`\n\n## 2. sed — Stream Editor\nSubstitusi teks:\n\`\`\`\nsed 's/foo/bar/g' file.txt         # ganti semua\nsed -i 's/foo/bar/' file.txt        # in-place\nsed 's/^/  /' file.txt              # tambah indentasi\nsed '/pattern/d' file.txt           # hapus baris\n\`\`\`\n\n## 3. awk — Pemrosesan Kolom\n\`\`\`\nawk '{print \$1, \$3}' file.txt        # cetak kolom 1 & 3\nawk '\$3 > 50 {print \$0}' data.txt    # filter baris\nawk -F: '{print \$1}' /etc/passwd     # delimiter kustom\nawk '{sum+=\$1} END {print sum}' nums # agregasi\n\`\`\`\n\n## 4. Kombinasi Tools\n\`\`\`\n# Cari 5 IP paling banyak di access log\ncat access.log | awk '{print \$1}' | sort | uniq -c | sort -rn | head -5\n\`\`\`\n\n## 5. Tools Lain\n- cut: potong kolom\n- sort: urutkan\n- uniq: hapus duplikat\n- wc: hitung baris/kata/karakter\n- tr: transliterasi karakter`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Text Processing?' },
      { type: 'text', content: 'Server produksi menghasilkan jutaan baris log per hari. Dengan grep, sed, dan awk, kamu bisa menemukan bottleneck, error, dan attack pattern dalam hitungan detik — tanpa perlu tool GUI.' },
      { type: 'subtitle', content: 'Pola Pikir: Filter, Transform, Aggregate' },
      { type: 'text', content: 'Kombinasi tools terminal mengikuti pola: ambil data → filter → transform → aggregate. Pahami pola ini, dan kamu bisa mengolah data apapun.' },
      { type: 'subtitle', content: 'Tantangan Nyata' },
      { type: 'text', content: 'Seorang DevOps engineer menemukan server tiba-tiba lambat. Dengan grep "OutOfMemory" dan awk untuk agregasi per jam, dia menemukan memory leak di deploy terbaru dalam 5 menit.' },
    ]},
    order++, 'beginner', 100)

  // 8. Process Management
  await createScenario(m1.id,
    'Process Management',
    'Belajar mengelola proses Linux: ps, top, kill, background jobs, dan systemd services.',
    `# Process Management di Linux\n\nProses adalah program yang berjalan. Setiap proses punya PID (Process ID). Memahami proses adalah kunci debugging dan monitoring.\n\n## 1. Melihat Proses dengan ps\n\`\`\`\nps aux                    # semua proses\nps aux --sort=-%mem       # urut by memory\nps aux | grep nginx       # cari proses nginx\nps -ef --forest           # tampilkan tree\n\`\`\`\n\n## 2. Monitor Real-time dengan top/htop\n\`\`\`\ntop                       # tampilan real-time\nhtop                      # lebih user-friendly (install dulu)\n\`\`\`\n\nKolom penting: PID, USER, %CPU, %MEM, COMMAND.\n\n## 3. Mengirim Sinyal dengan kill\n\`\`\`\nkill -15 PID   # SIGTERM — stop gracefully\nkill -9 PID    # SIGKILL — force stop\nkill -1 PID    # SIGHUP — reload konfigurasi\nkillall nginx  # kill semua proses nginx\n\`\`\`\n\n## 4. Background & Foreground\n\`\`\`\ncommand &                 # jalankan di background\nCtrl+Z                    # suspend\njobs                      # lihat background jobs\nbg %1                     # lanjutkan di background\nfg %1                     # bawa ke foreground\nnohup command &           # tahan walau terminal ditutup\n\`\`\`\n\n## 5. Systemd Services\n\`\`\`\nsystemctl status nginx\nsystemctl start|stop|restart nginx\nsystemctl enable|disable nginx\njournalctl -u nginx -f    # lihat log service\n\`\`\`\n\n## 6. Nice Value & Priority\nProses prioritas rendah (nice 19) tidak akan mengganggu proses prioritas normal.\n\`\`\`\nnice -n 10 ./heavy-task\nrenice -n 5 -p PID\n\`\`\``,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Memahami Proses?' },
      { type: 'text', content: 'Di server produksi, kamu akan sering menemukan: CPU 100%, memory habis, proses hang, atau service mati tanpa sebab. Tanpa pemahaman process management, debugging terasa seperti mencari jarum di tumpukan jerami.' },
      { type: 'subtitle', content: 'Skenario Nyata' },
      { type: 'text', content: 'Seorang engineer melihat server melambat. Top menunjukkan proses PHP-FPM mengambil 80% memory. Dengan kill -9, proses dihentikan. Dengan systemctl restart php-fpm, service kembali normal. Dengan journalctl, ditemukan penyebabnya: memory leak dari kode baru.' },
      { type: 'subtitle', content: 'Praktik Terbaik' },
      { type: 'list', items: ['Gunakan SIGTERM dulu sebelum SIGKILL', 'Pantau dengan top/htop secara rutin', 'Set resource limits (ulimit) untuk tiap service', 'Gunakan systemd daripada init script manual', 'Log semua restart ke centralized logging'] },
    ]},
    order++, 'beginner', 80)

  // 9. Lab: File Management
  await createScenario(m1.id,
    'Praktek: File & Directory Management',
    'Praktik langsung mengelola file dan direktori: create, read, update, delete, permissions, dan pencarian.',
    `# Lab: File & Directory Management\n\nPraktikkan perintah-perintah manajemen file Linux langsung di terminal.\n\n## Tugas:\n\n1. Buat struktur direktori: \`~/project/src/\`, \`~/project/docs/\`, \`~/project/backup/\`\n2. Buat file \`README.md\` di \`~/project/\` dengan konten "# My Project"\n3. Salin file \`~/project/README.md\` ke \`~/project/docs/intro.md\`\n4. Ubah permission \`~/project/docs/intro.md\` menjadi 644\n5. Cari semua file .md di \`~/project/\`\n6. Buat file \`~/project/src/app.py\` dan ubah ownership (simulasi)\n7. Buat symbolic link \`~/project/readme\` yang mengarah ke \`README.md\`\n8. Compress folder \`~/project/backup/\` dengan tar+gzip`,
    'terminal-lab',
    { initialCwd: '/root', steps: [
      { id: 's1', instruction: 'Buat direktori project dengan sub-direktori src, docs, backup', hint: 'mkdir -p ~/project/{src,docs,backup}', why: 'Struktur direktori yang rapi adalah fondasi project yang terorganisir.', validation: [{ type: 'command_history', command: 'mkdir' }] },
      { id: 's2', instruction: 'Buat file README.md di ~/project dengan konten "# My Project"', hint: "echo '# My Project' > ~/project/README.md", why: 'File README adalah halaman depan project kamu.', validation: [{ type: 'command_history', command: 'echo' }] },
      { id: 's3', instruction: 'Salin README.md ke docs/intro.md', hint: 'cp ~/project/README.md ~/project/docs/intro.md', why: 'Copy file adalah operasi sehari-hari.', validation: [{ type: 'command_history', command: 'cp' }] },
      { id: 's4', instruction: 'Ubah permission docs/intro.md menjadi 644', hint: 'chmod 644 ~/project/docs/intro.md', why: '644 berarti owner bisa baca/tulis, group dan others hanya baca.', validation: [{ type: 'command_history', command: 'chmod' }] },
      { id: 's5', instruction: 'Cari semua file .md di folder project', hint: 'find ~/project -name "*.md"', why: 'find adalah tool pencarian file paling powerful di Linux.', validation: [{ type: 'command_history', command: 'find' }] },
      { id: 's6', instruction: 'Compress folder backup dengan tar.gz', hint: 'tar -czf ~/project/backup.tar.gz -C ~/project/backup .', why: 'Archiving penting untuk backup dan distribusi.', validation: [{ type: 'command_history', command: 'tar' }] },
      { id: 's7', instruction: 'Lihat isi file README.md dengan cat', hint: 'cat ~/project/README.md', why: 'Melihat isi file adalah operasi paling dasar.', validation: [{ type: 'command_history', command: 'cat' }] },
    ], settings: { timeLimit: 15, maxAttempts: 3, passingScore: 70 } },
    order++, 'beginner', 150)

  // 10. Lab: Text Processing
  await createScenario(m1.id,
    'Praktek: Text Processing',
    'Praktikkan grep, sed, awk untuk memproses file log dan data teks.',
    `# Lab: Text Processing\n\nSebuah file server.log berisi data request server. Gunakan grep, sed, dan awk untuk menganalisisnya.\n\n## Skenario:\n\nFile /root/server.log sudah tersedia. Setiap baris berisi format:\n\`IP - - [TIMESTAMP] "METHOD /path HTTP/1.1" STATUS_CODE BYTES\`\n\n### Tugas:\n1. Cari semua request dengan status code 500 (server error)\n2. Cari semua request dari IP 192.168.1.1\n3. Hitung berapa baris yang mengandung "GET /api"\n4. Tampilkan hanya kolom IP dan status code (kolom 1 dan 9)\n5. Urutkan IP berdasarkan frekuensi request (terbanyak ke terendah)\n6. Ganti semua "404" menjadi "404 NOT FOUND" dengan sed\n7. Tampilkan total ukuran (bytes) dari semua request`,
    'terminal-lab',
    { initialCwd: '/root', steps: [
      { id: 's1', instruction: 'Buat file server.log dengan data contoh', hint: "cat > /root/server.log << 'EOF'\n192.168.1.1 - - [10/Jan/2024:12:00:01] \"GET /api/users HTTP/1.1\" 200 1234\n192.168.1.2 - - [10/Jan/2024:12:00:02] \"POST /api/login HTTP/1.1\" 500 0\n192.168.1.1 - - [10/Jan/2024:12:01:01] \"GET /api/products HTTP/1.1\" 200 5678\n10.0.0.1 - - [10/Jan/2024:12:02:01] \"GET /index.html HTTP/1.1\" 404 234\n192.168.1.3 - - [10/Jan/2024:12:03:01] \"GET /api/users HTTP/1.1\" 200 3456\n192.168.1.2 - - [10/Jan/2024:12:04:01] \"POST /api/checkout HTTP/1.1\" 500 0\n10.0.0.1 - - [10/Jan/2024:12:05:01] \"GET /api/products HTTP/1.1\" 200 7890\n192.168.1.1 - - [10/Jan/2024:12:06:01] \"GET /images/logo.png HTTP/1.1\" 304 0\nEOF", why: 'Data log realistis untuk latihan text processing.', validation: [{ type: 'command_history', command: 'cat' }] },
      { id: 's2', instruction: 'Cari semua baris dengan status code 500', hint: 'grep " 500 " /root/server.log', why: 'Mencari error adalah use case paling umum grep.', validation: [{ type: 'command_history', command: 'grep' }] },
      { id: 's3', instruction: 'Hitung total ukuran bytes dari semua request menggunakan awk', hint: "awk '{sum+=\\$NF} END {print sum}' /root/server.log", why: 'awk bisa melakukan kalkulasi numerik pada kolom.', validation: [{ type: 'command_history', command: 'awk' }] },
      { id: 's4', instruction: 'Tampilkan hanya kolom IP dan path URL', hint: "awk '{print \\$1, \\$7}' /root/server.log", why: 'Memproyeksikan kolom tertentu dari data.', validation: [{ type: 'command_history', command: 'awk' }] },
      { id: 's5', instruction: 'Ganti semua "404" menjadi "404 NOT FOUND"', hint: "sed 's/404/404 NOT FOUND/g' /root/server.log", why: 'sed untuk transformasi teks massal.', validation: [{ type: 'command_history', command: 'sed' }] },
      { id: 's6', instruction: 'Hitung berapa request GET', hint: 'grep -c "\"GET" /root/server.log', why: '-c menghitung jumlah kecocokan, tidak menampilkan baris.', validation: [{ type: 'command_history', command: 'grep' }] },
    ], settings: { timeLimit: 20, maxAttempts: 3, passingScore: 70 } },
    order++, 'beginner', 150)

  // 11. Quiz: Text Processing
  await createScenario(m1.id,
    'Kuis: File, Text & Process Management',
    'Evaluasi pemahaman tentang file permissions, text processing, dan process management.',
    '', 'multiple-choice',
    { questions: [
      { question: 'Apa arti permission 755 pada sebuah file?', options: ['Owner: rwx, Group: r-x, Others: r-x', 'Owner: rwx, Group: rwx, Others: r-x', 'Owner: r--, Group: r-x, Others: r-x', 'Owner: rwx, Group: r--, Others: r-x'], correct: 0 },
      { question: 'Perintah apa yang digunakan untuk mencari file yang mengandung kata "error"?', options: ['grep "error" file', 'find "error" file', 'search "error" file', 'locate "error" file'], correct: 0 },
      { question: 'Apa fungsi sinyal SIGTERM (kill -15)?', options: ['Menghentikan proses secara graceful', 'Menghentikan proses secara paksa', 'Me-reload konfigurasi', 'Men-suspend proses'], correct: 0 },
      { question: 'Perintah awk \'{print $1}\' file.txt akan:', options: ['Mencetak kolom pertama setiap baris', 'Mencetak baris pertama', 'Mencetak file pertama', 'Menghapus kolom pertama'], correct: 0 },
      { question: 'Apa perbedaan antara pipe (|) dan redirect (>)?', options: ['Pipe menghubungkan output ke input perintah lain, redirect menulis ke file', 'Pipe menulis ke file, redirect ke perintah lain', 'Tidak ada perbedaan', 'Pipe untuk text processing, redirect untuk binary'], correct: 0 },
      { question: 'Perintah apa untuk melihat proses yang berjalan secara real-time?', options: ['top', 'ps aux', 'ls -la', 'cat /proc'], correct: 0 },
      { question: 'Apa yang dilakukan sed -i \'s/foo/bar/g\' file?', options: ['Mengganti semua foo dengan bar di file secara langsung', 'Menampilkan file dengan foo diganti bar', 'Membuat file backup', 'Menghapus semua baris yang mengandung foo'], correct: 0 },
      { question: 'File permission 600 berarti:', options: ['Owner bisa baca/tulis, lainnya tidak bisa apa-apa', 'Owner bisa baca/tulis/exec, group read', 'Semua user bisa baca/tulis', 'Owner read-only'], correct: 0 },
    ]},
    order++, 'beginner', 100)

  // 12. Shell Scripting Dasar
  await createScenario(m1.id,
    'Shell Scripting Dasar',
    'Belajar membuat script bash: shebang, variabel, input-output, dan struktur dasar script.',
    `# Shell Scripting Dasar\n\nShell script adalah file berisi kumpulan perintah terminal yang dijalankan berurutan. Ini adalah "lem" yang menghubungkan semua tool Linux.\n\n## 1. Struktur Dasar Script\n\n\`\`\`bash\n#!/bin/bash\n# Ini komentar\n\necho "Hello, World!"\n\`\`\`\n\nBaris pertama (shebang) memberi tahu sistem interpreter mana yang digunakan.\n\n## 2. Variabel\n\`\`\`bash\nNAME="Aldi"\necho "Halo, $NAME!"\necho "Halo, \${NAME}!"  # sama, tapi lebih aman\n\`\`\`\n\nAturan: tanpa spasi sebelum/tentang =, case-sensitive.\n\n## 3. Input dari User\n\`\`\`bash\nread -p "Masukkan nama: " nama\necho "Halo $nama!"\n\`\`\`\n\n## 4. Argument Script\n\`\`\`bash\necho "Argumen 1: $1"\necho "Argumen 2: $2"\necho "Semua argumen: $@"\necho "Jumlah argumen: $#"\n\`\`\`\n\n## 5. Exit Status\nSetiap perintah mengembalikan exit code: 0 = sukses, 1-255 = error.\n\`\`\`bash\nls /exist && echo "OK" || echo "FAIL"\necho $?  # cek exit code terakhir\n\`\`\``,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Shell Scripting?' },
      { type: 'text', content: 'Di DevOps, kamu akan: backup database tiap malam, deploy aplikasi, rotate log, monitoring health check — semuanya otomatis dengan shell script. Tanpa scripting, kamu harus manual setiap kali.' },
      { type: 'subtitle', content: 'Shebang yang Benar' },
      { type: 'text', content: 'Selalu gunakan #!/bin/bash atau #!/usr/bin/env bash. Yang kedua lebih portabel karena menggunakan PATH environment.' },
      { type: 'subtitle', content: 'Debugging Script' },
      { type: 'text', content: 'Jalankan dengan bash -x script.sh untuk melihat setiap baris yang dieksekusi. Ini adalah teknik debugging paling efektif.' },
    ]},
    order++, 'beginner', 80)

  // 13. Variables, Conditions, Loops
  await createScenario(m1.id,
    'Variables, Conditions & Loops',
    'Pelajari control flow dalam shell scripting: if-else, for, while, case, dan operator perbandingan.',
    `# Control Flow dalam Shell Script\n\n## 1. Conditional (if-else)\n\n\`\`\`bash\nif [ kondisi ]; then\n    perintah\nelif [ kondisi ]; then\n    perintah\nelse\n    perintah\nfi\n\`\`\`\n\n## 2. Operator Perbandingan\n\n**String:**\n\`\`\`bash\n[ "$a" = "$b" ]   # sama\n[ "$a" != "$b" ]  # tidak sama\n[ -z "$a" ]       # string kosong\n[ -n "$a" ]       # string tidak kosong\n\`\`\`\n\n**Angka:**\n\`\`\`bash\n[ "$a" -eq "$b" ]  # equal\n[ "$a" -ne "$b" ]  # not equal\n[ "$a" -gt "$b" ]  # greater than\n[ "$a" -lt "$b" ]  # less than\n\`\`\`\n\n**File:**\n\`\`\`bash\n[ -f "file" ]   # file exists\n[ -d "dir" ]    # directory exists\n[ -x "file" ]   # executable\n[ -e "path" ]   # exists (file or dir)\n\`\`\`\n\n## 3. For Loop\n\n\`\`\`bash\nfor i in {1..5}; do\n    echo "Iterasi $i"\ndone\n\nfor file in *.txt; do\n    echo "Memproses $file"\ndone\n\`\`\`\n\n## 4. While Loop\n\n\`\`\`bash\ncount=1\nwhile [ $count -le 5 ]; do\n    echo "Count: $count"\n    ((count++))\ndone\n\n# Baca file baris per baris\nwhile IFS= read -r line; do\n    echo "$line"\ndone < file.txt\n\`\`\`\n\n## 5. Case Statement\n\n\`\`\`bash\ncase "$1" in\n    start) echo "Starting..." ;;\n    stop) echo "Stopping..." ;;\n    restart) echo "Restarting..." ;;\n    *) echo "Usage: $0 {start|stop|restart}" ;;\nesac\n\`\`\``,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Control Flow = Otomatisasi' },
      { type: 'text', content: 'If-else untuk pengambilan keputusan, loop untuk repetisi, case untuk multi-cabang. Kombinasikan ketiganya dan kamu bisa mengotomatiskan apapun di Linux.' },
      { type: 'subtitle', content: 'Pola Umum: Loop + Kondisi' },
      { type: 'code', content: 'for file in /var/log/*.log; do\n  if [ "$(stat -c%s "$file")" -gt 1000000 ]; then\n    gzip "$file"\n    echo "Compressed: $file"\n  fi\ndone' },
      { type: 'text', content: 'Script di atas mengecek semua file .log, dan jika ada yang > 1MB, di-compress. Ini adalah pola nyata log rotation.' },
    ]},
    order++, 'beginner', 100)

  // 14. Functions & Arguments
  await createScenario(m1.id,
    'Functions & Arguments dalam Script',
    'Belajar membuat fungsi di shell script, passing arguments, return value, dan scope variabel.',
    `# Functions & Arguments\n\n## 1. Definisi Fungsi\n\n\`\`\`bash\n# Style 1\nfunction nama() {\n    perintah\n}\n\n# Style 2 (lebih portabel)\nnama() {\n    perintah\n}\n\`\`\`\n\n## 2. Memanggil Fungsi\n\`\`\`bash\nhello() {\n    echo "Hello, $1!"\n}\n\nhello "Aldi"   # Output: Hello, Aldi!\n\`\`\`\n\n## 3. Return Value\nFungsi di shell mengembalikan exit code (0-255), bukan return value seperti bahasa lain.\n\n\`\`\`bash\nis_file_exists() {\n    [ -f "$1" ] && return 0 || return 1\n}\n\nif is_file_exists "/etc/passwd"; then\n    echo "File exists"\nfi\n\`\`\`\n\nUntuk mengembalikan data, gunakan echo dan command substitution:\n\`\`\`bash\nget_date() {\n    echo "$(date +%Y-%m-%d)"\n}\n\ntoday=$(get_date)\necho "Today: $today"\n\`\`\`\n\n## 4. Local Variables\nGunakan local untuk variabel yang hanya ada di dalam fungsi:\n\`\`\`bash\nmyfunc() {\n    local var="local"\n    global_var="global"\n}\n\`\`\`\n\n## 5. Contoh: Backup Script\n\`\`\`bash\nbackup_db() {\n    local db=$1\n    local dest=$2\n    local file="\${dest}/\${db}_\$(date +%Y%m%d).sql"\n    mysqldump "$db" > "$file"\n    gzip "$file"\n    echo "Backup: $file.gz"\n}\n\nbackup_db "myapp" "/var/backups"\n\`\`\``,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Fungsi?' },
      { type: 'text', content: 'Fungsi membuat script modular, reusable, dan mudah di-debug. Bayangkan backup_db() dipanggil untuk 10 database berbeda — tanpa fungsi kamu akan copy-paste 10 kali.' },
      { type: 'subtitle', content: 'Best Practices' },
      { type: 'list', items: ['Selalu gunakan local untuk variabel fungsi', 'Beri nama fungsi dengan kata kerja (get_, set_, check_, backup_)', 'Satu fungsi = satu tanggung jawab', 'Validasi argumen di awal fungsi'] },
      { type: 'subtitle', content: 'Sumber Error Umum' },
      { type: 'text', content: 'Lupa spasi setelah [ atau sebelum ] → syntax error. Gunakan spasi: [ "$var" = "value" ]' },
    ]},
    order++, 'beginner', 80)

  // 15. Lab: Scripting Automation
  await createScenario(m1.id,
    'Praktek: Scripting Automation',
    'Buat script bash untuk otomatisasi: backup, monitoring, dan reporting.',
    `# Lab: Scripting Automation\n\nBuat script-script berikut dan jalankan di terminal.\n\n## Tugas:\n\n1. Buat file backup.sh yang:\n   - Menerima argumen: direktori sumber\n   - Membuat backup dengan format nama: backup_YYYYMMDD_HHMMSS.tar.gz\n   - Menampilkan ukuran file backup\n   - Hanya backup jika direktori sumber ada\n\n2. Buat file system-check.sh yang:\n   - Mengecek disk usage dengan df -h\n   - Mengecek memory usage dengan free -h\n   - Mengecek 5 proses dengan CPU tertinggi\n   - Menulis semua output ke file laporan\n\n3. Jalankan kedua script dan verifikasi`,
    'terminal-lab',
    { initialCwd: '/root', steps: [
      { id: 's1', instruction: 'Buat script backup.sh', hint: "cat > /root/backup.sh << 'SCRIPT'\n#!/bin/bash\nSRC=\"$1\"\nif [ ! -d \"$SRC\" ]; then\n  echo \"Error: $SRC not found\"\n  exit 1\nfi\nDEST=\"/root/backup_$(date +%Y%m%d_%H%M%S).tar.gz\"\ntar -czf \"$DEST\" -C \"$(dirname \"$SRC\")\" \"$(basename \"$SRC\")\"\necho \"Backup: $DEST\"\nls -lh \"$DEST\"\nSCRIPT", why: 'Script backup dengan validasi dan timestamp.', validation: [{ type: 'command_history', command: 'cat' }] },
      { id: 's2', instruction: 'Buat direktori test dan jalankan backup.sh', hint: 'mkdir -p /root/test-data && echo "data" > /root/test-data/file.txt && chmod +x /root/backup.sh && bash /root/backup.sh /root/test-data', why: 'Testing script dengan data dummy.', validation: [{ type: 'command_history', command: 'bash' }] },
      { id: 's3', instruction: 'Buat system-check.sh', hint: "cat > /root/system-check.sh << 'SCRIPT'\n#!/bin/bash\nREPORT=\"/root/system-report-$(date +%Y%m%d).txt\"\n{\necho \"=== DISK USAGE ===\"\ndf -h\necho \"\"\necho \"=== MEMORY USAGE ===\"\nfree -h\necho \"\"\necho \"=== TOP 5 CPU PROCESSES ===\"\nps aux --sort=-%cpu | head -6\n} > \"$REPORT\"\necho \"Report saved: $REPORT\"\nSCRIPT", why: 'Script monitoring sistem yang menghasilkan laporan.', validation: [{ type: 'command_history', command: 'cat' }] },
      { id: 's4', instruction: 'Jalankan system-check.sh dan lihat isi laporan', hint: 'chmod +x /root/system-check.sh && bash /root/system-check.sh && cat /root/system-report-*.txt', why: 'Verifikasi script berjalan dan menghasilkan output yang benar.', validation: [{ type: 'command_history', command: 'bash' }] },
    ], settings: { timeLimit: 20, maxAttempts: 3, passingScore: 70 } },
    order++, 'beginner', 200)

  // 16. Quiz: Shell Scripting
  await createScenario(m1.id,
    'Kuis: Shell Scripting',
    'Evaluasi pemahaman tentang shell scripting: variabel, kondisi, loop, fungsi.',
    '', 'multiple-choice',
    { questions: [
      { question: 'Apa fungsi shebang #!/bin/bash?', options: ['Menentukan interpreter script', 'Menandai file sebagai executable', 'Mengaktifkan debug mode', 'Membuat komentar'], correct: 0 },
      { question: 'Bagaimana cara mendefinisikan variabel di bash?', options: ['NAMA="Aldi"', 'NAMA = "Aldi"', 'var NAMA = "Aldi"', 'set NAMA="Aldi"'], correct: 0 },
      { question: 'Apa output dari: echo "Halo $USER"?', options: ['Halo diikuti username', 'Halo $USER', 'Halo USER', 'Error karena USER tidak didefinisikan'], correct: 0 },
      { question: 'Operator apa untuk memeriksa apakah string kosong?', options: ['[ -z "$str" ]', '[ "$str" = "" ]', '[ empty "$str" ]', '[ null "$str" ]'], correct: 0 },
      { question: 'Bagaimana cara membuat fungsi di bash?', options: ['myfunc() { ... }', 'function myfunc { ... }', 'func myfunc() { ... }', 'def myfunc():'], correct: 0 },
      { question: 'Apa yang dilakukan [ $? -eq 0 ]?', options: ['Memeriksa apakah perintah sebelumnya sukses', 'Memeriksa apakah ada argumen', 'Memeriksa apakah file kosong', 'Memeriksa apakah user adalah root'], correct: 0 },
      { question: 'Bagaimana cara mengulangi 5 kali di bash?', options: ['for i in {1..5}; do ... done', 'for (i=1; i<=5; i++) { ... }', 'repeat 5: ...', 'loop 5 times: ...'], correct: 0 },
      { question: 'Perintah untuk menandai file bash sebagai executable?', options: ['chmod +x script.sh', 'bash script.sh', 'execute script.sh', 'run script.sh'], correct: 0 },
    ]},
    order++, 'beginner', 100)

  // 17. Archiving & Compression
  await createScenario(m1.id,
    'Archiving & Compression',
    'Pelajari tar, gzip, zip, dan strategi kompresi untuk backup dan distribusi file.',
    `# Archiving & Compression di Linux\n\n## 1. tar — Tape Archive\n\nMenggabungkan banyak file menjadi satu file arsip.\n\n\`\`\`bash\ntar -cvf archive.tar folder/    # buat arsip (c=create, v=verbose, f=file)\ntar -xvf archive.tar             # ekstrak\ntar -tvf archive.tar             # lihat isi tanpa ekstrak\ntar -czvf archive.tar.gz folder/ # compress dengan gzip\ntar -xzvf archive.tar.gz         # ekstrak gzip\ntar -cjvf archive.tar.bz2 folder/# compress dengan bzip2\ntar -xzvf archive.tar.gz -C /target/dir  # ekstrak ke direktori tertentu\n\`\`\`\n\n## 2. Algoritma Kompresi\n\n| Alat | Ekstensi | Kecepatan | Rasio | Penggunaan |\n|------|----------|-----------|-------|------------|\n| gzip | .tar.gz | Cepat | Sedang | Default, kompatibilitas tinggi |\n| bzip2 | .tar.bz2 | Lambat | Tinggi | File besar, jarang diakses |\n| xz | .tar.xz | Sangat lambat | Sangat tinggi | Distribusi software |\n| zstd | .tar.zst | Sangat cepat | Baik | Modern, backup harian |\n\n## 3. zip — Universal\n\n\`\`\`bash\nzip -r archive.zip folder/\nunzip archive.zip -d target/\nunzip -l archive.zip  # lihat isi\n\`\`\`\n\nzip kompatibel dengan Windows — cocok untuk distribusi lintas-platform.\n\n## 4. Praktik Backup\n\`\`\`bash\n# Backup harian dengan nama timestamp\nBACKUP_FILE="/backups/app_$(date +%Y%m%d_%H%M%S).tar.gz"\ntar -czf "$BACKUP_FILE" /var/www/app\n\n# Hapus backup lebih dari 7 hari\nfind /backups -name "*.tar.gz" -mtime +7 -delete\n\`\`\`\n\n## 5. Melihat Ukuran File\n- ls -lh\n- du -sh folder/\n- du -h --max-depth=1 /var/`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Archiving?' },
      { type: 'text', content: 'Di dunia DevOps, kamu akan: mendistribusikan build artifact, mentransfer log ke storage, backup database, dan menyimpan konfigurasi. Semuanya menggunakan archiving + compression.' },
      { type: 'subtitle', content: 'Tips Memilih Algoritma' },
      { type: 'list', items: ['Gzip untuk backup harian (cepat, ukuran ok)', 'Bzip2 untuk arsip jangka panjang', 'Zstd untuk backup besar yang butuh kecepatan', 'Jangan kompres file yang sudah terkompres (video, mp3, jpg)'] },
    ]},
    order++, 'beginner', 60)

  // 18. Networking Commands
  await createScenario(m1.id,
    'Networking Commands Dasar',
    'Pelajari perintah networking Linux: ping, curl, wget, netstat, ss, dan troubleshooting koneksi.',
    `# Networking Commands Dasar\n\n## 1. ping — Uji Koneksi\n\`\`\`bash\nping google.com\nping -c 4 8.8.8.8        # kirim 4 paket\nping -i 2 google.com     # interval 2 detik\n\`\`\`\n\n## 2. curl — Transfer Data URL\n\`\`\`bash\ncurl https://api.example.com      # GET request\ncurl -X POST -d '{"key":"value"}' https://api.example.com  # POST\ncurl -I https://google.com         # header saja\ncurl -o file.html https://site.com # download\n\`\`\`\n\n## 3. wget — Download Tool\n\`\`\`bash\nwget https://example.com/file.zip\nwget -c https://example.com/bigfile.zip  # resume download\nwget -r https://example.com/             # recursive download\n\`\`\`\n\n## 4. netstat/ss — Network Statistics\n\`\`\`bash\nss -tuln    # semua port listening\nss -tup     # koneksi aktif dengan proses\nnetstat -an | grep ESTABLISHED\n\`\`\`\n\n## 5. nslookup/dig — DNS Query\n\`\`\`bash\nnslookup google.com\ndig google.com A\ndig -x 8.8.8.8  # reverse lookup\n\`\`\`\n\n## 6. nc (netcat) — Swiss Army Knife\ntest port:\n\`\`\`bash\nnc -zv google.com 80    # test port\necho "GET /" | nc google.com 80  # HTTP request manual\nnc -lvp 8080            # listen di port 8080\n\`\`\``,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Networking Commands?' },
      { type: 'text', content: 'Aplikasi web tidak akan bekerja tanpa jaringan. Ketika user bilang "websitenya lambat", perintah networking adalah alat pertama untuk diagnosis: cek koneksi (ping), cek DNS (dig), cek response (curl), cek port (ss).' },
      { type: 'subtitle', content: 'Skenario Troubleshooting' },
      { type: 'text', content: '1. curl -I https://app.com → cek HTTP status\n2. ping -c 4 app.com → cek koneksi dasar\n3. dig app.com → cek DNS resolve\n4. ss -tuln | grep 443 → cek apakah port terbuka\n5. traceroute app.com → lihat jalur jaringan' },
    ]},
    order++, 'beginner', 80)

  // 19. Lab: System Administration
  await createScenario(m1.id,
    'Praktek: System Administration',
    'Praktik langsung administrasi sistem: monitoring, log analysis, backup, dan troubleshooting.',
    `# Lab: System Administration\n\nGunakan semua skill yang sudah dipelajari untuk menyelesaikan tugas administrasi sistem.\n\n## Skenario:\n\nServer produksi mengalami masalah. Tugas kamu adalah:\n\n1. Cek apakah service nginx berjalan\n2. Cek disk usage — apakah ada partisi yang penuh?\n3. Cek 5 proses dengan penggunaan memory tertinggi\n4. Cari file log yang lebih besar dari 10MB\n5. Compress file log yang besar\n6. Cek koneksi ke google.com\n7. Buat laporan sistem ke file system-report.txt\n8. Tampilkan 10 baris terakhir dari log sistem`,
    'terminal-lab',
    { initialCwd: '/root', steps: [
      { id: 's1', instruction: 'Cek disk usage dengan df -h', hint: 'df -h', why: 'Mengetahui kapasitas disk adalah langkah pertama troubleshooting.', validation: [{ type: 'command_history', command: 'df' }] },
      { id: 's2', instruction: 'Cari file log yang lebih besar dari 10MB', hint: 'find /var/log -type f -size +10M', why: 'File log yang membengkak bisa memenuhi disk.', validation: [{ type: 'command_history', command: 'find' }] },
      { id: 's3', instruction: 'Cek 5 proses dengan memory tertinggi', hint: 'ps aux --sort=-%mem | head -6', why: 'Proses boros memory bisa menyebabkan OOM kill.', validation: [{ type: 'command_history', command: 'ps' }] },
      { id: 's4', instruction: 'Cek koneksi ke google.com dengan ping 3 paket', hint: 'ping -c 3 google.com', why: 'Uji konektivitas jaringan dasar.', validation: [{ type: 'command_history', command: 'ping' }] },
      { id: 's5', instruction: 'Buat file laporan sistem yang berisi output df -h, free -h, dan ps aux --sort=-%mem | head -10', hint: "{ df -h; echo '---'; free -h; echo '---'; ps aux --sort=-%mem | head -10; } > /root/system-report.txt", why: 'Laporan komprehensif untuk dokumentasi dan analisis.', validation: [{ type: 'command_history', command: '>' }] },
      { id: 's6', instruction: 'Tampilkan 10 baris terakhir dari /var/log/syslog (atau messages)', hint: 'tail -10 /var/log/syslog 2>/dev/null || tail -10 /var/log/messages 2>/dev/null || echo "Log file not available"', why: 'Log adalah sumber informasi utama untuk debugging.', validation: [{ type: 'command_history', command: 'tail' }] },
    ], settings: { timeLimit: 20, maxAttempts: 3, passingScore: 70 } },
    order++, 'beginner', 200)

  // 20. Final Exam
  await createScenario(m1.id,
    'Ujian Akhir: Terminal & CLI',
    'Ujian komprehensif mencakup semua materi Terminal & CLI: perintah dasar, file management, text processing, process management, scripting, networking, dan administrasi sistem.',
    '', 'multiple-choice',
    { questions: [
      { question: 'Perintah apa yang menampilkan direktori kerja saat ini?', options: ['pwd', 'cd', 'ls', 'cwd'], correct: 0 },
      { question: 'Apa fungsi flag -l pada perintah ls?', options: ['Tampilkan detail (permission, size, date)', 'Long format (urutan terbalik)', 'List semua file termasuk hidden', 'Link file'], correct: 0 },
      { question: 'Apa yang dilakukan pipe (|) di terminal?', options: ['Mengirim output perintah kiri ke input perintah kanan', 'Menjalankan dua perintah paralel', 'Menggabungkan dua file', 'Menyimpan output ke file'], correct: 0 },
      { question: 'Bagaimana cara mencari file dengan nama "config" di seluruh sistem?', options: ['find / -name "config" 2>/dev/null', 'search / config', 'grep -r config /', 'locate --all config'], correct: 0 },
      { question: 'Apa output dari: echo "Hello" | wc -c?', options: ['6', '5', '1', 'Hello'], correct: 0 },
      { question: 'Perintah untuk mengubah permission file menjadi 755?', options: ['chmod 755 file', 'chown 755 file', 'chmod +rwx file', 'perm 755 file'], correct: 0 },
      { question: 'Apa fungsi perintah "grep -r"?' , options: ['Mencari rekursif di dalam direktori', 'Mencari dengan regex', 'Menampilkan nomor baris', 'Reverse matching'], correct: 0 },
      { question: 'Di direktori mana file konfigurasi sistem biasanya berada?', options: ['/etc', '/config', '/cfg', '/sys'], correct: 0 },
      { question: 'Apa yang dilakukan perintah: tar -czvf backup.tar.gz folder/?', options: ['Mengompres folder dengan gzip', 'Mengekstrak arsip', 'Melihat isi arsip', 'Menghapus folder'], correct: 0 },
      { question: 'Perintah untuk melihat isi file tanpa membuka editor?', options: ['cat file', 'open file', 'read file', 'view file'], correct: 0 },
      { question: 'Bagaimana cara menjalankan proses di background?', options: ['command &', 'background command', 'run command bg', 'command --bg'], correct: 0 },
      { question: 'Apa perbedaan antara SIGTERM dan SIGKILL?', options: ['SIGTERM graceful shutdown, SIGKILL force kill', 'SIGTERM untuk proses user, SIGKILL untuk root', 'SIGKILL graceful, SIGTERM force', 'Tidak ada perbedaan'], correct: 0 },
      { question: 'Apa singkatan dari SSH?', options: ['Secure Shell', 'Super Shell', 'Simple Shell', 'System Shell'], correct: 0 },
      { question: 'Port default untuk HTTP adalah?', options: ['80', '443', '8080', '22'], correct: 0 },
      { question: 'Apa fungsi dari perintah crontab?', options: ['Menjadwalkan tugas berulang', 'Mengelola proses', 'Backup database', 'Monitoring sistem'], correct: 0 },
      { question: 'Bagaimana cara melihat environment variable PATH?', options: ['echo $PATH', 'printenv PATH', 'echo %PATH%', 'cat /etc/path'], correct: 0 },
      { question: 'Apa yang dimaksud dengan exit code 0 di Unix/Linux?', options: ['Sukses (tidak ada error)', 'Error umum', 'File tidak ditemukan', 'Permission denied'], correct: 0 },
      { question: 'Tool apa yang digunakan untuk mendownload file dari internet di terminal?', options: ['wget', 'download', 'getfile', 'netget'], correct: 0 },
      { question: 'Perintah untuk melihat port yang sedang listening?', options: ['ss -tuln', 'ls -l /ports', 'cat /proc/net', 'portlist'], correct: 0 },
      { question: 'Apa itu shebang (#!) di awal script?', options: ['Menentukan interpreter untuk mengeksekusi script', 'Menandai komentar', 'Mengaktifkan debug mode', 'Mengatur permission script'], correct: 0 },
    ]},
    order++, 'beginner', 300)

  console.log(`\n✅ Module "${m1.title}" sekarang memiliki ${order - 1} skenario (dari ${existingM1} sebelumnya)`)

  // ─── MODULE 2: Git & Version Control ───
  const m2 = await getOrCreateModule(track.id, 'Git & Version Control',
    'Pelajari Git dari dasar hingga kolaborasi tim: branching, merging, pull request, dan workflow profesional.',
    1, 150)

  const existingM2 = await prisma.scenario.count({ where: { moduleId: m2.id } })
  let o2 = existingM2 + 1

  await createScenario(m2.id,
    'Apa itu Version Control?',
    'Pengantar version control: konsep, manfaat, dan perbedaan Git dengan VCS lain.',
    `# Version Control System (VCS)\n\nVersion control adalah sistem yang mencatat perubahan file dari waktu ke waktu sehingga kamu bisa kembali ke versi tertentu nanti.\n\n## Kenapa Version Control?\n\n1. **Kembali ke versi sebelumnya** — Kode error? Git checkout ke commit sebelumnya.\n2. **Kolaborasi** — 10 orang bisa kerja di project yang sama tanpa timpa-timpaan.\n3. **Branching** — Fitur baru dikembangkan di branch terpisah, digabung setelah selesai.\n4. **Backup** — Repositori di cloud aman walau laptop rusak.\n5. **Akuntabilitas** — Tiap perubahan tercatat siapa, kapan, dan kenapa.\n\n## Jenis VCS\n\n| VCS | Contoh | Karakteristik |\n|-----|--------|---------------|\n| Local | RCS | Simpan di lokal, tidak kolaborasi |\n| Centralized | SVN, CVS | Server pusat, semua ambil dari sana |\n| Distributed | Git, Mercurial | Setiap orang punya full copy repositori |\n\n## Git vs SVN\n\nGit: distribusi, offline-first, branching murah, pull request, staging area.\nSVN: centralized, butuh server, branching mahal.\n\n> Git adalah standar industri. Hampir 90% perusahaan menggunakan Git.`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Konsep Dasar Git' },
      { type: 'text', content: 'Git menyimpan data sebagai snapshot (bukan daftar perubahan). Setiap commit adalah snapshot seluruh project. Jika file tidak berubah, Git menyimpan link ke file sebelumnya — efisien.' },
      { type: 'subtitle', content: 'Tiga Area Git' },
      { type: 'list', items: ['Working Directory — tempat kamu edit file', 'Staging Area (Index) — daftar perubahan yang siap di-commit', 'Repository — database Git yang menyimpan semua snapshot'] },
    ]},
    o2++, 'beginner', 60)

  await createScenario(m2.id,
    'Git Dasar: init, add, commit',
    'Praktik membuat repositori Git, staging perubahan, dan membuat commit pertama.',
    `# Git Dasar\n\n## 1. Konfigurasi Awal\n\n\`\`\`bash\ngit config --global user.name "Nama Kamu"\ngit config --global user.email "email@example.com"\ngit config --global init.defaultBranch main\n\`\`\`\n\n## 2. Membuat Repositori\n\n\`\`\`bash\nmkdir project && cd project\ngit init  # buat folder .git\n\`\`\`\n\nSekarang project kamu siap di-version control.\n\n## 3. Cek Status\n\n\`\`\`bash\ngit status  # lihat file yang berubah\n\`\`\`\n\nFile berwarna merah = belum di-track. Hijau = sudah di staging.\n\n## 4. Staging & Commit\n\n\`\`\`bash\ngit add index.html        # staging file\ngit add .                 # staging semua file\ngit rm --cached file.txt  # unstage\ngit commit -m "Pesan commit yang jelas"\n\`\`\`\n\n## 5. Melihat Riwayat\n\n\`\`\`bash\ngit log              # daftar commit\ngit log --oneline    # ringkas\ngit log --graph      # visual branch\ngit show HASH        # detail commit\ngit diff             # perubahan yang belum di-stage\ngit diff --staged    # perubahan yang sudah di-stage\n\`\`\`\n\n## Aturan Pesan Commit\n- Judul: ≤50 karakter, imperative (contoh: "Add login feature")\n- Body: jelaskan apa dan kenapa, bukan bagaimana`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Siklus Hidup File di Git' },
      { type: 'text', content: 'Untracked → (git add) → Staged → (git commit) → Committed → (edit) → Modified → Staged → ...' },
      { type: 'subtitle', content: 'Tips' },
      { type: 'list', items: ['Jalankan git status sesering mungkin', 'Commit kecil dan sering, jangan menumpuk', 'Pesan commit yang baik = dokumentasi otomatis', 'Gunakan .gitignore untuk file yang tidak perlu di-track (node_modules, .env, *.log)'] },
    ]},
    o2++, 'beginner', 80)

  await createScenario(m2.id,
    'Branching & Merging',
    'Pelajari konsep branching Git: membuat branch, switch, merge, dan resolusi konflik.',
    `# Branching & Merging\n\nBranch adalah "cabang" pengembangan yang terisolasi. Fitur baru dibuat di branch terpisah, tidak mengganggu branch utama (main).\n\n## 1. Branch Dasar\n\n\`\`\`bash\ngit branch feature-login    # buat branch\ngit checkout feature-login  # pindah ke branch\ngit checkout -b feature-login  # buat + pindah (gabungan)\ngit branch                  # lihat semua branch (* = aktif)\ngit branch -d feature-login # hapus branch\n\`\`\`\n\n## 2. Merge\n\nSetelah fitur selesai di branch, gabungkan ke main:\n\n\`\`\`bash\ngit checkout main\ngit merge feature-login\n\`\`\`\n\n## 3. Jenis Merge\n\n- **Fast-forward**: Tidak ada commit baru di main → pointer maju\n- **3-way merge**: Main sudah maju → dibuat merge commit\n\n## 4. Konflik Merge\n\nTerjadi ketika dua branch mengubah baris yang sama.\n\n\`\`\`\n<<<<<<< HEAD\nini di main\n=======\nini di feature\n>>>>>>> feature\n\`\`\`\n\nEdit file, hapus marker, lalu:\n\n\`\`\`bash\ngit add file\ngit commit\n\`\`\`\n\n## 5. Branch Strategy\n\n- main — produksi, harus stabil\n- develop — integrasi fitur\n- feature/* — fitur spesifik\n- hotfix/* — perbaikan darurat\n- release/* — persiapan rilis`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Branching?' },
      { type: 'text', content: 'Tanpa branching: setiap perubahan langsung di main. Satu error bisa merusak produksi. Dengan branching: fitur baru dikerjakan terisolasi, direview dulu, baru digabung.' },
      { type: 'subtitle', content: 'Tips Menghindari Konflik' },
      { type: 'list', items: ['Sering merge dari main ke feature branch', 'Komunikasi tim tentang file yang sedang dikerjakan', 'Fitur kecil → branch pendek umurnya → lebih sedikit konflik'] },
    ]},
    o2++, 'beginner', 100)

  await createScenario(m2.id,
    'Remote Repository & Collaboration',
    'Belajar menggunakan GitHub/GitLab: clone, push, pull, fetch, dan pull request.',
    `# Remote Repository\n\nRemote adalah repositori yang dihosting di server (GitHub, GitLab, Bitbucket). Ini adalah pusat kolaborasi tim.\n\n## 1. Clone\n\n\`\`\`bash\ngit clone https://github.com/user/repo.git\ncd repo\ngit remote -v  # lihat remote\n\`\`\`\n\n## 2. Push & Pull\n\n\`\`\`bash\ngit push origin main         # upload commit ke remote\ngit pull origin main         # download + merge perubahan\ngit fetch origin             # download tanpa merge\ngit fetch --prune            # hapus referensi branch yang sudah dihapus di remote\n\`\`\`\n\n## 3. Pull Request (PR)\n\nPR adalah mekanisme meminta tim untuk mereview kode sebelum digabung.\n\nFlow:\n1. Buat branch feature\n2. Commit perubahan\n3. Push ke GitHub: git push origin feature\n4. Buka GitHub → Create Pull Request\n5. Minta review\n6. Setelah disetujui → Merge\n\n## 4. Aturan Kolaborasi\n\n- Jangan push langsung ke main\n- Setiap fitur → branch sendiri\n- PR minimal direview 1 orang\n- Tulis deskripsi PR yang jelas\n- Squash commit sebelum merge untuk riwayat bersih`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Pull Request vs Direct Push' },
      { type: 'text', content: 'Direct push: cepat tapi berbahaya. PR: butuh waktu lebih lama tapi kualitas terjamin. Di perusahaan, main branch biasanya di-protect — tidak bisa di-push langsung.' },
      { type: 'subtitle', content: 'Code Review Checklist' },
      { type: 'text', content: 'Apakah kode berfungsi? Apakah ada bugs? Apakah ada security issue? Apakah testing sudah cukup? Apakah naming jelas? Apakah dokumentasi diperbarui?' },
    ]},
    o2++, 'beginner', 80)

  await createScenario(m2.id,
    'Praktek: Git Workflow',
    'Praktik langsung Git workflow: init, commit, branch, merge, dan simulasi konflik.',
    `# Lab: Git Workflow\n\nPraktikkan Git workflow dari awal hingga kolaborasi.\n\n## Tugas:\n\n1. Init repositori Git\n2. Buat file index.html dengan konten "<h1>Hello</h1>" → commit\n3. Buat branch "feature-navbar" dan pindah ke sana\n4. Edit index.html (tambah navbar) → commit\n5. Kembali ke main, buat file style.css → commit\n6. Merge branch feature-navbar ke main\n7. Lihat log dengan --graph\n8. Hapus branch feature-navbar`,
    'terminal-lab',
    { initialCwd: '/root', steps: [
      { id: 's1', instruction: 'Buat direktori dan init Git', hint: 'mkdir -p ~/git-lab && cd ~/git-lab && git init && git config user.name "Student" && git config user.email "student@devlab.com"', why: 'Persiapan repositori Git lokal.', validation: [{ type: 'command_history', command: 'git init' }] },
      { id: 's2', instruction: 'Buat file dan commit pertama', hint: "echo '<h1>Hello</h1>' > index.html && git add . && git commit -m 'Add index.html'", why: 'Commit pertama menandai awal project.', validation: [{ type: 'command_history', command: 'git commit' }] },
      { id: 's3', instruction: 'Buat dan pindah ke branch feature-navbar', hint: 'git checkout -b feature-navbar', why: 'Branch fitur mengisolasi pengembangan navbar.', validation: [{ type: 'command_history', command: 'git checkout' }] },
      { id: 's4', instruction: 'Kembali ke main, merge branch feature-navbar', hint: "git checkout main && git merge feature-navbar", why: 'Menggabungkan fitur yang sudah selesai.', validation: [{ type: 'command_history', command: 'git merge' }] },
      { id: 's5', instruction: 'Lihat riwayat commit dengan graph', hint: 'git log --oneline --graph --all', why: 'Visualisasi branch membantu memahami alur Git.', validation: [{ type: 'command_history', command: 'git log' }] },
    ], settings: { timeLimit: 15, maxAttempts: 3, passingScore: 70 } },
    o2++, 'beginner', 150)

  await createScenario(m2.id,
    'Kuis: Git & Version Control',
    'Evaluasi pemahaman Git: init, add, commit, branch, merge, remote.',
    '', 'multiple-choice',
    { questions: [
      { question: 'Perintah untuk memulai repositori Git di folder baru?', options: ['git init', 'git start', 'git new', 'git create'], correct: 0 },
      { question: 'Apa fungsi git add?', options: ['Menambahkan file ke staging area', 'Menambahkan file ke repository', 'Menambahkan remote', 'Menambahkan branch'], correct: 0 },
      { question: 'Perintah untuk melihat riwayat commit?', options: ['git log', 'git history', 'git status', 'git show'], correct: 0 },
      { question: 'Apa yang dimaksud dengan branch di Git?', options: ['Cabang pengembangan yang terisolasi', 'Copy dari repositori', 'Tag untuk rilis', 'Remote repository'], correct: 0 },
      { question: 'Bagaimana cara membuat branch baru dan langsung pindah ke sana?', options: ['git checkout -b nama-branch', 'git branch -m nama-branch', 'git switch nama-branch', 'git new-branch nama-branch'], correct: 0 },
      { question: 'Apa fungsi git merge?', options: ['Menggabungkan branch', 'Menggabungkan commit', 'Menggabungkan file', 'Menggabungkan repositori'], correct: 0 },
      { question: 'Apa yang menyebabkan konflik merge?', options: ['Dua branch mengubah baris yang sama', 'File terlalu besar', 'Branch tidak ditemukan', 'Remote tidak terhubung'], correct: 0 },
      { question: 'Perintah untuk mengirim commit ke remote?', options: ['git push', 'git send', 'git upload', 'git remote push'], correct: 0 },
      { question: 'Apa fungsi .gitignore?', options: ['Mengabaikan file tertentu agar tidak di-track Git', 'Mengabaikan error di Git', 'Menyembunyikan file', 'Menghapus file'], correct: 0 },
      { question: 'Apa itu Pull Request?', options: ['Permintaan untuk mereview dan menggabungkan kode', 'Permintaan untuk download', 'Permintaan untuk hapus branch', 'Permintaan untuk rollback'], correct: 0 },
    ]},
    o2++, 'beginner', 100)

  console.log(`\n✅ Module "${m2.title}" sekarang memiliki ${o2 - 1} skenario`)

  // ─── MODULE 3: Computer & Internet Literacy ───
  const m3 = await getOrCreateModule(track.id, 'Computer & Internet Literacy',
    'Pahami fondasi komputer, sistem operasi, internet, dan arsitektur web — sebelum mendalami DevOps.',
    2, 100)

  const existingM3 = await prisma.scenario.count({ where: { moduleId: m3.id } })
  let o3 = existingM3 + 1

  await createScenario(m3.id,
    'Bagaimana Komputer Bekerja',
    'Pengantar arsitektur komputer: CPU, RAM, storage, dan cara komponen berinteraksi.',
    `# Bagaimana Komputer Bekerja\n\n## 1. Komponen Utama\n\n- **CPU (Processor)**: Otak komputer. Mengeksekusi instruksi. Kecepatan diukur dalam GHz.\n- **RAM (Memory)**: Penyimpanan sementara, cepat, isinya hilang saat mati.\n- **Storage (Disk)**: Penyimpanan permanen — HDD (mekanik, lambat, murah) atau SSD (elektronik, cepat, mahal).\n- **Motherboard**: Menghubungkan semua komponen.\n- **GPU**: Graphics card — khusus rendering visual.\n- **Network Interface**: Koneksi ke jaringan (Ethernet, WiFi).\n\n## 2. Cara CPU Bekerja\n\nCPU menjalankan siklus: **Fetch → Decode → Execute**\n\n1. Fetch: Ambil instruksi dari RAM\n2. Decode: Pahami instruksi (ADD, SUB, LOAD, STORE)\n3. Execute: Jalankan di ALU (Arithmetic Logic Unit)\n\n## 3. Boot Process\n\n1. Power ON → BIOS/UEFI (firmware di motherboard)\n2. BIOS cari boot device (disk, USB, network)\n3. Load bootloader (GRUB, systemd-boot)\n4. Bootloader load kernel OS\n5. Kernel init process (PID 1) → system services\n6. Login screen muncul\n\n## 4. Memory Hierarchy\n\nRegister (CPU) → Cache L1/L2/L3 → RAM → SSD → HDD → Network Storage\n\nSemakin ke kanan: semakin besar kapasitas, semakin lambat akses.`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Kenapa Paham Hardware?' },
      { type: 'text', content: 'Seorang DevOps engineer harus tahu kapasitas server: berapa CPU? berapa RAM? SSD atau HDD? Tanpa ini, kamu tidak bisa merencanakan resource, debugging performa, atau memilih instance cloud.' },
    ]},
    o3++, 'beginner', 60)

  await createScenario(m3.id,
    'Sistem Operasi dan Kernel',
    'Pelajari peran sistem operasi, kernel, system calls, dan perbedaan OS utama.',
    `# Sistem Operasi & Kernel\n\n## 1. Apa itu Sistem Operasi?\n\nOS adalah software yang mengelola hardware dan menyediakan layanan untuk aplikasi.\n\n**Fungsi OS:**\n- Manajemen proses (scheduler)\n- Manajemen memori (virtual memory, paging)\n- Manajemen file (filesystem)\n- Manajemen device (driver)\n- Keamanan (user, permission)\n- Networking (TCP/IP stack)\n\n## 2. Kernel\n\nKernel adalah inti dari OS — jembatan antara software dan hardware.\n\nLinux kernel adalah monolithic kernel (semua driver di kernel).\n\`\`\`bash\nuname -r  # lihat versi kernel\ncat /proc/cpuinfo\ncat /proc/meminfo\n\`\`\`\n\n## 3. System Calls\n\nKetika aplikasi butuh akses hardware (baca file, kirim network), aplikasi melakukan system call.\n\nContoh: fopen() → system call open() → driver disk → baca dari SSD.\n\n\`\`\`bash\nstrace ls  # lihat semua system call dari perintah ls\n\`\`\`\n\n## 4. Perbandingan OS\n\n| OS | Kernel | Package Manager | Use Case |\n|----|--------|-----------------|----------|\n| Linux (Ubuntu) | Linux | apt | Server, cloud, DevOps |\n| Linux (CentOS/RHEL) | Linux | yum/dnf | Enterprise server |\n| macOS | XNU (hybrid) | brew | Development, design |\n| Windows | NT kernel | winget/choco | Gaming, enterprise, .NET |\n\n> Lebih dari 96% server di dunia menggunakan Linux.`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa DevOps Wajib Kuasai Linux?' },
      { type: 'text', content: 'Server produksi, container, cloud instances — hampir semuanya Linux. Docker? Jalan di Linux. Kubernetes? Linux. AWS EC2? Ubuntu/CentOS. CI/CD pipeline? Linux agent.' },
    ]},
    o3++, 'beginner', 60)

  await createScenario(m3.id,
    'Bagaimana Internet Bekerja',
    'Pengantar infrastruktur internet: paket, routing, DNS, CDN, dan protokol.',
    `# Bagaimana Internet Bekerja\n\n## 1. Model OSI & TCP/IP\n\n| Layer | OSI | TCP/IP | Contoh |\n|-------|-----|--------|--------|\n| 7 | Application | Application | HTTP, FTP, DNS |\n| 6 | Presentation | — | SSL/TLS |\n| 5 | Session | — | Sessions |\n| 4 | Transport | Transport | TCP, UDP |\n| 3 | Network | Internet | IP, ICMP |\n| 2 | Data Link | Network Access | Ethernet, WiFi |\n| 1 | Physical | — | Kabel, radio |\n\n## 2. Packet Switching\n\nData dipecah menjadi paket-paket kecil. Setiap paket berisi:\n- Source IP\n- Destination IP\n- Sequence number\n- Payload (data)\n- Checksum\n\nPaket bisa lewat jalur berbeda dan dirakit ulang di tujuan.\n\n## 3. DNS — Domain Name System\n\nMenerjemahkan nama domain (google.com) ke IP (142.250.64.78).\n\n\`\`\`bash\ndig google.com A\nnslookup google.com\n\`\`\`\n\n## 4. CDN — Content Delivery Network\n\nServer di banyak lokasi yang menyimpan cache konten statis (gambar, CSS, video).\n\n- User di Jepang akses website → request ke server CDN terdekat (Tokyo)\n- Tidak perlu request ke server asal di AS\n- Latensi turun drastis\n\n## 5. HTTP/HTTPS\n\nProtokol aplikasi web:\n- HTTP: port 80, plain text\n- HTTPS: port 443, encrypted (TLS/SSL)\n- HTTP/1.1: koneksi per request\n- HTTP/2: multiplexing (beberapa request paralel)\n- HTTP/3: over QUIC (UDP-based)`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Paham Internet?' },
      { type: 'text', content: 'Semua aplikasi web berjalan di atas jaringan. Ketika user complaint "loading lama", kamu perlu tahu: masalah di DNS? CDN? Koneksi? Atau server sendiri?' },
    ]},
    o3++, 'beginner', 60)

  await createScenario(m3.id,
    'Web Server, API & Database',
    'Pelajari arsitektur aplikasi web: web server, API, database, dan cara mereka berinteraksi.',
    `# Web Server, API & Database\n\n## 1. Arsitektur 3-Tier\n\n\`\`\`\n[Browser] ↔ [Web Server] ↔ [App Server] ↔ [Database]\n\`\`\`\n\n1. **Presentation Tier**: Browser/Client — HTML, CSS, JavaScript\n2. **Application Tier**: Backend — logic, API, auth\n3. **Data Tier**: Database — menyimpan data\n\n## 2. Web Server\n\nMenerima HTTP request dan mengirim response.\n\n- **Nginx**: High performance, reverse proxy, load balancer\n- **Apache**: Konfigurasi fleksibel, .htaccess\n- **Caddy**: HTTPS otomatis, konfigurasi sederhana\n\n## 3. API — Application Programming Interface\n\nJembatan antara client dan server.\n\n**REST API:**\n- GET /users → ambil data\n- POST /users → buat data\n- PUT /users/1 → update data\n- DELETE /users/1 → hapus data\n\n**Response format:** JSON\n\`\`\`json\n{\n  "id": 1,\n  "name": "Aldi",\n  "email": "aldi@devlab.com"\n}\n\`\`\`\n\n## 4. Database\n\n- **Relational (SQL)**: PostgreSQL, MySQL — tabel, join, ACID\n- **NoSQL**: MongoDB (document), Redis (cache), Elasticsearch (search)\n- **Queue**: RabbitMQ, Redis Streams — antrian tugas\n\n## 5. Full Flow\n\n1. User buka browser → ketik https://app.com\n2. DNS resolve → IP server\n3. Browser kirim HTTPS request ke Nginx (port 443)\n4. Nginx → reverse proxy ke aplikasi (port 3000)\n5. Aplikasi query database → return JSON\n6. Nginx return response → browser render`,
    'lesson',
    { sections: [
      { type: 'subtitle', content: 'Mengapa Ini Penting?' },
      { type: 'text', content: 'Sebagai DevOps, kamu akan mengelola semua layer ini: install web server, configure reverse proxy, setup database replication, monitoring API response time, scaling application tier.' },
    ]},
    o3++, 'beginner', 80)

  await createScenario(m3.id,
    'Praktek: Memahami Arsitektur Web',
    'Praktik menjalankan web server, melakukan HTTP request, dan memahami arsitektur client-server.',
    `# Lab: Arsitektur Web\n\nPraktikkan pemahaman tentang web server, API, dan HTTP.\n\n## Tugas:\n\n1. Jalankan web server Python sederhana\n2. Buat HTTP request menggunakan curl\n3. Amati HTTP response headers\n4. Uji coba HTTP methods (GET, POST)\n5. Uji response time website`,
    'terminal-lab',
    { initialCwd: '/root', steps: [
      { id: 's1', instruction: 'Buat file HTML sederhana', hint: "echo '<h1>DevLab Academy</h1><p>Belajar DevOps</p>' > /root/index.html", why: 'File HTML akan disajikan oleh web server.', validation: [{ type: 'command_history', command: 'echo' }] },
      { id: 's2', instruction: 'Gunakan curl untuk mendapatkan header dari google.com', hint: 'curl -I https://google.com 2>/dev/null | head -10', why: 'Header HTTP menunjukkan informasi server, caching, content-type.', validation: [{ type: 'command_history', command: 'curl' }] },
      { id: 's3', instruction: 'Uji response time dengan curl -w', hint: "curl -o /dev/null -s -w 'Time: %{time_total}s\n' https://google.com", why: 'Mengukur waktu response website.', validation: [{ type: 'command_history', command: 'curl' }] },
    ], settings: { timeLimit: 10, maxAttempts: 3, passingScore: 70 } },
    o3++, 'beginner', 100)

  await createScenario(m3.id,
    'Kuis: Computer & Internet',
    'Evaluasi pemahaman dasar komputer, OS, internet, dan arsitektur web.',
    '', 'multiple-choice',
    { questions: [
      { question: 'Apa fungsi CPU di komputer?', options: ['Mengeksekusi instruksi program', 'Menyimpan data permanen', 'Menampilkan grafis', 'Menghubungkan ke internet'], correct: 0 },
      { question: 'Apa kepanjangan dari RAM?', options: ['Random Access Memory', 'Read Access Memory', 'Rapid Application Memory', 'Real-time Access Module'], correct: 0 },
      { question: 'Sistem operasi apa yang paling dominan di server cloud?', options: ['Linux', 'Windows', 'macOS', 'Android'], correct: 0 },
      { question: 'Apa fungsi DNS?', options: ['Menerjemahkan domain ke IP', 'Menyimpan file website', 'Mengenkripsi koneksi', 'Mengatur routing paket'], correct: 0 },
      { question: 'Port default untuk HTTPS adalah?', options: ['443', '80', '22', '8080'], correct: 0 },
      { question: 'Protokol apa yang digunakan untuk mengirim email?', options: ['SMTP', 'HTTP', 'FTP', 'DNS'], correct: 0 },
      { question: 'Apa itu CDN?', options: ['Jaringan server global untuk konten statis', 'Database terdistribusi', 'Protokol keamanan', 'Tool monitoring'], correct: 0 },
      { question: 'Apa model arsitektur aplikasi web modern?', options: ['Client-Server', 'Peer-to-Peer', 'Mainframe', 'Standalone'], correct: 0 },
      { question: 'Apa singkatan dari API?', options: ['Application Programming Interface', 'Application Process Integration', 'Automated Program Interface', 'Advanced Protocol Integration'], correct: 0 },
      { question: 'Database manakah yang termasuk relational database?', options: ['PostgreSQL', 'MongoDB', 'Redis', 'Elasticsearch'], correct: 0 },
    ]},
    o3++, 'beginner', 100)

  console.log(`\n✅ Module "${m3.title}" sekarang memiliki ${o3 - 1} skenario`)

  // ─── Summary ───
  const total = await prisma.scenario.count({ where: { module: { trackId: track.id } } })
  console.log(`\n=== TOTAL: Fundamentals track sekarang memiliki ${total} skenario ===\n`)
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
