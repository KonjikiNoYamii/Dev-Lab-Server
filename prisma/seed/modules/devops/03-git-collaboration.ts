import { S, lesson, lab, quiz, lessonLab, exam } from "../../helpers"

const scenarios: S[] = [
  lesson("Git Object Model", "Cara Git menyimpan data — content-addressable filesystem", [
        { type: "subtitle", content: "Apa yang Membuat Git Spesial?" },
        { type: "text", content: "VCS lain (SVN) menyimpan perubahan sebagai delta. Git menyimpan snapshot lengkap setiap commit. Ini membuat branch dan merge sangat cepat — hanya memindahkan pointer." },
        { type: "table", content: { headers: ["Objek", "Isi", "Perintah"], rows: [
          ["Blob", "Isi file (binary)", "git hash-object"],
          ["Tree", "Daftar file & direktori", "git cat-file -p"],
          ["Commit", "Snapshot + metadata (author, message, parent)", "git log, show"],
          ["Tag", "Label ke commit spesifik", "git tag"],
        ]}},
        { type: "flow", content: ["Working Directory", "git add", "Index (Staging)", "git commit", "HEAD (commit)"] },
        { type: "code", content: "# Eksplorasi objek Git\ngit hash-object README.md         # Lihat hash blob\ngit cat-file -p HASH              # Lihat isi object\ngit ls-files --stage              # Lihat staging area\nfind .git/objects -type f         # Semua object\ngit cat-file -t HASH              # Cek tipe object" },
      ], 1, 100),
      lab("Praktek: Git Objects", "Eksplorasi internal Git (real Git)", [
        { id: "s1", instruction: "Init repo baru dan buat file", hint: "git init && echo 'DevLab Git' > hello.txt", validation: [{ type: "file_exists", path: ".git" }] },
        { id: "s2", instruction: "Hash object file", hint: "git hash-object hello.txt", validation: [{ type: "command_history", command: "git hash-object" }] },
        { id: "s3", instruction: "Stage dan lihat index", hint: "git add hello.txt && git ls-files --stage", validation: [{ type: "command_history", command: "git ls-files" }] },
        { id: "s4", instruction: "Commit dan lihat object commit", hint: "git commit -m \"first\" && git cat-file -p HEAD", validation: [{ type: "command_history", command: "git cat-file" }] },
        { id: "s5", instruction: "Lihat semua object di .git/objects", hint: "find .git/objects -type f", validation: [{ type: "command_history", command: "find .git" }] },
      ], 2, 200, "/root", true),
      lesson("Branching & Merge", "Strategi branch dan resolusi konflik", [
        { type: "grid", content: [
          { title: "Git Flow", desc: "main, develop, feature, release, hotfix. Cocok rilis terjadwal.", icon: "🌳" },
          { title: "Trunk-Based", desc: "Branch pendek, merge ke main tiap hari. Cocok CI/CD.", icon: "🌲" },
          { title: "GitHub Flow", desc: "feature branch → PR → main. Sederhana dan populer.", icon: "🔀" },
        ]},
        { type: "code", content: "# Merge vs Rebase\n# MERGE — buat merge commit\ngit checkout main\ngit merge feature/login\n# History: ...--M--...\n\n# REBASE — pindahkan commit ke ujung\ngit checkout feature/login\ngit rebase main\n# History: ...--*--*--* (linear)\ngit checkout main\ngit merge feature/login  # fast-forward" },
        { type: "warning", content: "Jangan rebase branch publik yang sudah di-share! Rebase menulis ulang history. Rebase hanya aman untuk branch pribadi." },
      ], 3, 100),
      lab("Praktek: Merge Conflict", "Simulasi conflict dan resolusi (real Git)", [
        { id: "s1", instruction: "Init repo dan buat file", hint: "git init && touch app.js && git add . && git commit -m \"init\"", validation: [{ type: "file_exists", path: ".git" }] },
        { id: "s2", instruction: "Buat branch fitur-a dan edit file", hint: "git checkout -b fitur-a && echo 'Fitur A' > app.js && git add . && git commit -m \"A\"", validation: [{ type: "file_contains", path: "app.js", contains: "Fitur A" }] },
        { id: "s3", instruction: "Kembali ke main dan edit berbeda", hint: "git checkout main && echo 'Fitur B' > app.js && git add . && git commit -m \"B\"", validation: [{ type: "file_contains", path: "app.js", contains: "Fitur B" }] },
        { id: "s4", instruction: "Merge — akan terjadi conflict", hint: "git merge fitur-a", validation: [{ type: "command_history", command: "git merge" }] },
        { id: "s5", instruction: "Selesaikan conflict dan commit", hint: "echo 'Gabungan' > app.js && git add . && git commit --no-edit", validation: [{ type: "file_contains", path: "app.js", contains: "Gabungan" }] },
        { id: "s6", instruction: "Cek history dengan grafik", hint: "git log --oneline --graph --all", validation: [{ type: "command_history", command: "git log" }] },
      ], 4, 200, "/root", true, {
        "etc/passwd": "root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nbin:x:2:2:bin:/bin:/usr/sbin/nologin\nsys:x:3:3:sys:/dev:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nbackup:x:34:34:backup:/var/backups:/usr/sbin/nologin\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n",
        "etc/shadow": "root:$6$rounds=4096$saltsalt$longhash:19000:0:99999:7::::\ndaemon:*:19000:0:99999:7::::\nbin:*:19000:0:99999:7::::\nsys:*:19000:0:99999:7::::\nwww-data::19000:0:99999:7::::\nbackup:!:19000:0:99999:7::::\nnobody:*:19000:0:99999:7::::\n",
        "etc/ssh/ssh_host_rsa_key": "-----BEGIN OPENSSH PRIVATE KEY-----\n(simulated key — not real)\n-----END OPENSSH PRIVATE KEY-----\n",
        "etc/ssh/ssh_host_rsa_key.pub": "ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC... root@devlab\n",
      }),
      lesson("Remote & Kolaborasi", "Push, pull, rebase, PR workflow", [
        { type: "table", content: { headers: ["Perintah", "Fungsi", "Kapan Dipakai"], rows: [
          ["git push", "Upload commit ke remote", "Setelah commit lokal"],
          ["git pull", "Fetch + merge dari remote", "Memulai kerja"],
          ["git fetch", "Ambil data remote tanpa merge", "Cek perubahan orang lain"],
          ["git remote add origin URL", "Tambah remote baru", "Saat setup"],
        ]}},
        { type: "flow", content: ["Feature Branch", "Push ke GitHub", "Buat PR", "Code Review", "CI Checks", "Merge"] },
      ], 5, 100),
      quiz("Kuis: Git Lanjutan", "Uji pemahaman Git", "Perbedaan merge dan rebase?", ["Merge bikin commit baru, rebase pindahkan commit ke ujung", "Rebase lebih aman", "Merge hanya untuk main", "Rebase hapus commit"], 0, "Merge menciptakan merge commit. Rebase memindahkan commit branch ke ujung target untuk history linear.", 6),
      exam("Ujian Akhir: Git & Collaboration", "Tes komprehensif Git: branching, merge, rebase, kolaborasi", { questions: [
        { question: "Apa tiga objek utama dalam Git object model?", options: ["Blob, Tree, Commit", "File, Folder, Commit", "Branch, Tag, Remote", "Index, Working Tree, HEAD"], correctIndex: 0, explanation: "Blob = isi file, Tree = daftar file/folder, Commit = snapshot + metadata (author, message, parent). Git adalah content-addressable filesystem." },
        { question: "Apa perbedaan antara git merge dan git rebase?", options: ["Merge buat merge commit baru, rebase pindahkan commit ke ujung target", "Rebase lebih aman dari merge", "Merge hanya untuk branch main", "Rebase menghapus commit lama"], correctIndex: 0, explanation: "Merge menciptakan merge commit dengan 2 parent. Rebase memindahkan commit branch ke ujung target — history linear tapi menulis ulang history." },
        { question: "Kapan sebaiknya menggunakan git rebase?", options: ["Branch pribadi yang belum di-share — untuk history bersih sebelum push", "Branch publik yang sudah dipush", "Branch main", "Tidak pernah"], correctIndex: 0, explanation: "Rebase aman hanya untuk branch pribadi. Jangan rebase branch publik karena menulis ulang history yang sudah di-share." },
        { question: "Apa fungsi dari staging area (index) di Git?", options: ["Tempat persiapan file sebelum di-commit — bisa seleksi file mana yang masuk commit", "Tempat penyimpanan permanen", "Cache sementara yang dihapus setiap commit", "Folder .git"], correctIndex: 0, explanation: "Staging area (git add) memungkinkan kamu memilih file mana yang masuk commit berikutnya. Memberi kontrol granular atas snapshot." },
        { question: "Apa yang dimaksud dengan 'detached HEAD'?", options: ["HEAD menunjuk langsung ke commit, bukan ke branch — berbahaya karena commit bisa hilang", "Branch yang terhapus", "HEAD yang tidak punya parent", "Repository yang korup"], correctIndex: 0, explanation: "Detached HEAD terjadi saat checkout commit langsung (bukan branch). Commit baru di state ini tidak terhubung ke branch manapun — bisa hilang saat checkout branch lain." },
        { question: "Apa perintah untuk melihat grafik branch di Git?", options: ["git log --oneline --graph --all", "git graph", "git show --graph", "git branch --graph"], correctIndex: 0, explanation: "git log --oneline --graph --all: --oneline = ringkas, --graph = garis koneksi, --all = semua branch. Visualisasi penting untuk memahami alur." },
        { question: "Apa strategi branching yang paling cocok untuk CI/CD dengan deployment frekuensi tinggi?", options: ["Trunk-Based Development — branch pendek, merge ke main tiap hari", "Git Flow — branch panjang untuk release", "GitHub Flow — hanya main dan feature", "Feature Branch — satu branch per fitur tanpa merge"], correctIndex: 0, explanation: "Trunk-Based: developer merge ke main minimal sekali sehari. Branch pendek (< 2 hari). Ideal untuk CI/CD karena mengurangi merge conflict." },
        { question: "Apa fungsi dari git tag?", options: ["Memberi label ke commit spesifik — biasanya untuk versi rilis (v1.0.0)", "Membuat branch baru", "Menandai file penting", "Menambahkan metadata ke commit"], correctIndex: 0, explanation: "Tag adalah bookmark permanen ke commit. Berbeda dari branch — tag tidak berubah. Biasanya untuk menandai versi rilis: v1.0.0, v2.1.0." },
        { question: "Apa yang terjadi saat konflik merge?", options: ["File berisi tanda konflik (<<<<<<, ======, >>>>>>) yang harus diselesaikan manual", "Git otomatis menggabungkan", "Salah satu file dihapus", "Merge dibatalkan otomatis"], correctIndex: 0, explanation: "Konflik terjadi jika dua branch mengubah baris yang sama. Git menandai dengan <<<<<<, ======, >>>>>>. Developer harus resolve manual, add, dan commit." },
        { question: "Apa perintah untuk melihat daftar file di staging area?", options: ["git ls-files --stage", "git status --files", "git diff --cached", "git log --files"], correctIndex: 0, explanation: "git ls-files --stage menampilkan semua file di staging area beserta hash blob-nya. Berguna untuk debugging internal Git." },
      ],
      steps: [
        { id: "exam-git-1", instruction: "Init repo Git dan buat file 'README.md' dengan konten '# Project Exam'. Stage dan commit.", hint: "git init && echo '# Project Exam' > README.md && git add README.md && git commit -m 'feat: initial commit'", why: "Setiap proyek Git dimulai dengan init, add, dan commit.", expectedOutput: "Repo terinit dengan commit pertama 'feat: initial commit'", explanation: "git init membuat folder .git. echo menulis ke file. git add stage file. git commit menyimpan snapshot permanen." },
        { id: "exam-git-2", instruction: "Buat branch 'feature/login', checkout, dan buat file 'login.py'. Stage dan commit.", hint: "git checkout -b feature/login && touch login.py && git add login.py && git commit -m 'feat: add login'", why: "Branch memungkinkan pengembangan fitur terisolasi dari kode utama.", expectedOutput: "Branch feature/login dengan commit 'feat: add login'", explanation: "git checkout -b membuat + pindah ke branch baru. Semua perubahan di branch ini tidak mempengaruhi branch main." },
        { id: "exam-git-3", instruction: "Kembali ke main, buat perubahan berbeda di file yang sama (README.md), lalu merge — akan terjadi konflik. Selesaikan conflict dan commit hasilnya.", hint: "git checkout main && echo '# Main Branch' > README.md && git add README.md && git commit -m 'feat: update main readme' && git merge feature/login", why: "Konflik adalah situasi umum saat kolaborasi — harus bisa resolve.", expectedOutput: "Konflik terjadi dan terselesaikan dengan commit merge", explanation: "Kedua branch mengubah baris yang sama di README.md. Selesaikan dengan memilih konten yang benar, git add, git commit. Ini adalah skill kritis Git." },
        { id: "exam-git-4", instruction: "Lihat grafik commit untuk melihat struktur branch dan merge.", hint: "git log --oneline --graph --all", why: "Visualisasi history membantu memahami alur branch dan merge.", expectedOutput: "Grafik commit menampilkan branch dan merge", explanation: "--oneline = 1 baris per commit, --graph = garis koneksi, --all = semua branch. Tanda '*' dan garis menunjukkan alur." },
        { id: "exam-git-5", instruction: "Buat tag v1.0.0 untuk menandai versi rilis saat ini, lalu verifikasi dengan git tag -l.", hint: "git tag v1.0.0 && git tag -l", why: "Tag menandai titik penting di history — standar untuk rilis tracking.", expectedOutput: "Tag v1.0.0 terdaftar", explanation: "git tag v1.0.0 membuat tag di commit terakhir. git tag -l menampilkan semua tag. Nanti bisa di-push dengan git push --tags." },
      ] }, 7, 300, "advanced"),
]

export default {
  title: "Git & Collaboration",
  desc: "Version control lanjutan, branching strategy, kolaborasi",
  order: 3,
  xpReward: 300,
  scenarios,
}
