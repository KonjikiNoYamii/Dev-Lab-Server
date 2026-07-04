import { S, lesson, lab, quiz, quizSet, exam, lessonLab } from "../../helpers"

const scenarios: S[] = [

  // ═══════════════════════════════════════════
  // PART 1: FOUNDATIONS
  // ═══════════════════════════════════════════

  lesson("Apa itu Docker?", "Containers vs VMs, ekosistem, sejarah", [
    { type: "subtitle", content: "Docker: Revolusi Pengemasan Aplikasi" },
    { type: "text", content: "Docker adalah platform containerization yang memungkinkan Anda mengemas aplikasi beserta semua dependensinya ke dalam unit standar yang disebut container. Container memastikan aplikasi berjalan sama di laptop developer, server staging, dan production — regardless of environment." },
    { type: "table", content: { headers: ["Dimensi", "Container", "Virtual Machine"], rows: [
      ["Boot time", "Milidetik", "30-60 detik"],
      ["Ukuran image", "MB (lapisan)", "GB (full OS kernel)"],
      ["Kernel", "Berbagi kernel host", "Setiap VM punya kernel sendiri"],
      ["Isolasi", "Proses-level (namespace)", "Hardware-level (hypervisor)"],
      ["Densitas", "Puluhan per host", "Ratusan (tapi lebih berat)"],
      ["Portabilitas", "Image standar OCI", "Format vendor-specific (VMDK, VHDX, QCOW2)"],
    ]}},
    { type: "subtitle", content: "Mengapa Docker?" },
    { type: "list", items: [
      "Reproducibility — build sekali, run di mana saja",
      "Isolasi — aplikasi tidak saling ganggu walau dependency conflict",
      "Efisiensi — container jauh lebih ringan dari VM",
      "CI/CD friendly — build image di CI, deploy ke production",
      "Ecosystem — Docker Hub menyediakan jutaan image siap pakai",
    ]},
    { type: "info", content: "Docker dirilis tahun 2013 oleh dotCloud (kini Docker Inc). Sejak 2015, Open Container Initiative (OCI) menstandarisasi format image dan runtime container. Docker adalah implementasi paling populer, tapi ada juga Podman, containerd, CRI-O." },
    { type: "flow", content: ["Developer build image", "Push ke registry", "Pull di server", "Run container", "Scale & manage"] },
  ], 1, 100),

  lesson("Arsitektur Docker Engine", "Daemon, containerd, runc, CLI, registry", [
    { type: "subtitle", content: "Lapisan Arsitektur Docker" },
    { type: "text", content: "Docker bukan monolit — ia terdiri dari beberapa komponen yang bekerja sama. Memahami arsitekturnya membantu troubleshooting dan memilih tool yang tepat." },
    { type: "grid", content: [
      { title: "Docker CLI (docker)", desc: "Antarmuka pengguna. Semua perintah docker dikirim ke daemon via REST API.", icon: "💻" },
      { title: "Docker Daemon (dockerd)", desc: "Background service. Mengelola image, container, network, volume. Listen di UNIX socket atau TCP.", icon: "⚙️" },
      { title: "containerd", desc: "Industry-standard container runtime. Manage container lifecycle (start, stop, pause, rm).", icon: "📦" },
      { title: "runc", desc: "OCI runtime spec. Nama aslinya libcontainer. Bikin container beneran via cgroups/namespaces.", icon: "🧬" },
      { title: "Docker Registry", desc: "Tempat simpan & distribusi image. Docker Hub adalah registry publik default.", icon: "📡" },
      { title: "Docker Objects", desc: "Image, container, network, volume, plugin. Semua object punya ID unik 64 karakter hex.", icon: "🗃️" },
    ]},
    { type: "code", content: "# Alur: docker container run nginx\n$ docker run nginx:alpine\n#         │         │\n#         │         └── format: [registry/][user/]image:tag\n#         │               default registry = docker.io\n#         │               default tag = latest\n#         │\n#         └── CLI → REST API → dockerd → containerd → runc → container" },
    { type: "table", content: { headers: ["Komponen", "Fungsi", "Port"], rows: [
      ["dockerd", "API, image management, build", "UNIX socket /var/run/docker.sock"],
      ["containerd", "Container lifecycle, image pull/push", "gRPC :9"],
      ["runc", "Create & run container (OCI spec)", "-"],
      ["docker-proxy", "Port forwarding container", "Dinamis per container"],
    ]}},
    { type: "tip", content: "Socket Docker (/var/run/docker.sock) adalah akses root ke host. Jangan expose tanpa proteksi! Container bisa escape ke host kalau dapat akses socket Docker." },
  ], 2, 100),

  lab("Praktek: Container Pertama", "Pull, run, dan manage container dari CLI", [
    { id: "s1", instruction: "Cek versi Docker dan info sistem", why: "Verifikasi Docker terinstall dan daemon berjalan", hint: "docker version && docker info", expectedOutput: "Client & Server version ditampilkan", explanation: "docker version menunjukkan CLI dan Server version. docker info memberi detail konfigurasi sistem Docker.", validation: [{ type: "command_history", command: "docker version" }] },
    { id: "s2", instruction: "Pull image nginx:alpine", why: "Download image dari registry sebelum run", hint: "docker pull nginx:alpine", expectedOutput: "docker.io/library/nginx:alpine pulled", explanation: "docker pull mendownload image layer-by-layer. Layers yang sudah ada di cache tidak di-download ulang.", validation: [{ type: "docker_image", contains: "nginx:alpine" }] },
    { id: "s3", instruction: "Run container nginx di background", why: "Container berjalan sebagai daemon", hint: "docker run -d --name webserver -p 8080:80 nginx:alpine", expectedOutput: "Container ID (64 char hex)", explanation: "-d (detached) jalan di background. --name memberi nama. -p 8080:80 mapping port host:container.", validation: [{ type: "docker_container_running", command: "webserver" }] },
    { id: "s4", instruction: "Verifikasi container berjalan", why: "Pastikan container live", hint: "docker ps", expectedOutput: "Tabel berisi webserver dengan status Up", explanation: "docker ps menampilkan container aktif. docker ps -a untuk semua termasuk yang sudah stop.", validation: [{ type: "command_history", command: "docker ps" }] },
    { id: "s5", instruction: "Test akses web server", why: "Pastikan aplikasi bisa diakses", hint: "curl -s http://localhost:8080 | head -5", expectedOutput: "HTML response dari nginx", explanation: "curl mengirim HTTP request ke nginx di port 8080. Response HTML menandakan server berfungsi.", validation: [{ type: "command_history", command: "curl" }] },
    { id: "s6", instruction: "Lihat log container", why: "Log penting untuk debugging", hint: "docker logs webserver", expectedOutput: "Access log dari nginx", explanation: "docker logs menampilkan stdout/stderr container. Berguna untuk debugging karena container biasanya tidak punya file log.", validation: [{ type: "command_history", command: "docker logs" }] },
    { id: "s7", instruction: "Exec perintah di dalam container", why: "Interaksi langsung dengan container", hint: "docker exec webserver cat /etc/nginx/conf.d/default.conf", expectedOutput: "Konfigurasi nginx default", explanation: "docker exec menjalankan perintah dalam container yang sedang berjalan. Seperti SSH ke VM tapi lebih ringan.", validation: [{ type: "command_history", command: "docker exec" }] },
    { id: "s8", instruction: "Stop dan hapus container", why: "Bersihkan resource yang tidak terpakai", hint: "docker stop webserver && docker rm webserver", expectedOutput: "webserver (nama container)", explanation: "docker stop mengirim SIGTERM (graceful). docker rm menghapus filesystem container. Container stopped tapi tidak dihapus masih bisa di-restart.", validation: [{ type: "command_history", command: "docker rm" }] },
    { id: "s9", instruction: "Hapus image yang tidak dipakai", why: "Hemat disk space", hint: "docker rmi nginx:alpine", expectedOutput: "Untagged dan Deleted layers", explanation: "docker rmi menghapus image yang tidak digunakan container. Image terdiri dari read-only layers.", validation: [{ type: "command_history", command: "docker rmi" }] },
  ], 3, 200),

  lesson("Docker Image Layers & UnionFS", "Layer, caching, copy-on-write, image manifest", [
    { type: "subtitle", content: "Bagaimana Image Bekerja" },
    { type: "text", content: "Setiap Docker image terdiri dari read-only layers. Setiap instruksi dalam Dockerfile menambah satu layer baru. Container menambahkan satu writable layer di atas. Ini menggunakan teknologi UnionFS (OverlayFS di Linux modern)." },
    { type: "code", content: "# Struktur layers Dockerfile\nFROM ubuntu:22.04         # Layer 1: base image ~80MB\nRUN apt update -y         # Layer 2: +30MB\nRUN apt install -y nginx  # Layer 3: +60MB\nCOPY index.html /var/www  # Layer 4: +5KB\nCMD [\"nginx\", \"-g\", \"daemon off;\"]  # Layer 5: metadata\n\n# Container: layers 1-5 (read-only) + Container Layer (writable)\n# ┌─ Container Layer (writable) ─────┐\n# ├─ Layer 5: CMD (read-only) ───────┤\n# ├─ Layer 4: COPY (read-only) ──────┤\n# ├─ Layer 3: RUN apt install (ro) ──┤\n# ├─ Layer 2: RUN apt update (ro) ───┤\n# └─ Layer 1: ubuntu:22.04 (ro) ─────┘" },
    { type: "table", content: { headers: ["Konsep", "Penjelasan", "Dampak"], rows: [
      ["Copy-on-Write (CoW)", "Layer read-only, hanya copy saat write", "Container ringan: pakai memory minimal"],
      ["Layer caching", "Layer yang tidak berubah digunakan ulang", "Build lebih cepat. Urutkan instruksi: yang jarang berubah di atas"],
      ["Image ID = Content Hash", "Setiap layer di-hash SHA256", "Integritas: image tidak bisa dimodifikasi tanpa hash berubah"],
      ["Image Manifest", "JSON describing layers dan konfigurasi", "Docker tahu cara assemble image dari registry"],
    ]}},
    { type: "info", content: "Perintah docker history <image> memperlihatkan semua layer dan ukurannya. Ini alat diagnostik penting untuk memahami mengapa image terlalu besar." },
    { type: "tip", content: "Layer caching hanya bekerja jika instruksi sebelumnya tidak berubah. Urutkan Dockerfile: FROM → global config → dependencies → code. Jangan tempatkan COPY package.json setelah source code — jika source berubah, npm install dijalankan ulang!" },
  ], 4, 100),

  lab("Praktek: Docker Images", "Pull, tag, push, inspect, prune", [
    { id: "s1", instruction: "List image yang tersedia", why: "Lihat semua image yang sudah di-download", hint: "docker images", expectedOutput: "Tabel image dengan TAG dan SIZE", explanation: "docker images menampilkan semua image di host. REPOSITORY adalah nama, TAG adalah versi, IMAGE ID adalah hash.", validation: [{ type: "command_history", command: "docker images" }] },
    { id: "s2", instruction: "Pull image terbaru: alpine dan python:3.12-slim", why: "Belajar pull multiple image", hint: "docker pull alpine && docker pull python:3.12-slim", expectedOutput: "Downloaded newer image", explanation: "Docker pull layered download. Docker Hub adalah registry default.", validation: [{ type: "docker_image", contains: "python:3.12" }] },
    { id: "s3", instruction: "Tag image alpine menjadi my-alpine:v1", why: "Tagging untuk organisasi dan deployment", hint: "docker tag alpine my-alpine:v1", expectedOutput: "Tidak ada output (sukses)", explanation: "docker tag membuat referensi baru ke image ID yang sama. Bisa untuk versioning atau persiapan push ke registry.", validation: [{ type: "command_history", command: "docker tag" }] },
    { id: "s4", instruction: "Lihat detail image dengan inspect", why: "Dapatkan metadata image", hint: "docker inspect alpine | head -30", expectedOutput: "JSON detail image", explanation: "docker inspect mengembalikan JSON detail: layers, env, entrypoint, port. Berguna untuk memahami isi image tanpa run.", validation: [{ type: "command_history", command: "docker inspect" }] },
    { id: "s5", instruction: "Lihat history layer image", why: "Pahami komposisi image", hint: "docker history alpine", expectedOutput: "Tabel layer dengan SIZE dan CREATED BY", explanation: "docker history menampilkan setiap layer dan ukurannya. Image alpine hanya ~7MB karena menggunakan musl libc dan tanpa package manager.", validation: [{ type: "command_history", command: "docker history" }] },
    { id: "s6", instruction: "Hapus image my-alpine:v1", why: "Bersihkan tag yang tidak perlu", hint: "docker rmi my-alpine:v1", expectedOutput: "Untagged: my-alpine:v1", explanation: "docker rmi menghapus tag. Jika image ID masih memiliki tag lain (alpine), layers tetap ada.", validation: [{ type: "command_history", command: "docker rmi" }] },
    { id: "s7", instruction: "Prune image yang tidak dipakai", why: "Bersihkan dangling images", hint: "docker image prune -f", expectedOutput: "Total reclaimed space", explanation: "docker image prune menghapus dangling images (yang tidak punya tag). Gunakan docker system prune -a untuk pembersihan total.", validation: [{ type: "command_history", command: "docker image prune" }] },
  ], 5, 200),

  quizSet("Kuis: Docker Fundamentals", "Dasar-dasar container & images", [
    { question: "Apa perbedaan fundamental antara container dan VM?", options: ["Container berbagi kernel host, VM punya kernel sendiri", "Container lebih aman dari VM", "Container bisa jalan tanpa OS", "Container hanya untuk Linux"], correctIndex: 0, explanation: "Container menggunakan namespace untuk isolasi dan berbagi kernel host. VM menjalankan kernel tamu masing-masing melalui hypervisor." },
    { question: "Apa yang terjadi saat menjalankan docker run --rm?", options: ["Container otomatis dihapus setelah stop", "Container restart saat error", "Memory container dibatasi", "Log dibersihkan otomatis"], correctIndex: 0, explanation: "Flag --rm (remove) secara otomatis menghapus container setelah berhenti. Berguna untuk container sementara atau testing." },
    { question: "Di mana Docker menyimpan data persistent container?", options: ["Volume atau bind mount", "Di dalam image layer", "Di memory container", "Di /tmp host"], correctIndex: 0, explanation: "Data yang ditulis dalam container hilang saat container dihapus. Untuk persistensi, gunakan volume (managed Docker) atau bind mount (path host spesifik)." },
    { question: "Apa fungsi docker exec -it CONTAINER bash?", options: ["Masuk ke shell container yang berjalan", "Menjalankan container baru", "Mengedit Dockerfile", "Men-debug image build"], correctIndex: 0, explanation: "docker exec menjalankan perintah dalam container yang sedang berjalan. -it = interactive + TTY, penting untuk shell interaktif." },
    { question: "Bagaimana Docker mencapai isolasi antar container?", options: ["Linux Namespaces", "Virtualisasi hardware", "Java Virtual Machine", "Network Firewall"], correctIndex: 0, explanation: "Namespaces mengisolasi PID, Network, Mount, UTS, IPC, User, dan Cgroup. Setiap container hanya melihat resourcenya sendiri." },
  ], 6, 200),

  // ═══════════════════════════════════════════
  // PART 2: DOCKERFILES
  // ═══════════════════════════════════════════

  lesson("Dockerfile Fundamentals", "FROM, RUN, CMD, ENTRYPOINT, COPY, WORKDIR", [
    { type: "subtitle", content: "Membangun Image dengan Dockerfile" },
    { type: "text", content: "Dockerfile adalah blueprint untuk membangun image. Setiap instruksi menciptakan layer baru. Urutan instruksi sangat mempengaruhi ukuran image dan kecepatan build." },
    { type: "table", content: { headers: ["Instruksi", "Fungsi", "Tips"], rows: [
      ["FROM", "Base image", "Gunakan alpine/debian-slim. Spesifik tag, jangan latest"],
      ["RUN", "Eksekusi perintah (buat layer)", "Gabungkan dengan &&. Hapus cache package manager di RUN yang sama"],
      ["COPY", "Salin file dari konteks build", ".dockerignore untuk exclude file tidak perlu"],
      ["ADD", "COPY + tar extract + URL support", "Lebih baik gunakan COPY kecuali perlu ekstrak tar"],
      ["WORKDIR", "Set direktori kerja", "Gunakan absolute path. Setiap RUN/CDM/ENTRYPOINT/COPY menggunakan WORKDIR"],
      ["EXPOSE", "Dokumentasi port", "Tidak publish port. Gunakan docker run -p atau compose ports"],
      ["ENV", "Environment variable", "Gunakan untuk konfigurasi. Bisa di-override saat run"],
      ["CMD", "Default command", "Bisa di-override saat run. Hanya satu CMD efektif"],
      ["ENTRYPOINT", "Entry point container", "Tidak bisa di-override tanpa --entrypoint. Kombinasikan dengan CMD untuk argumen default"],
      ["USER", "User untuk run container", "Gunakan USER non-root untuk security. Buat user di RUN sebelumnya"],
    ]}},
    { type: "code", content: "# Best practice Dockerfile\nFROM node:20-alpine AS base\nWORKDIR /app\n\n# Install dependencies (layer cache)\nCOPY package*.json ./\nRUN npm ci --only=production && npm cache clean --force\n\n# Copy source\nCOPY . .\n\n# Build\nRUN npm run build\n\n# Production stage\nFROM nginx:alpine\nCOPY --from=base /app/dist /usr/share/nginx/html\nEXPOSE 80\nCMD [\"nginx\", \"-g\", \"daemon off;\"]" },
    { type: "subtitle", content: "CMD vs ENTRYPOINT — Perbedaan Kritis" },
    { type: "text", content: "CMD memberikan default argument saat container dijalankan tanpa perintah tambahan. ENTRYPOINT adalah executable yang selalu dijalankan. Saat docker run myimage arg, arg akan menggantikan CMD (jika ENTRYPOINT tidak ada), atau menjadi argumen ENTRYPOINT." },
    { type: "code", content: "# CMD saja — bisa di-override\nFROM alpine\nCMD [\"echo\", \"hello\"]\n# docker run image              → \"hello\"\n# docker run image echo hi    → \"hi\"\n\n# ENTRYPOINT + CMD — parameter default\nFROM alpine\nENTRYPOINT [\"echo\"]\nCMD [\"hello\"]\n# docker run image              → \"hello\"\n# docker run image hi        → \"hi\"" },
  ], 7, 100),

  lab("Praktek: Dockerfile Pertama", "Build image kustom dari Dockerfile", [
    { id: "s1", instruction: "Buat direktori project dan file index.html", why: "Persiapan konteks build", hint: "mkdir -p ~/myapp && echo '<h1>Hello Docker</h1>' > ~/myapp/index.html", expectedOutput: "File index.html terbuat", explanation: "Konteks build adalah direktori yang dikirim ke Docker daemon. Hanya file dalam konteks yang bisa di-COPY.", validation: [{ type: "file_exists", path: "/root/myapp/index.html" }] },
    { id: "s2", instruction: "Buat Dockerfile", why: "Tempat instruksi build", hint: "touch ~/myapp/Dockerfile", expectedOutput: "File Dockerfile terbuat", explanation: "Dockerfile default dibaca dari konteks build. Bisa spesifik dengan -f.", validation: [{ type: "file_exists", path: "/root/myapp/Dockerfile" }] },
    { id: "s3", instruction: "Isi Dockerfile: FROM, COPY, EXPOSE, CMD", why: "Instruksi minimal untuk web server", hint: "cat > ~/myapp/Dockerfile << 'EOF'\nFROM nginx:alpine\nCOPY index.html /usr/share/nginx/html\nEXPOSE 80\nCMD [\"nginx\", \"-g\", \"daemon off;\"]\nEOF", expectedOutput: "Dockerfile terisi", explanation: "FROM mengambil base image nginx resmi. COPY menyalin halaman kita. EXPOSE dokumentasi port. CMD menjalankan nginx foreground.", validation: [{ type: "file_contains", path: "/root/myapp/Dockerfile", contains: "FROM nginx:alpine" }] },
    { id: "s4", instruction: "Build image dengan tag my-web:1.0", why: "Proses build menghasilkan image lokal", hint: "cd ~/myapp && docker build -t my-web:1.0 .", expectedOutput: "Successfully tagged my-web:1.0", explanation: "docker build -t memberi nama:tag. Titik (.) = konteks build = direktori saat ini. Setiap instruksi jadi layer.", validation: [{ type: "command_history", command: "docker build" }] },
    { id: "s5", instruction: "Jalankan container dari image kustom", why: "Verifikasi image berfungsi", hint: "docker run -d --name my-web -p 8080:80 my-web:1.0", expectedOutput: "Container ID", explanation: "Container berjalan dari image yang kita build. Port 8080 host → 80 container.", validation: [ { type: "docker_container_running", command: "my-web" }] },
    { id: "s6", instruction: "Test akses ke halaman kustom", why: "Pastikan konten kita yang tampil", hint: "curl -s http://localhost:8080", expectedOutput: "<h1>Hello Docker</h1>", explanation: "Nginx menampilkan index.html yang kita COPY. Ini membuktikan Dockerfile kita berfungsi.", validation: [{ type: "command_history", command: "curl" }] },
    { id: "s7", instruction: "Cek ukuran image dan history", why: "Evaluasi efisiensi image", hint: "docker images my-web:1.0 && docker history my-web:1.0", expectedOutput: "Ukuran image dan layer history", explanation: "Image my-web:1.0 hanya sekitar 40MB (nginx:alpine + 1 file HTML). Lebih kecil dari VM yang bisa >1GB.", validation: [{ type: "command_history", command: "docker history" }] },
    { id: "s8", instruction: "Bersihkan container", why: "Resource tidak terpakai harus dibersihkan", hint: "docker stop my-web && docker rm my-web", expectedOutput: "my-web", explanation: "Container dihentikan dan dihapus. Image tetap ada untuk digunakan kembali.", validation: [{ type: "command_history", command: "docker rm" }] },
  ], 8, 200),

  lesson("Dockerfile Best Practices", "Layer caching, multi-stage, .dockerignore, security", [
    { type: "subtitle", content: "Optimasi Dockerfile Profesional" },
    { type: "text", content: "Dockerfile yang baik tidak hanya 'work' tapi juga efisien, aman, dan cepat di-build. Praktik berikut adalah standar industri yang membedakan pemula dari engineer profesional." },
    { type: "table", content: { headers: ["Praktik", "Mengapa", "Contoh"], rows: [
      ["Base image spesifik", "latest tidak predictable, bisa berubah kapan saja", "FROM node:20-alpine, bukan node:latest"],
      ["Layer cache optimization", "Instruksi jarang berubah di atas", "COPY package.* sebelum source code, npm install dulu"],
      ["Multi-stage build", "Image final kecil — tanpa SDK/toolchain", "Stage builder: compile/install. Stage final: runtime minimal"],
      [".dockerignore", "Konteks build besar = build lambat", "node_modules, .git, .env, dist, .cache"],
      ["USER non-root", "Container root = host root risk", "RUN adduser -D appuser && USER appuser"],
      ["Join RUN commands", "Setiap RUN = layer baru", "RUN apt-get update && apt-get install -y pkg && rm -rf /var/lib/apt/lists/*"],
      ["Healthcheck", "Docker tahu aplikasi sehat atau tidak", "HEALTHCHECK --interval=30s CMD curl -f http://localhost/ || exit 1"],
      ["Label metadata", "Organisasi dan automation", 'LABEL maintainer="team@devlab" version="1.0"'],
    ]}},
    { type: "code", content: '# Contoh multi-stage: Go app\n# === Stage 1: Build ===\nFROM golang:1.22-alpine AS builder\nWORKDIR /app\nCOPY go.mod go.sum ./\nRUN go mod download\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /app/server .\n\n# === Stage 2: Runtime ===\nFROM alpine:3.19\nRUN adduser -D appuser\nCOPY --from=builder /app/server /server\nUSER appuser\nEXPOSE 8080\nCMD ["/server"]\n# Image final: ~15MB (vs ~300MB tanpa multi-stage)' },
    { type: "info", content: "Urutan optimal Dockerfile: 1) FROM + LABEL, 2) WORKDIR, 3) COPY package.json (exclusive), 4) RUN npm install (cache layer), 5) COPY sisanya, 6) RUN build, 7) USER, 8) EXPOSE, 9) CMD/ENTRYPOINT. Ini memanfaatkan layer caching maksimal." },
    { type: "warning", content: "Jangan gunakan root di container production! Jika attacker berhasil RCE via aplikasi, mereka mendapat akses root di container. Buat user non-root dedicated." },
  ], 9, 100),

  lab("Praktek: Multi-stage Build", "Optimasi image dengan multi-stage", [
    { id: "s1", instruction: "Buat aplikasi Go sederhana", why: "Aplikasi minimal untuk di-build", hint: "mkdir -p ~/goapp && cat > ~/goapp/main.go << 'EOF'\npackage main\nimport (\"fmt\"; \"net/http\")\nfunc main() {\n  http.HandleFunc(\"/\", func(w http.ResponseWriter, r *http.Request) {\n    fmt.Fprintf(w, \"<h1>DevLab Docker Multi-stage</h1>\")\n  })\n  http.ListenAndServe(\":8080\", nil)\n}\nEOF", expectedOutput: "File main.go terbuat", explanation: "Aplikasi Go sederhana yang listen di port 8080. CGO_ENABLED=0 menghasilkan static binary tanpa dependensi eksternal.", validation: [{ type: "file_exists", path: "/root/goapp/main.go" }] },
    { id: "s2", instruction: "Buat Dockerfile multi-stage", why: "Multi-stage memisahkan build dan runtime", hint: "cat > ~/goapp/Dockerfile << 'EOF'\nFROM golang:1.22-alpine AS builder\nWORKDIR /app\nCOPY main.go .\nRUN go mod init myapp && go mod tidy\nRUN CGO_ENABLED=0 go build -o /app/server .\n\nFROM alpine:3.19\nRUN adduser -D appuser\nCOPY --from=builder /app/server /server\nUSER appuser\nEXPOSE 8080\nCMD [\"/server\"]\nEOF", expectedOutput: "Dockerfile terisi", explanation: "Stage 1 (builder) meng-compile Go. Stage 2 (alpine) hanya berisi binary. Image final kecil dan aman.", validation: [{ type: "file_contains", path: "/root/goapp/Dockerfile", contains: "--from=builder" }] },
    { id: "s3", instruction: "Build image", why: "Proses build dengan multi-stage", hint: "cd ~/goapp && docker build -t go-server:1.0 .", expectedOutput: "Successfully tagged go-server:1.0", explanation: "Docker build mengeksekusi kedua stage. Hanya stage terakhir yang menghasilkan image final.", validation: [{ type: "command_history", command: "docker build" }] },
    { id: "s4", instruction: "Cek ukuran image", why: "Efisiensi multi-stage", hint: "docker images go-server:1.0", expectedOutput: "Ukuran image (seharusnya ~15MB)", explanation: "Image final sangat kecil karena hanya alpine + binary statis. Tanpa multi-stage image akan >300MB.", validation: [{ type: "command_history", command: "docker images" }] },
    { id: "s5", instruction: "Jalankan dan test container", why: "Verifikasi image berfungsi", hint: "docker run -d --name go-server -p 8080:8080 go-server:1.0 && sleep 1 && curl -s http://localhost:8080", expectedOutput: "Response HTML dari Go server", explanation: "Binary Go berjalan di Alpine tanpa Go runtime. Inilah keajaiban static binary + multi-stage.", validation: [{ type: "command_history", command: "docker run" }] },
    { id: "s6", instruction: "Buat .dockerignore", why: "Optimasi konteks build", hint: "echo '*.go\n.git\n*.md' > ~/goapp/.dockerignore", expectedOutput: "File .dockerignore terbuat", explanation: ".dockerignore mencegah file tidak perlu dikirim ke daemon. Untuk proyek nyata, exclude node_modules, .git, .env, build artifacts.", validation: [{ type: "file_exists", path: "/root/goapp/.dockerignore" }] },
    { id: "s7", instruction: "Rebuild dengan --no-cache untuk verifikasi", why: "Pastikan build bersih", hint: "docker build --no-cache -t go-server:2.0 ~/goapp && docker images go-server:2.0", expectedOutput: "Image baru terbuild", explanation: "--no-cache memaksa build dari awal tanpa reuse layer cache. Berguna saat troubleshooting build issue.", validation: [{ type: "command_history", command: "docker build --no-cache" }] },
    { id: "s8", instruction: "Bandingkan ukuran image vs versi non-multistage", why: "Bukti efisiensi", hint: "docker images | grep -E 'golang|go-server'", expectedOutput: "Golang image ~300MB vs go-server ~15MB", explanation: "Multi-stage: image build tools ada di stage builder, tidak masuk ke image final. Hanya binary yang diperlukan.", validation: [{ type: "command_history", command: "docker images" }] },
    { id: "s9", instruction: "Bersihkan semua resource", why: "Good practice", hint: "docker stop go-server && docker rm go-server && docker rmi go-server:1.0 go-server:2.0", expectedOutput: "Resource terhapus", explanation: "Membersihkan container dan image yang tidak diperlukan.", validation: [{ type: "command_history", command: "docker rmi" }] },
  ], 10, 250),

  // ═══════════════════════════════════════════
  // PART 3: DATA & NETWORKING
  // ═══════════════════════════════════════════

  lesson("Persistent Data: Volumes & Bind Mounts", "Volume, bind mount, tmpfs, driver plugin", [
    { type: "subtitle", content: "Data di Container: Sementara vs Permanen" },
    { type: "text", content: "Container filesystem bersifat ephemeral — saat container dihapus, semua data yang ditulis di dalam container hilang. Untuk data yang perlu bertahan (database, logs, uploads), gunakan volume atau bind mount." },
    { type: "grid", content: [
      { title: "Volume (Managed)", desc: "Data dikelola Docker di /var/lib/docker/volumes. Persisten, backup-able, bisa di-share antar container.", icon: "💾" },
      { title: "Bind Mount", desc: "Mapping path host langsung ke container. Performa tinggi, berguna untuk development (hot reload).", icon: "🔗" },
      { title: "tmpfs Mount", desc: "Data di memory (RAM). Cepat, sementara, hilang saat container stop. Untuk secrets atau cache.", icon: "⚡" },
      { title: "Volume Driver", desc: "Plugin untuk NFS, S3, cloud storage. Volume bisa di-mount dari storage eksternal.", icon: "☁️" },
    ]},
    { type: "table", content: { headers: ["Aspek", "Volume", "Bind Mount"], rows: [
      ["Lokasi", "/var/lib/docker/volumes/", "Path host mana saja"],
      ["Management Docker", "Ya (docker volume ls, rm)", "Tidak (dikelola OS)"],
      ["Backup", "Mudah (docker run --volumes-from)", "Manual (file system)"],
      ["Portability", "High (abstraksi path)", "Path-spesifik"],
      ["Performance", "Native (Docker-managed)", "Native"],
      ["Use case", "Database, persistent storage", "Development, config injection"],
    ]}},
    { type: "code", content: "# Volume commands\ndocker volume create mydata\ndocker volume ls\ndocker volume inspect mydata\ndocker run -v mydata:/data alpine touch /data/test.txt\ndocker run -v mydata:/data alpine ls /data\n\n# Bind mount\ndocker run -v $(pwd):/app -w /app node:20 npm run dev\n\n# Mount flag (newer, preferred)\ndocker run --mount source=mydata,target=/data alpine\n# --mount syntax lebih eksplisit dan tidak rentan konflik path" },
    { type: "tip", content: "Untuk development dengan hot-reload, bind mount source code: docker run -v $(pwd):/app -w /app node:20 npm run dev. Perubahan file langsung terlihat di container." },
  ], 11, 100),

  lab("Praktek: Docker Volumes", "Volume lifecycle, sharing, backup", [
    { id: "s1", instruction: "Buat volume baru bernama dbdata", why: "Volume managed oleh Docker untuk persistensi", hint: "docker volume create dbdata", expectedOutput: "dbdata", explanation: "Docker volume create membuat volume di /var/lib/docker/volumes/dbdata. Volume bisa digunakan multiple container.", validation: [{ type: "command_history", command: "docker volume create" }] },
    { id: "s2", instruction: "Jalankan container PostgreSQL dengan volume", why: "Database butuh persistent storage", hint: "docker run -d --name mydb -e POSTGRES_PASSWORD=secret -v dbdata:/var/lib/postgresql/data postgres:16-alpine", expectedOutput: "Container ID", explanation: "Volume dbdata di-mount ke /var/lib/postgresql/data di dalam container. Data database akan bertahan walau container dihapus.", validation: [ { type: "docker_container_running", command: "mydb" }] },
    { id: "s3", instruction: "Tulis data ke database", why: "Simulasi data produksi", hint: "docker exec mydb psql -U postgres -c \"CREATE TABLE users (id SERIAL PRIMARY KEY, name TEXT); INSERT INTO users (name) VALUES ('Alice'), ('Bob');\"", expectedOutput: "CREATE TABLE / INSERT 0 2", explanation: "Perintah SQL membuat tabel dan mengisi data. Data disimpan di /var/lib/postgresql/data, yang ada di volume.", validation: [{ type: "command_history", command: "docker exec" }] },
    { id: "s4", instruction: "Hapus container dan buat ulang dengan volume sama", why: "Bukti persistensi volume", hint: "docker stop mydb && docker rm mydb && docker run -d --name mydb2 -e POSTGRES_PASSWORD=secret -v dbdata:/var/lib/postgresql/data postgres:16-alpine && sleep 2", expectedOutput: "Container baru berjalan", explanation: "Container baru (mydb2) menggunakan volume yang sama. Data dari mydb tetap ada. Ini membuktikan volume bertahan.", validation: [ { type: "docker_container_running", command: "mydb2" }] },
    { id: "s5", instruction: "Verifikasi data masih ada", why: "Konfirmasi data persisten", hint: "docker exec mydb2 psql -U postgres -c \"SELECT * FROM users;\"", expectedOutput: "Alice, Bob", explanation: "Data yang ditulis dari container pertama tetap ada di container kedua. Volume adalah media penyimpanan persistent di Docker.", validation: [{ type: "command_history", command: "SELECT" }] },
    { id: "s6", instruction: "Backup volume ke host", why: "Strategi backup data", hint: "docker run --rm -v dbdata:/source -v $(pwd):/backup alpine tar czf /backup/db-backup.tar.gz -C /source .", expectedOutput: "File backup terbuat", explanation: "Container alpine temporer mount volume dbdata dan direktori host. tar mengompres data volume ke file host. Cleanup otomatis dengan --rm.", validation: [{ type: "file_exists", path: "/root/db-backup.tar.gz" }] },
    { id: "s7", instruction: "Bersihkan semua resource", why: "Jaga kebersihan host", hint: "docker stop mydb2 && docker rm mydb2 && docker volume rm dbdata && rm db-backup.tar.gz", expectedOutput: "dbdata (volume removed)", explanation: "Volume dihapus hanya jika tidak digunakan container. Selalu backup sebelum hapus volume.", validation: [{ type: "command_history", command: "docker volume rm" }] },
  ], 12, 200),

  lesson("Docker Networking", "Bridge, host, none, overlay, network drivers", [
    { type: "subtitle", content: "Konektivitas Container" },
    { type: "text", content: "Setiap container punya network interface virtual. Docker menyediakan beberapa driver network untuk berbagai skenario: dari single-host isolation hingga multi-host orchestration." },
    { type: "table", content: { headers: ["Driver", "Use Case", "Karakteristik"], rows: [
      ["bridge (default)", "Container di host yang sama", "NAT-based. Container bisa berkomunikasi via IP. DNS resolution antar container custom network."],
      ["host", "Performance maksimal", "Container pakai network stack host. Tidak ada isolasi. Port container = port host."],
      ["none", "Isolasi total", "Container tanpa network. Hanya loopback. Untuk compute-only tasks."],
      ["overlay", "Multi-host (Swarm/K8s)", "Menyatukan network antar host. Container di host berbeda bisa komunikasi langsung."],
      ["macvlan", "Container punya MAC address fisik", "Container terlihat sebagai perangkat fisik di jaringan. Untuk legacy apps."],
    ]}},
    { type: "code", content: "# Custom bridge network\ndocker network create --driver bridge --subnet 172.20.0.0/16 mynet\ndocker run -d --name web --network mynet nginx:alpine\ndocker run -d --name api --network mynet node:20\ndocker exec web curl http://api:3000  # DNS resolution by container name!\n\n# Default bridge vs custom bridge\n# Default: komunikasi via IP saja, tidak ada DNS\n# Custom: DNS otomatis, container bisa saling panggil via nama" },
    { type: "info", content: "Container dalam custom network yang sama bisa saling ping via container name (bukan IP). Ini sangat penting untuk Docker Compose — setiap service name adalah hostname yang bisa di-resolve." },
  ], 13, 100),

  lab("Praktek: Container Networking", "Multi-container communication", [
    { id: "s1", instruction: "Buat network kustom", why: "Network kustom memberikan DNS resolution", hint: "docker network create --driver bridge devnet", expectedOutput: "Network ID", explanation: "Network kustom memiliki DNS bawaan. Container bisa berkomunikasi menggunakan nama, bukan IP yang bisa berubah.", validation: [{ type: "command_history", command: "docker network create" }] },
    { id: "s2", instruction: "Jalankan Redis container di network", why: "Cache/database backend", hint: "docker run -d --name redis-cache --network devnet redis:7-alpine", expectedOutput: "Container ID", explanation: "Redis cache berjalan di network devnet. Container lain di network yang sama bisa mengaksesnya via nama 'redis-cache'.", validation: [ { type: "docker_container_running", command: "redis-cache" }] },
    { id: "s3", instruction: "Jalankan aplikasi yang connect ke Redis via nama", why: "DNS resolution di container", hint: "docker run -d --name app --network devnet -p 8080:8080 redis:7-alpine sleep 3600", expectedOutput: "Container ID", explanation: "Container 'app' juga di network devnet. Ini 'sleep' untuk sementara agar bisa test connectivity.", validation: [{ type: "command_history", command: "docker run" }] },
    { id: "s4", instruction: "Ping Redis dari app container", why: "Bukti DNS resolution by name", hint: "docker exec app ping -c 2 redis-cache", expectedOutput: "Reply from redis-cache IP", explanation: "Container app bisa ping 'redis-cache' karena DNS internal Docker di custom network. Di default bridge, ini tidak bisa.", validation: [{ type: "command_history", command: "ping" }] },
    { id: "s5", instruction: "Inspect network untuk lihat container terhubung", why: "Diagnostik network", hint: "docker network inspect devnet", expectedOutput: "JSON dengan daftar container", explanation: "docker network inspect menunjukkan semua container yang terhubung ke network, IP masing-masing, dan konfigurasi subnet.", validation: [{ type: "command_history", command: "docker network inspect" }] },
    { id: "s6", instruction: "Expose port ke host", why: "Akses dari luar Docker", hint: "docker run -d --name exposed --network devnet -p 9000:6379 redis:7-alpine", expectedOutput: "Container ID", explanation: "-p 9000:6379 membuat port 9000 di host terhubung ke port 6379 (Redis) di container. Tanpa ini, container hanya bisa diakses dari container lain di network yang sama.", validation: [{ type: "command_history", command: "docker run" }] },
    { id: "s7", instruction: "Test koneksi dari luar Docker", why: "Verifikasi port mapping", hint: "curl -s telnet://localhost:9000 && echo 'Connected' || echo 'Redis non-HTTP (expected)'", expectedOutput: "Connected (dengan Redis non-HTTP response)", explanation: "Port mapping sukses — kita bisa connect ke Redis dari host. Redis bukan HTTP jadi response raw protocol, bukan HTML.", validation: [ { type: "docker_container_running", command: "exposed" }] },
    { id: "s8", instruction: "Bersihkan resource", why: "Housekeeping", hint: "docker stop redis-cache app exposed && docker rm redis-cache app exposed && docker network rm devnet", expectedOutput: "devnet (network removed)", explanation: "Network hanya bisa dihapus jika tidak ada container yang menggunakannya. Hapus container dulu baru network.", validation: [{ type: "command_history", command: "docker network rm" }] },
  ], 14, 200),

  // ═══════════════════════════════════════════
  // PART 4: COMPOSE & ORCHESTRATION
  // ═══════════════════════════════════════════

  lesson("Docker Compose untuk Multi-Container", "YAML, services, networks, volumes, depends_on", [
    { type: "subtitle", content: "Mendefinisikan Infrastruktur sebagai Kode" },
    { type: "text", content: "Aplikasi modern terdiri dari banyak service: web server, API, database, cache, queue. Menjalankan dan menghubungkan semuanya dengan docker run sangat rentan error. Docker Compose mendefinisikan seluruh stack dalam satu file YAML deklaratif." },
    { type: "code", content: "version: '3.8'\nservices:\n  web:\n    build: ./web\n    ports:\n      - \"8080:80\"\n    depends_on:\n      - api\n    environment:\n      - API_URL=http://api:3000\n\n  api:\n    build: ./api\n    ports:\n      - \"3000:3000\"\n    environment:\n      DB_HOST: db\n      DB_NAME: myapp\n    depends_on:\n      db:\n        condition: service_healthy\n\n  db:\n    image: postgres:16-alpine\n    volumes:\n      - pgdata:/var/lib/postgresql/data\n    environment:\n      POSTGRES_PASSWORD: secret\n    healthcheck:\n      test: [\"CMD\", \"pg_isready\", \"-U\", \"postgres\"]\n\nvolumes:\n  pgdata:" },
    { type: "table", content: { headers: ["Keyword", "Fungsi", "Contoh"], rows: [
      ["services", "Definisi masing-masing container", "web, api, db, cache, worker"],
      ["build", "Path ke Dockerfile untuk build image", "build: ./app atau build: { context: ., dockerfile: Dockerfile.prod }"],
      ["image", "Gunakan image yang sudah ada", "image: postgres:16-alpine"],
      ["ports", "Port mapping host:container", '\"8080:80\", \"3000:3000\"'],
      ["volumes", "Mount volume atau bind mount", "pgdata:/var/lib/postgresql/data, ./src:/app/src"],
      ["networks", "Koneksi ke network spesifik", "default (auto), atau network kustom"],
      ["depends_on", "Urutan start (bukan wait)", "api depends_on db, tapi db belum tentu ready"],
      ["environment", "Env var untuk container", "DB_HOST, DB_NAME, SECRET_KEY"],
    ]}},
    { type: "info", content: "depends_on hanya mengatur urutan start container, bukan menunggu service siap. Gunakan healthcheck atau wait-for-it.sh untuk true dependency management. Compose v3.8+ mendukung depends_on dengan condition: service_healthy." },
    { type: "tip", content: "Gunakan docker compose up -d untuk start, docker compose logs -f untuk streaming log semua service sekaligus, dan docker compose down -v untuk menghapus semuanya termasuk volume." },
  ], 15, 100),

  lab("Praktek: Web + API + DB dengan Compose", "Full stack app dengan Docker Compose", [
    { id: "s1", instruction: "Buat struktur direktori app", why: "Persiapan project multi-service", hint: "mkdir -p ~/fullstack-app/{web,api}", expectedOutput: "Direktori terbuat", explanation: "Struktur project: web (frontend nginx), api (backend Go/Node), root (docker-compose.yml).", validation: [{ type: "file_exists", path: "/root/fullstack-app/web" }] },
    { id: "s2", instruction: "Buat file web/index.html", why: "Frontend sederhana", hint: "cat > ~/fullstack-app/web/index.html << 'EOF'\n<!DOCTYPE html><html><body>\n<h1>DevLab Fullstack App</h1>\n<p>Data dari API: <span id=\"data\">Loading...</span></p>\n<script>\nfetch('/api').then(r=>r.text()).then(d=>document.getElementById('data').textContent=d)\n</script></body></html>\nEOF", expectedOutput: "HTML file terbuat", explanation: "Frontend melakukan fetch ke /api yang di-proxy ke backend. Ini pola microservices: frontend terpisah dari API.", validation: [{ type: "file_exists", path: "/root/fullstack-app/web/index.html" }] },
    { id: "s3", instruction: "Buat Dockerfile untuk nginx frontend", why: "Containerize frontend", hint: "cat > ~/fullstack-app/web/Dockerfile << 'EOF'\nFROM nginx:alpine\nCOPY index.html /usr/share/nginx/html\nCOPY default.conf /etc/nginx/conf.d/default.conf\nEOF", expectedOutput: "Dockerfile frontend terbuat", explanation: "Nginx container: serve HTML dan proxy /api ke backend.", validation: [{ type: "file_exists", path: "/root/fullstack-app/web/Dockerfile" }] },
    { id: "s4", instruction: "Buat konfigurasi nginx dengan proxy ke API", why: "Reverse proxy ke backend service", hint: "cat > ~/fullstack-app/web/default.conf << 'EOF'\nserver {\n  listen 80;\n  root /usr/share/nginx/html;\n  location /api {\n    proxy_pass http://api:5000/;\n  }\n}\nEOF", expectedOutput: "Nginx config terbuat", explanation: "Nginx reverse proxy: ketika user mengakses /api, request diteruskan ke service 'api' port 5000. DNS resolve nama container via network Compose.", validation: [{ type: "file_exists", path: "/root/fullstack-app/web/default.conf" }] },
    { id: "s5", instruction: "Buat Express API", why: "Backend sederhana terhubung ke database", hint: "cat > ~/fullstack-app/api/index.js << 'EOF'\nconst express = require('express');\nconst { Client } = require('pg');\nconst app = express();\nconst client = new Client({ host: 'db', user: 'postgres', password: 'secret', database: 'myapp' });\nclient.connect();\napp.get('/', async (req, res) => {\n  const { rows } = await client.query('SELECT NOW() as t');\n  res.send(`Hello from API! DB time: ${rows[0].t}`);\n});\napp.listen(5000);\nEOF", expectedOutput: "File API terbuat", explanation: "Express.js backend connect ke PostgreSQL via hostname 'db' (resolved oleh Docker DNS).", validation: [{ type: "file_exists", path: "/root/fullstack-app/api/index.js" }] },
    { id: "s6", instruction: "Buat package.json dan Dockerfile untuk API", why: "Containerize backend", hint: "cat > ~/fullstack-app/api/package.json << 'EOF'\n{\"name\":\"api\",\"dependencies\":{\"express\":\"4\",\"pg\":\"8\"}}\nEOF\ncat > ~/fullstack-app/api/Dockerfile << 'EOF'\nFROM node:20-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm install\nCOPY . .\nEXPOSE 5000\nCMD [\"node\", \"index.js\"]\nEOF", expectedOutput: "Dockerfile dan package.json terbuat", explanation: "API container menggunakan Node.js Alpine. npm install di layer terpisah untuk caching.", validation: [{ type: "file_exists", path: "/root/fullstack-app/api/Dockerfile" }] },
    { id: "s7", instruction: "Buat docker-compose.yml", why: "Definisikan semua service", hint: "cat > ~/fullstack-app/docker-compose.yml << 'EOF'\nservices:\n  web:\n    build: ./web\n    ports:\n      - \"8080:80\"\n    depends_on:\n      - api\n  api:\n    build: ./api\n    depends_on:\n      db:\n        condition: service_started\n  db:\n    image: postgres:16-alpine\n    environment:\n      POSTGRES_PASSWORD: secret\n      POSTGRES_DB: myapp\n    volumes:\n      - pgdata:/var/lib/postgresql/data\n\nvolumes:\n  pgdata:\nEOF", expectedOutput: "docker-compose.yml terbuat", explanation: "Tiga service: web (nginx), api (Express), db (PostgreSQL). Volume pgdata untuk persistensi database.", validation: [{ type: "file_contains", path: "/root/fullstack-app/docker-compose.yml", contains: "services:" }] },
    { id: "s8", instruction: "Build dan start semua service", why: "Deploy fullstack app", hint: "cd ~/fullstack-app && docker compose up -d --build", expectedOutput: "Service started", explanation: "docker compose up -d --build: build image jika perlu, lalu start semua service di background. Log bisa dilihat dengan docker compose logs -f.", validation: [{ type: "command_history", command: "docker compose up" }] },
    { id: "s9", instruction: "Cek status service", why: "Verifikasi semua berjalan", hint: "cd ~/fullstack-app && docker compose ps", expectedOutput: "Tabel: web, api, db semua status Up", explanation: "docker compose ps menampilkan status, port, dan command masing-masing service.", validation: [{ type: "command_history", command: "docker compose ps" }] },
    { id: "s10", instruction: "Test aplikasi via curl", why: "Verifikasi web → API → DB chain", hint: "curl -s http://localhost:8080/api", expectedOutput: "Response dari API yang mengandung waktu database", explanation: "Request: browser → nginx:8080 → proxy /api → Express:5000 → query PostgreSQL → response balik. Seluruh stack berfungsi!", validation: [{ type: "command_history", command: "curl" }] },
    { id: "s11", instruction: "Test frontend HTML", why: "Full stack verification", hint: "curl -s http://localhost:8080 | head -10", expectedOutput: "HTML yang mengandung tag h1 dan script", explanation: "Nginx serve index.html langsung dari root. Browser akan menjalankan JavaScript fetch ke /api.", validation: [{ type: "command_history", command: "curl" }] },
    { id: "s12", instruction: "Bersihkan semua resource", why: "Good practice", hint: "cd ~/fullstack-app && docker compose down -v", expectedOutput: "Container stopped, volume removed", explanation: "docker compose down menghentikan dan menghapus container. -v juga menghapus volume (hati-hati: data hilang!).", validation: [{ type: "command_history", command: "docker compose down" }] },
  ], 16, 300),

  lesson("Docker in Production", "Logging, resource limits, healthchecks, restart policies", [
    { type: "subtitle", content: "Production Readiness Checklist" },
    { type: "text", content: "Container di development bisa asal jalan. Production menuntut reliability, observability, dan resource governance. Berikut praktik Docker production yang membedakan hobby project dari enterprise deployment." },
    { type: "table", content: { headers: ["Aspek", "Development", "Production"], rows: [
      ["Restart policy", "Tidak ada (--rm)", "--restart unless-stopped atau always"],
      ["Resource limits", "Tidak dibatasi", "--memory=256m --cpus=0.5"],
      ["Healthcheck", "Tidak ada", "HEALTHCHECK CMD curl -f http://localhost/ || exit 1"],
      ["Logging", "docker logs (json-file)", "json-file dengan max-size/max-file, atau driver eksternal (ELK, Loki)"],
      ["Security", "Root user", "USER non-root, read-only rootfs, no-new-privileges"],
      ["Networking", "Default bridge", "Custom network, internal-only untuk backend"],
      ["Secrets", "Environment variable", "Docker secrets (Swarm) atau file-based mount"],
      ["Monitoring", "Tidak ada", "Container metrics via cAdvisor/Prometheus"],
    ]}},
    { type: "code", content: "# Run container production-ready\ndocker run -d \\\n  --name app \\\n  --restart unless-stopped \\\n  --memory=256m --memory-reservation=128m \\\n  --cpus=0.5 \\\n  --security-opt=no-new-privileges:true \\\n  --cap-drop=ALL --cap-add=NET_BIND_SERVICE \\\n  --read-only \\\n  --tmpfs /tmp:rw,noexec,nosuid,size=64m \\\n  --log-opt max-size=10m --log-opt max-file=3 \\\n  --health-cmd=\"curl -f http://localhost/health || exit 1\" \\\n  --health-interval=30s \\\n  --health-retries=3 \\\n  myapp:1.0" },
    { type: "warning", content: "Jangan menggunakan --restart=always di container yang punya state penting (database). Gunakan unless-stopped — container tidak akan restart jika Anda sengaja stop manual. always akan restart container bahkan setelah docker stop." },
    { type: "info", content: "Resource limits mencegah satu container memonopoli CPU/memory host dan mengganggu container lain. Ini kritis di multi-tenant environment. --memory-reservation adalah soft limit (target), --memory adalah hard limit." },
  ], 17, 100),

  lab("Praktek: Production-Ready Container", "Restart policy, healthcheck, resource limits", [
    { id: "s1", instruction: "Jalankan container dengan restart policy", why: "Container auto-restart saat crash", hint: "docker run -d --name prod-test --restart unless-stopped alpine sleep 30", expectedOutput: "Container ID", explanation: "--restart unless-stopped: restart otomatis jika crash atau host reboot, tapi tidak jika docker stop manual.", validation: [ { type: "docker_container_running", command: "prod-test" }] },
    { id: "s2", instruction: "Force stop process utama dan lihat restart", why: "Simulasi crash", hint: "docker exec prod-test kill 1 2>/dev/null; sleep 2; docker ps --filter name=prod-test --format '{{.Status}}'", expectedOutput: "Status Up (restarted)", explanation: "Ketika PID 1 (sleep) mati, Docker otomatis merestart container. Status akan menunjukkan 'Up X seconds (restarted)'.", validation: [{ type: "command_history", command: "docker ps" }] },
    { id: "s3", instruction: "Jalankan container dengan resource limits", why: "Batasi penggunaan resource", hint: "docker run -d --name limited --memory=64m --cpus=0.25 alpine sh -c 'yes > /dev/null & sleep 30'", expectedOutput: "Container ID", explanation: "Container dibatasi 64MB RAM dan 25% CPU. 'yes' command akan terus memproduksi output, tapi resource tidak bisa melebihi limit.", validation: [ { type: "docker_container_running", command: "limited" }] },
    { id: "s4", instruction: "Cek memory usage container", why: "Verifikasi limit berfungsi", hint: "docker stats --no-stream limited", expectedOutput: "Memory ≤ 64MiB, CPU % terbatas", explanation: "docker stats menampilkan resource usage real-time. Memory tidak bisa melebihi 64MB walaupun container request lebih.", validation: [{ type: "command_history", command: "docker stats" }] },
    { id: "s5", instruction: "Jalankan container dengan healthcheck", why: "Docker monitor aplikasi sehat", hint: "docker run -d --name healthy-test --health-cmd='echo OK' --health-interval=5s alpine sleep 60", expectedOutput: "Container ID", explanation: "Healthcheck: setiap 5 detik Docker jalankan 'echo OK'. Jika exit code 0, container dianggap healthy.", validation: [ { type: "docker_container_running", command: "healthy-test" }] },
    { id: "s6", instruction: "Lihat status health container", why: "Verifikasi healthcheck", hint: "docker inspect --format='{{.State.Health.Status}}' healthy-test", expectedOutput: "healthy", explanation: "Docker menyimpan status health. Container bisa memiliki status: starting, healthy, unhealthy. Orchestrator seperti Swarm/K8s pakai ini untuk auto-restart.", validation: [{ type: "command_history", command: "docker inspect" }] },
    { id: "s7", instruction: "Test log rotation", why: "Cegah disk penuh oleh log", hint: "docker run -d --name loggy --log-opt max-size=1m --log-opt max-file=2 alpine sh -c 'while true; do echo \"log line $(date)\"; done' & sleep 3", expectedOutput: "Container berjalan", explanation: "Log rotation: max-size=1m (rotasi setiap 1MB), max-file=2 (simpan 2 file log lama). Tanpa ini, log bisa memenuhi disk dalam jam.", validation: [{ type: "command_history", command: "docker logs" }] },
    { id: "s8", instruction: "Bersihkan semua", why: "Housekeeping", hint: "docker stop prod-test limited healthy-test loggy && docker rm prod-test limited healthy-test loggy", expectedOutput: "Container names", explanation: "Bersihkan semua container testing. Di production, container ini akan berjalan terus dengan monitoring.", validation: [{ type: "command_history", command: "docker rm" }] },
  ], 18, 200),

  // ═══════════════════════════════════════════
  // PART 5: SECURITY & REGISTRY
  // ═══════════════════════════════════════════

  lesson("Docker Security", "Scanning, secrets, least privilege, rootless", [
    { type: "subtitle", content: "Ancaman dan Mitigasi" },
    { type: "text", content: "Container berbagi kernel dengan host. Jika attacker berhasil escape dari container, mereka punya akses ke host. Keamanan Docker adalah keamanan Linux — layered defense approach mencegah satu kerentanan menjadi keruntuhan total." },
    { type: "grid", content: [
      { title: "Image Vulnerabilities", desc: "Base image punya CVE. Selalu scan: docker scout, Trivy, Snyk, Grype.", icon: "🔍" },
      { title: "Container Escape", desc: "Jangan privileged! --cap-drop=ALL lalu add hanya yang perlu. Gunakan seccomp, AppArmor.", icon: "🔒" },
      { title: "Supply Chain", desc: "Verifikasi signature image (Docker Content Trust, Cosign). Hindari image unknown publisher.", icon: "📦" },
      { title: "Secrets Management", desc: "Jangan hardcode secrets di Dockerfile atau env. Gunakan Docker secrets atau external vault.", icon: "🗝️" },
      { title: "Network Security", desc: "Internal network untuk backend. UFW/iptables untuk firewall Docker di host.", icon: "🌐" },
      { title: "Rootless Docker", desc: "Docker daemon jalan sebagai user non-root. Meniadakan privilege escalation via daemon.", icon: "👤" },
    ]},
    { type: "code", content: "# Docker security checklist\n# 1. Scan image for CVEs\ndocker scout quickid nginx:alpine\n\n# 2. Run with minimal privileges\ndocker run \\\n  --security-opt=no-new-privileges:true \\\n  --cap-drop=ALL \\\n  --cap-add=NET_BIND_SERVICE \\\n  --read-only \\\n  --tmpfs /tmp \\\n  nginx:alpine\n\n# 3. Use non-root user\nFROM node:20-alpine\nRUN addgroup -S appgroup && adduser -S appuser -G appgroup\nUSER appuser\n\n# 4. Build-time secrets (BuildKit)\n# docker build --secret id=mysecret,src=secret.txt .\nRUN --mount=type=secret,id=mysecret cat /run/secrets/mysecret" },
    { type: "warning", content: "Jangan pernah membuild image dengan COPY file .env atau secret! Secret akan permanen ada di layer image dan bisa diekstrak siapa pun dengan akses ke image. Gunakan ARG untuk build-time values, atau BuildKit --secret." },
  ], 19, 100),

  lab("Praktek: Docker Security Scan", "Vulnerability scanning dan hardening", [
    { id: "s1", instruction: "Pull image lama dengan CVE terkenal", why: "Simulasi image vulnerable", hint: "docker pull node:14", expectedOutput: "Image pulled", explanation: "Node.js 14 sudah EOL dan punya banyak critical CVE. Di production, selalu gunakan versi yang masih didukung.", validation: [{ type: "docker_image", contains: "node:14" }] },
    { id: "s2", instruction: "Scan image dengan Docker Scout", why: "Deteksi kerentanan", hint: "docker scout quickview node:14 2>/dev/null || echo 'Scout not available - check installation'", expectedOutput: "CVE report atau fallback message", explanation: "Docker Scout menganalisis layer image dan membandingkan dengan database CVE. Menunjukkan package mana yang vulnerable dan severity.", validation: [{ type: "command_history", command: "docker scout" }] },
    { id: "s3", instruction: "Bandingkan dengan versi alpine terbaru", why: "Pilih base image yang lebih aman", hint: "docker pull node:22-alpine && docker scout quickview node:22-alpine 2>/dev/null || echo 'CVE count lebih rendah di image terbaru'", expectedOutput: "Lebih sedikit CVE", explanation: "Image alpine lebih kecil berarti attack surface lebih kecil. Node 22 lebih baru jadi lebih banyak CVE terpatch.", validation: [{ type: "command_history", command: "docker pull" }] },
    { id: "s4", instruction: "Jalankan container non-root", why: "Praktik keamanan fundamental", hint: "docker run -d --name nonroot --user 1000:1000 alpine sleep 30", expectedOutput: "Container ID", explanation: "--user 1000:1000 menjalankan container sebagai UID 1000, bukan root. Jika aplikasi di-exploit, attacker tidak punya akses root.", validation: [ { type: "docker_container_running", command: "nonroot" }] },
    { id: "s5", instruction: "Verifikasi user di dalam container", why: "Konfirmasi non-root", hint: "docker exec nonroot id", expectedOutput: "uid=1000 gid=1000", explanation: "id menunjukkan UID 1000 — bukan root (UID 0). Proses di dalam container tidak punya privilege untuk operasi sistem.", validation: [{ type: "command_history", command: "docker exec" }] },
    { id: "s6", instruction: "Coba drop capabilities dan test", why: "Batasi hak istimewa", hint: "docker run --rm --cap-drop=ALL alpine ping -c 1 8.8.8.8 2>&1 || echo 'Permission denied (expected)'", expectedOutput: "Permission denied (ping butuh NET_RAW)", explanation: "Dengan --cap-drop=ALL kita menghapus semua Linux capabilities, termasuk NET_RAW yang dibutuhkan ping. Prinsip least privilege: hanya beri capability yang diperlukan.", validation: [{ type: "command_history", command: "docker run" }] },
    { id: "s7", instruction: "Gunakan read-only rootfs", why: "Cegah modifikasi pada image", hint: "docker run --rm --read-only alpine touch /test.txt 2>&1 || echo 'Read-only filesystem (expected)'", expectedOutput: "Read-only file system error", explanation: "--read-only membuat container filesystem read-only. Container hanya bisa menulis ke tmpfs mount. Ini mencegah malware menulis file ke system.", validation: [{ type: "command_history", command: "docker run" }] },
    { id: "s8", instruction: "Bersihkan resource", why: "Housekeeping", hint: "docker stop nonroot && docker rm nonroot && docker rmi node:14 node:22-alpine 2>/dev/null; echo 'done'", expectedOutput: "done", explanation: "Bersihkan image lama. Di production, gunakan image terbaru dan scan rutin.", validation: [{ type: "command_history", command: "docker rmi" }] },
  ], 20, 200),

  lesson("Docker Registry & Image Distribution", "Docker Hub, private registry, harbor, image manifest", [
    { type: "subtitle", content: "Distribusi Image di Enterprise" },
    { type: "text", content: "Docker Hub adalah registry publik default. Di enterprise, perusahaan biasanya menjalankan private registry sendiri untuk keamanan, kecepatan, dan compliance. Setiap image diidentifikasi oleh reference: [registry-host:port/]repository:tag." },
    { type: "table", content: { headers: ["Registry", "Use Case", "Fitur"], rows: [
      ["Docker Hub", "Publik, prototyping", "Auto-build, webhooks, team organization"],
      ["GitHub Container Registry (ghcr.io)", "CI/CD terintegrasi GitHub", "Granular permissions, free untuk publik"],
      ["GitLab Container Registry", "Terintegrasi GitLab CI", "Built-in, private by default"],
      ["Harbor", "Enterprise, compliance", "Vulnerability scanning, replication, RBAC, immutable tags"],
      ["AWS ECR", "AWS ecosystem", "IAM integration, lifecycle policies, cross-region replication"],
      ["Self-hosted (registry:2)", "Minimal, air-gapped", "Simple Docker registry v2 API, TLS wajib"],
    ]}},
    { type: "code", content: "# Push ke Docker Hub\ndocker login\ndocker tag myapp:1.0 username/myapp:1.0\ndocker push username/myapp:1.0\n\n# Private registry\ndocker run -d -p 5000:5000 --name registry registry:2\ndocker tag myapp:1.0 localhost:5000/myapp:1.0\ndocker push localhost:5000/myapp:1.0\ndocker pull localhost:5000/myapp:1.0\n\n# Image reference format:\n# docker.io/library/nginx:alpine     → Docker Hub (implisit)\n# ghcr.io/org/repo:tag               → GitHub Packages\n# my-registry.company.com:5000/app:v1 → Custom" },
    { type: "info", content: "Image distribution menggunakan content-addressable storage. Setiap layer punya digest SHA256. Docker pull hanya mendownload layer yang belum ada di cache. Ini menghemat bandwidth — hanya delta yang di-download." },
  ], 21, 100),

  lab("Praktek: Private Registry", "Setup dan push image ke registry lokal", [
    { id: "s1", instruction: "Jalankan registry container lokal", why: "Registry adalah container juga!", hint: "docker run -d -p 5000:5000 --name registry registry:2", expectedOutput: "Container ID", explanation: "Registry:2 adalah image registry resmi. Tanpa konfigurasi tambahan, storage di /var/lib/registry di dalam container (ephemeral).", validation: [ { type: "docker_container_running", command: "registry" }] },
    { id: "s2", instruction: "Pull image alpine untuk testing", why: "Image yang akan di-push ke registry lokal", hint: "docker pull alpine", expectedOutput: "alpine pulled", explanation: "Alpine:3.20 (~7MB) adalah image minimal untuk testing push/pull.", validation: [{ type: "docker_image", contains: "alpine" }] },
    { id: "s3", instruction: "Tag image untuk private registry", why: "Reference format untuk registry lokal", hint: "docker tag alpine localhost:5000/devlab-alpine:v1", expectedOutput: "Tidak ada output (sukses)", explanation: "Tag image dengan prefix localhost:5000/ (registry host:port). Docker akan push ke registry tersebut, bukan Docker Hub.", validation: [{ type: "command_history", command: "docker tag" }] },
    { id: "s4", instruction: "Push image ke registry lokal", why: "Distribusi image ke registry sendiri", hint: "docker push localhost:5000/devlab-alpine:v1", expectedOutput: "Pushed, layer-by-layer", explanation: "Docker push mengirim layers ke registry. Layer yang sudah ada di registry tidak di-upload ulang. Hanya layer baru yang di-push.", validation: [{ type: "command_history", command: "docker push" }] },
    { id: "s5", instruction: "Hapus image lokal lalu pull dari registry", why: "Verifikasi image tersimpan di registry", hint: "docker rmi localhost:5000/devlab-alpine:v1 alpine && docker pull localhost:5000/devlab-alpine:v1", expectedOutput: "Pulled dari localhost:5000", explanation: "Setelah hapus image lokal, kita pull dari registry lokal. Jika berhasil, registry berfungsi dengan benar.", validation: [{ type: "command_history", command: "docker pull" }] },
    { id: "s6", instruction: "Cek registry API", why: "Verifikasi image via API", hint: "curl -s http://localhost:5000/v2/_catalog", expectedOutput: "JSON {\"repositories\":[\"devlab-alpine\"]}", explanation: "Registry exposes REST API v2. GET /v2/_catalog menampilkan semua repository. Berguna untuk automation dan monitoring.", validation: [{ type: "command_history", command: "curl" }] },
    { id: "s7", instruction: "Cek tags image", why: "List versi image di registry", hint: "curl -s http://localhost:5000/v2/devlab-alpine/tags/list", expectedOutput: 'JSON {"name":"devlab-alpine","tags":["v1"]}', explanation: "API registry juga menyediakan daftar tag per image. Berguna untuk CI/CD pipeline yang perlu mengecek versi terbaru.", validation: [{ type: "command_history", command: "curl" }] },
    { id: "s8", instruction: "Bersihkan resource", why: "Housekeeping", hint: "docker stop registry && docker rm registry && docker rmi localhost:5000/devlab-alpine:v1 alpine", expectedOutput: "done", explanation: "Registry container dihentikan. Di production, registry persisten dengan volume mount dan TLS.", validation: [{ type: "command_history", command: "docker rm" }] },
  ], 22, 200),

  quizSet("Kuis: Docker Security & Registry", "Security practices dan registry management", [
    { question: "Mengapa container sebaiknya dijalankan dengan USER non-root?", options: ["Mengurangi dampak jika container di-compromise", "Lebih cepat karena tanpa privilege check", "Menghemat memory", "Docker mewajibkan non-root"], correctIndex: 0, explanation: "Jika aplikasi di-container di-exploit, attacker mendapat akses sebagai user yang menjalankan proses. Non-root membatasi kerusakan." },
    { question: "Apa fungsi dari Docker Content Trust?", options: ["Menandatangani image untuk verifikasi publisher", "Mengenkripsi image saat transit", "Memvalidasi Dockerfile syntax", "Membatasi akses ke registry"], correctIndex: 0, explanation: "DCT (Notary) menggunakan signing keys untuk memastikan image benar-benar dari publisher yang terverifikasi, mencegah supply chain attack." },
    { question: "Bagaimana cara menjalankan container dengan filesystem read-only?", options: ["--read-only flag", "--immutable flag", "--no-write flag", "--safe-mode flag"], correctIndex: 0, explanation: "--read-only membuat filesystem container read-only. Container hanya bisa menulis ke tmpfs mount yang eksplisit." },
    { question: "Apa yang dimaksud 'image reference' localhost:5000/myapp:1.0?", options: ["Registry di host:port, repository:tag", "Path file lokal di host", "Docker Hub image dengan namespace", "Container name dan port"], correctIndex: 0, explanation: "Format [registry-host:port/]repository:tag. localhost:5000 = registry, myapp = repository, 1.0 = tag." },
    { question: "Mengapa private registry penting di enterprise?", options: ["Keamanan, kecepatan, compliance, air-gapped deployment", "Lebih murah dari public registry", "Tidak perlu internet", "Storage lebih besar"], correctIndex: 0, explanation: "Private registry memberikan kontrol: akses terbatas, scan vulnerability, tidak bergantung pada third-party, dan compliance regulatory." },
  ], 23, 200),

  // ═══════════════════════════════════════════
  // PART 6: FINAL EXAM
  // ═══════════════════════════════════════════

  exam("Ujian Akhir: Docker Mastery", "Ujian komprehensif Docker container", { questions: [
    { question: "Apa komponen Docker yang bertanggung jawab untuk mengelola container lifecycle?", options: ["containerd", "runc", "dockerd", "docker-proxy"], correctIndex: 0, explanation: "containerd mengelola siklus hidup container: create, start, stop, delete. runc adalah runtime level bawah yang benar-benar membuat container via cgroups/namespaces." },
    { question: "Bagaimana cara mengirim sinyal SIGTERM ke container sebelum shutdown?", options: ["Docker kirim SIGTERM otomatis saat docker stop", "Gunakan docker kill -s TERM", "Container handle sendiri via trap", "Tidak bisa — Docker kirim SIGKILL"], correctIndex: 0, explanation: "docker stop mengirim SIGTERM, menunggu grace period (default 10 detik), lalu SIGKILL. docker kill langsung SIGKILL tanpa grace period." },
    { question: "Apa keunggulan multi-stage build?", options: ["Ukuran image final lebih kecil", "Build lebih cepat", "Dockerfile lebih sederhana", "Security scanning otomatis"], correctIndex: 0, explanation: "Multi-stage memisahkan build environment (SDK, tools) dari runtime. Image final hanya berisi binary yang diperlukan, mengurangi ukuran drastis." },
    { question: "Dalam custom Docker network, bagaimana container A bisa mengakses container B?", options: ["Via hostname = container name", "Via IP yang statis", "Hanya bisa di bridge default", "Tidak bisa — perlu port mapping"], correctIndex: 0, explanation: "Custom network memiliki DNS built-in yang meresolve container name ke IP. Container A bisa akses container B via http://B:port." },
    { question: "Apa fungsi dari .dockerignore?", options: ["Mengurangi ukuran konteks build", "Mencegah container akses file tertentu", "Menandai file yang tidak boleh di-deploy", "Ignoring Dockerfile errors"], correctIndex: 0, explanation: ".dockerignore mengecualikan file dari konteks build yang dikirim ke Docker daemon. Mengurangi waktu build dan ukuran konteks." },
    { question: "Perintah mana yang benar untuk melihat layer dari sebuah image?", options: ["docker history image", "docker layers image", "docker inspect --layers image", "docker image layers image"], correctIndex: 0, explanation: "docker history menampilkan setiap layer, ukurannya, dan perintah yang membuatnya. Ini alat debugging penting untuk optimasi ukuran image." },
    { question: "Apa perbedaan utama antara volume Docker dan bind mount?", options: ["Volume dikelola Docker, bind mount di path host", "Volume lebih cepat dari bind mount", "Bind mount lebih aman dari volume", "Volume hanya untuk database"], correctIndex: 0, explanation: "Volume disimpan di /var/lib/docker/volumes/ dan dikelola sepenuhnya oleh Docker. Bind mount memetakan path host mana pun ke container." },
    { question: "Bagaimana cara membackup volume Docker?", options: ["Gunakan container temporer yang mount volume + host direktori", "docker volume backup", "Copy /var/lib/docker/volumes langsung", "Volume tidak bisa di-backup"], correctIndex: 0, explanation: "Buat container temporer (--rm) yang mount volume dan bind mount host path, lalu tar/rsync data antara keduanya." },
    { question: "Apa yang dimaksud dengan restart policy 'unless-stopped'?", options: ["Restart otomatis kecuali docker stop manual", "Restart selalu termasuk setelah docker stop", "Restart hanya jika container crash", "Restart saat host reboot saja"], correctIndex: 0, explanation: "unless-stopped: restart otomatis jika crash atau host reboot, tapi TIDAK jika Anda sengaja menjalankan docker stop. Berbeda dengan 'always' yang restart bahkan setelah docker stop." },
    { question: "Di level mana Docker container bisa di-expose ke jaringan eksternal?", options: ["Port mapping via -p atau ports di compose", "Container otomatis ter-expose", "Hanya bisa via reverse proxy", "Tidak bisa — container isolated"], correctIndex: 0, explanation: "Port mapping meneruskan port host ke port container. Tanpa ini, container hanya bisa diakses dari dalam Docker network." },
    { question: "Apa cara terbaik untuk memberikan secret ke container saat build?", options: ["BuildKit --secret flag", "ARG di Dockerfile", "COPY secret.txt", "Environment variable di compose"], correctIndex: 0, explanation: "BuildKit --secret memungkinkan penggunaan secret saat build tanpa menyimpannya di layer image. ARG dan COPY akan meninggalkan secret di image permanen." },
    { question: "Mengapa alpine sering direkomendasikan sebagai base image?", options: ["Ukuran kecil (~5MB), attack surface minimal", "Kompatibel dengan semua library", "Support enterprise", "License gratis"], correctIndex: 0, explanation: "Alpine menggunakan musl libc dan busybox, ukurannya ~5MB. Lebih sedikit package = lebih sedikit CVE. Namun hati-hati dengan native modules yang butuh glibc." },
    { question: "Apa fungsi 'docker compose down -v'?", options: ["Hapus container + network + volume", "Hanya stop container", "Hapus semua image", "Downgrade compose version"], correctIndex: 0, explanation: "docker compose down menghentikan dan menghapus container dan network. -v juga menghapus volume yang didefinisikan di compose file. Hati-hati: data di volume hilang." },
    { question: "Dalam arsitektur Docker, apa peran runc?", options: ["Membuat container sesuai OCI spec", "Menyediakan REST API", "Mengelola image layers", "Menyediakan network driver"], correctIndex: 0, explanation: "runc adalah implementasi OCI runtime spec. Ia menciptakan dan menjalankan container menggunakan Linux cgroups dan namespaces. Ini komponen paling 'dekat' dengan OS." },
    { question: "Bagaimana cara memastikan container database tidak restart saat maintenance?", options: ["docker pause container", "docker stop lalu --restart=no", "Tidak bisa dihindari", "Gunakan --restart=on-failure"], correctIndex: 0, explanation: "docker pause membekukan semua proses container (mengirim SIGSTOP). Ini mempertahankan state dan port mapping, tapi tidak ada proses berjalan. Untuk unpause, gunakan docker unpause." },
    { question: "Apa dampak dari --cap-drop=ALL --cap-add=NET_BIND_SERVICE?", options: ["Container bisa bind port <1024 tapi tanpa privilege lain", "Container bisa install package baru", "Container bisa akses device host", "Container bisa ping host lain"], correctIndex: 0, explanation: "--cap-drop=ALL menghapus semua Linux capabilities, lalu --cap-add=NET_BIND_SERVICE mengizinkan container bind ke port <1024. Prinsip least privilege." },
    { question: "Di Docker Compose, bagaimana cara menunggu database siap sebelum API start?", options: ["Healthcheck + depends_on condition: service_healthy", "depends_on saja sudah cukup", "Tidak bisa — harus manual", "Gunakan sleep di entrypoint"], correctIndex: 0, explanation: "depends_on hanya menunggu container start, bukan service siap. Kombinasikan dengan healthcheck di service db dan depends_on dengan condition: service_healthy." },
    { question: "Apa yang terjadi jika container OOM (Out of Memory)?", options: ["Docker kill container (OOMKilled)", "Container swap ke disk", "Hanya proses yang pakai memory di-kill", "Container pause dan resume"], correctIndex: 0, explanation: "Jika memory usage melebihi limit, kernel OOM killer menghentikan container. Status akan 'Exited (137)' atau inspect menunjukkan OOMKilled: true." },
    { question: "Bagaimana image disimpan di registry?", options: ["Layer sebagai blobs, manifest JSON untuk metadata", "File tar tunggal", "Direktori dengan file individual", "Database SQLite"], correctIndex: 0, explanation: "Registry menyimpan setiap layer sebagai blob content-addressable (SHA256 digest), dan manifest JSON yang mendeskripsikan hubungan layer. Ini memungkinkan sharing layer antar image." },
    { question: "Apa keuntungan menggunakan Docker BuildKit?", options: ["Concurrent build, better caching, --secret support", "Build lebih lambat tapi akurat", "Hanya untuk multi-stage", "Require Windows container"], correctIndex: 0, explanation: "BuildKit (DOCKER_BUILDKIT=1) memberikan concurrent build, better layer caching, inline cache, dan --secret untuk build-time secrets tanpa meninggalkan jejak di image." },
  ], steps: [
    { id: "exam-docker-1", instruction: "Buat file Dockerfile untuk Node.js web server. Gunakan FROM node:18-alpine, COPY seluruh file, jalankan 'npm install' lalu 'CMD [\"node\", \"server.js\"]'.", hint: "echo -e 'FROM node:18-alpine\\nWORKDIR /app\\nCOPY . .\\nRUN npm install\\nEXPOSE 3000\\nCMD [\"node\", \"server.js\"]' > Dockerfile", why: "Dockerfile adalah blueprint image. Multi-layer: base OS → copy → dependencies → expose port → start.", expectedOutput: "File Dockerfile berisi FROM node:18-alpine", explanation: "Setiap baris di Dockerfile membuat layer baru. Urutan penting: COPY setelah WORKDIR, npm install menggunakan layer caching." },
    { id: "exam-docker-2", instruction: "Bangun image dari Dockerfile Anda dengan tag 'myapp:latest'.", hint: "docker build -t myapp:latest .", why: "docker build membaca Dockerfile dan membuat image dengan tag yang bisa dirujuk.", expectedOutput: "Image myapp:latest berhasil di-build", explanation: "Tag image = repository:tag. Tag latest adalah default, tapi best practice menggunakan version tag." },
    { id: "exam-docker-3", instruction: "Jalankan container dari image myapp dengan port mapping host 3000 ke container 3000, beri nama 'myapp-container'.", hint: "docker run -d -p 3000:3000 --name myapp-container myapp:latest", why: "-d = detached (background), -p = port mapping host:container. Container berjalan di background.", expectedOutput: "Container myapp-container berjalan", explanation: "Port mapping: host_port:container_port. Tanpa -d, container akan menempel ke terminal. docker ps untuk lihat container jalan." },
    { id: "exam-docker-4", instruction: "Verifikasi container sedang berjalan dengan melihat log-nya.", hint: "docker logs myapp-container", why: "docker logs menampilkan stdout/stderr container. Berguna debugging.", expectedOutput: "Log container ditampilkan", explanation: "docker logs -f untuk follow (real-time). docker logs --tail 50 untuk 50 baris terakhir." },
    { id: "exam-docker-5", instruction: "Hentikan dan hapus container yang berjalan.", hint: "docker stop myapp-container && docker rm myapp-container", why: "docker stop mengirim SIGTERM, docker rm menghapus container setelah berhenti.", expectedOutput: "Container berhenti dan terhapus", explanation: "docker stop = graceful shutdown (SIGTERM). docker rm menghapus file system container. Gunakan docker container prune untuk hapus semua container yang sudah berhenti." },
  ] }, 24, 500, "intermediate"),
]

export default {
  title: "Docker Container",
  desc: "Fundamental containerization, Dockerfile, image management, networking, Compose, security, dan registry",
  order: 4,
  xpReward: 200,
  scenarios,
}
