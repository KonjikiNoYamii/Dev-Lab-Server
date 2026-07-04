import { S, lesson, lab, quiz, quizSet, exam } from "../../helpers"

const scenarios: S[] = [

  // ═══════════════════════════════════════════
  // PART 1: ADVANCED DOCKERFILES
  // ═══════════════════════════════════════════

  lesson("Image Optimization Strategies", "Multi-stage, distroless, alpine, layer caching", [
    { type: "subtitle", content: "Mengapa Ukuran Image Penting?" },
    { type: "text", content: "Image besar = pull lambat (terutama di CI/CD), storage mahal di registry, lebih banyak CVE karena surface area lebih besar. Optimasi image adalah investasi yang membayar setiap deploy." },
    { type: "table", content: { headers: ["Strategi", "Image Size", "Keuntungan"], rows: [
      ["Ubuntu full", "~700MB (node:18)", "Lebih familiar, kompatibilitas tinggi"],
      ["Alpine", "~120MB (node:18-alpine)", "Ringan, kecil, aman"],
      ["Multi-stage", "~150MB (runtime only)", "Tool build tidak masuk final image"],
      ["Distroless", "~40MB (distroless)", "Minimal — tanpa shell, package manager"],
      ["Scratch", "~5-15MB (Go binary)", "Hanya binary — untuk compiled language"],
    ]}},
    { type: "code", content: "# Contoh multi-stage: Go\nFROM golang:1.22 AS builder\nWORKDIR /app\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /app/server .\n\nFROM scratch\nCOPY --from=builder /app/server /server\nEXPOSE 8080\nCMD [\"/server\"]\n\n# Final image: ~15MB (hanya binary + ca-certificates)" },
    { type: "code", content: "# Layer caching optimization\nFROM node:20-alpine\nWORKDIR /app\n\n# 1. Copy hanya package.json (jarang berubah)\nCOPY package*.json ./\n# 2. Install dependencies (cached jika package.json tidak berubah)\nRUN npm ci --only=production\n# 3. Copy source code (sering berubah)\nCOPY . .\n# 4. Build\nRUN npm run build\n\n# Urutan penting: yang jarang berubah di atas" },
    { type: "info", content: "Gunakan docker build --cache-from untuk memanfaatkan cache dari build sebelumnya, terutama di CI/CD. Setiap instruksi RUN, COPY, ADD membuat layer baru. Gabungkan RUN commands dengan && untuk mengurangi jumlah layer." },
  ], 1, 100),

  lab("Praktek: Multi-stage Build", "Build Go app dengan multi-stage, bandingkan ukuran", [
    { id: "s1", instruction: "Buat aplikasi Go sederhana", why: "Aplikasi minimal untuk multi-stage build", hint: "mkdir -p ~/multistage && cat > ~/multistage/main.go << 'EOF'\npackage main\nimport \"fmt\"\nfunc main() { fmt.Println(\"DevLab Multi-stage\") }\nEOF", expectedOutput: "main.go terbuat", explanation: "Aplikasi Go minimal. CGO_ENABLED=0 menghasilkan binary statis tanpa libc.", validation: [{ type: "file_exists", path: "/root/multistage/main.go" }] },
    { id: "s2", instruction: "Buat Dockerfile multi-stage", why: "Pisahkan build dan runtime", hint: "cat > ~/multistage/Dockerfile << 'EOF'\n# Stage 1: builder\nFROM golang:1.22-alpine AS builder\nWORKDIR /app\nCOPY main.go .\nRUN go mod init myapp && go mod tidy\nRUN CGO_ENABLED=0 go build -o /app/server .\n\n# Stage 2: minimal runtime\nFROM alpine:3.19\nRUN apk add --no-cache ca-certificates\nCOPY --from=builder /app/server /server\nCMD [\"/server\"]\nEOF", expectedOutput: "Dockerfile terisi", explanation: "Stage 1 (builder): meng-compile Go. Stage 2 (alpine): hanya binary + ca-certificates.", validation: [{ type: "file_contains", path: "/root/multistage/Dockerfile", contains: "--from=builder" }] },
    { id: "s3", instruction: "Build image dan cek ukuran", why: "Lihat hasil optimasi", hint: "docker build -t multistage-app ~/multistage && docker images multistage-app", expectedOutput: "Image dengan ukuran ~20MB (bukan ~800MB golang image)", explanation: "Image final hanya binary Go + alpine. Bandingkan dengan golang:1.22-alpine (~300MB). Penghematan drastis!", validation: [{ type: "command_history", command: "docker build" }] },
    { id: "s4", instruction: "Bandingkan dengan single-stage", why: "Lihat perbedaan tanpa multi-stage", hint: "cat > ~/multistage/Dockerfile.single << 'EOF'\nFROM golang:1.22-alpine\nWORKDIR /app\nCOPY main.go .\nRUN go mod init myapp && go mod tidy && go build -o /server .\nCMD [\"/server\"]\nEOF\ndocker build -t single-stage -f ~/multistage/Dockerfile.single ~/multistage && docker images single-stage", expectedOutput: "Image ukuran ~300MB — 15x lebih besar!", explanation: "Single-stage: image berisi Go SDK + dependencies. Multi-stage: hanya binary. Ini perbedaan signifikan untuk pull time dan storage.", validation: [{ type: "command_history", command: "docker build" }] },
    { id: "s5", instruction: "Uji coba image berfungsi", why: "Verifikasi aplikasi jalan", hint: "docker run --rm multistage-app", expectedOutput: "DevLab Multi-stage", explanation: "Aplikasi berjalan normal meski image 15x lebih kecil. Ini bukti multi-stage efektif tanpa mengorbankan fungsionalitas.", validation: [{ type: "command_history", command: "docker run" }] },
  ], 2, 200),

  lesson("Docker BuildKit & Caching", "BuildKit, cache mounts, SSH mounts, secrets", [
    { type: "subtitle", content: "Build yang Lebih Cepat dan Aman" },
    { type: "text", content: "BuildKit adalah backend build modern untuk Docker (DOCKER_BUILDKIT=1). Fitur unggulannya: concurrent build, cache mounts, SSH mounts, secret mounts, dan output format yang lebih baik. BuildKit default sejak Docker v23." },
    { type: "code", content: "# Mengaktifkan BuildKit\nexport DOCKER_BUILDKIT=1\n# atau edit /etc/docker/daemon.json: { \"features\": { \"buildkit\": true } }\n\n# Cache mount — npm cache persist antar build\nRUN --mount=type=cache,target=/root/.npm \\\n    npm ci --only=production\n\n# Cache mount untuk apt\nRUN --mount=type=cache,target=/var/cache/apt \\\n    apt-get update && apt-get install -y packages" },
    { type: "code", content: "# Secret mount — tanpa meninggalkan jejak di image\nRUN --mount=type=secret,id=api_key \\\n    curl -H \"Authorization: Bearer $(cat /run/secrets/api_key)\" ...\n# Build: docker build --secret id=api_key,src=./secret.txt .\n\n# SSH mount — akses private repo tanpa SSH key di image\nRUN --mount=type=ssh \\\n    git clone git@github.com:org/private-repo.git\n# Build: docker build --ssh default ." },
    { type: "info", content: "Cache mount menyimpan data di host antara build. Build kedua akan jauh lebih cepat. Secret mount membuat token/API key tersedia saat build tanpa meninggalkan jejak di layer image. Sangat berguna untuk private package registry." },
  ], 3, 100),

  lab("Praktek: BuildKit Optimization", "Cache mount, concurrent build, build time comparison", [
    { id: "s1", instruction: "Buat Node.js app dengan dependencies", why: "Aplikasi dengan npm install lambat", hint: "mkdir -p ~/buildkit-lab && cat > ~/buildkit-lab/package.json << 'EOF'\n{\"name\":\"buildkit-test\",\"dependencies\":{\"express\":\"4\"}}\nEOF\necho 'console.log(\"BuildKit lab\")' > ~/buildkit-lab/index.js", expectedOutput: "package.json dan index.js terbuat", explanation: "Aplikasi Express sederhana. npm install express akan jadi bottleneck yang bisa di-cache.", validation: [{ type: "file_exists", path: "/root/buildkit-lab/package.json" }] },
    { id: "s2", instruction: "Buat Dockerfile dengan cache mount", why: "Gunakan BuildKit cache mount", hint: "cat > ~/buildkit-lab/Dockerfile << 'EOF'\nFROM node:20-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN --mount=type=cache,target=/root/.npm \\\n    npm ci --only=production\nCOPY . .\nCMD [\"node\", \"index.js\"]\nEOF", expectedOutput: "Dockerfile terbuat", explanation: "--mount=type=cache menyimpan /root/.npm di host. Build kedua: npm packages dari cache, bukan download ulang.", validation: [{ type: "file_exists", path: "/root/buildkit-lab/Dockerfile" }] },
    { id: "s3", instruction: "Build dengan BuildKit", why: "Build pertama — akan download packages", hint: "DOCKER_BUILDKIT=1 docker build -t buildkit-app ~/buildkit-lab", expectedOutput: "Build dengan output berbeda dari classic builder", explanation: "BuildKit menampilkan progress per stage. Lihat perbedaan output dengan build tanpa DOCKER_BUILDKIT=1.", validation: [{ type: "command_history", command: "DOCKER_BUILDKIT=1" }] },
    { id: "s4", instruction: "Build kedua — dari cache", why: "Build kedua harus jauh lebih cepat", hint: "time DOCKER_BUILDKIT=1 docker build -t buildkit-app ~/buildkit-lab 2>&1 | grep -E 'real|CACHED'", expectedOutput: "Build selesai dalam detik (cache hit)", explanation: "Karena package.json tidak berubah, npm ci dari cache. Build kedua dalam detik vs menit. Ini dampak besar di CI/CD.", validation: [{ type: "command_history", command: "CACHED" }] },
    { id: "s5", instruction: "Bersihkan", why: "Housekeeping", hint: "docker rmi buildkit-app multistage-app single-stage 2>/dev/null; rm -rf ~/multistage ~/buildkit-lab; echo 'Cleaned'", expectedOutput: "Cleaned", explanation: "Hapus image lab untuk menghemat disk space.", validation: [{ type: "command_history", command: "docker rmi" }] },
  ], 4, 200),

  // ═══════════════════════════════════════════
  // PART 2: SECURITY
  // ═══════════════════════════════════════════

  lesson("Container Security Deep Dive", "Image scanning, supply chain, multistage security", [
    { type: "subtitle", content: "Ancaman Keamanan Container" },
    { type: "text", content: "Container bukan VM — mereka berbagi kernel dengan host. Jika container bisa escape, host terancam. Ancaman utama: image with CVE, supply chain attack (base image compromised), container escape via kernel exploit, dan secret leakage." },
    { type: "table", content: { headers: ["Ancaman", "Dampak", "Mitigasi"], rows: [
      ["CVE di base image", "Remote code execution", "Gunakan image resmi, scan dengan Trivy/Snyk"],
      ["Supply chain attack", "Malware di image populer", "Verify signature, pinned digest, image policy"],
      ["Container escape", "Akses ke host", "Non-root user, seccomp, AppArmor, drop capabilities"],
      ["Secret leakage", "Credentials terekspos", "BuildKit secrets, docker secret, jangan hardcode"],
      ["Privilege escalation", "User jadi root di container", "USER directive di Dockerfile, --security-opt"],
    ]}},
    { type: "code", content: "# Docker Bench Security — audit otomatis\ndocker run --rm --net host --pid host \\\n  --cap-add audit_control \\\n  -v /var/lib:/var/lib \\\n  -v /var/run/docker.sock:/var/run/docker.sock \\\n  -v /etc:/etc \\\n  docker/docker-bench-security" },
    { type: "warning", content: "Jangan pernah menjalankan container sebagai root! Selalu buat user di Dockerfile: RUN adduser -D appuser && USER appuser. Di Kubernetes, konfigurasi Pod Security Context untuk enforce aturan." },
  ], 5, 100),

  lab("Praktek: Image Scanning & Vulnerability", "Scan image dengan Trivy, fix CVE", [
    { id: "s1", instruction: "Install Trivy scanner", why: "Tool scanning CVE", hint: "docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image --download-db-only 2>/dev/null; echo 'Trivy ready'", expectedOutput: "Trivy database ter-download", explanation: "Trivy adalah vulnerability scanner untuk container images. Bisa scan OS packages dan language-specific dependencies.", validation: [{ type: "command_history", command: "trivy" }] },
    { id: "s2", instruction: "Scan image nginx:latest", why: "Cari CVE di image populer", hint: "docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image --severity CRITICAL,HIGH nginx:latest 2>/dev/null | head -30", expectedOutput: "Daftar CVE critical dan high", explanation: "Trivy memindai image dan mencocokkan package dengan database CVE. Image populer pun biasanya punya beberapa CVE high/critical.", validation: [{ type: "command_history", command: "trivy" }] },
    { id: "s3", instruction: "Buat Dockerfile yang aman", why: "Best practice keamanan", hint: "cat > ~/Dockerfile.secure << 'EOF'\nFROM node:20-alpine\nRUN addgroup -S appgroup && adduser -S appuser -G appgroup\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --only=production\nCOPY . .\nUSER appuser\nEXPOSE 3000\nHEALTHCHECK --interval=30s --timeout=3s \\\n  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1\nCMD [\"node\", \"server.js\"]\nEOF", expectedOutput: "Dockerfile aman terbuat", explanation: "Non-root user, healthcheck, production-only dependencies. HEALTHCHECK memberi tahu Docker status container.", validation: [{ type: "file_contains", path: "/root/Dockerfile.secure", contains: "USER appuser" }] },
    { id: "s4", instruction: "Build image dengan pinned base image", why: "Gunakan digest untuk reproducibility", hint: "docker pull node:20-alpine@sha256:$(docker inspect --format='{{index .RepoDigests 0}}' node:20-alpine 2>/dev/null | cut -d@ -f2) 2>/dev/null; docker build -t secure-app -f ~/Dockerfile.secure . 2>&1 | tail -5", expectedOutput: "Image terbuild", explanation: "Pinned digest = image tidak berubah meski tag yang sama di-update. Mencegah supply chain attack via tag update.", validation: [{ type: "command_history", command: "docker build" }] },
    { id: "s5", instruction: "Scan image yang sudah di-build", why: "Verifikasi tidak ada CVE", hint: "docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image --severity CRITICAL secure-app 2>/dev/null | grep -E 'Total|CRITICAL|HIGH' | head -10", expectedOutput: "Jumlah CVE (idealnya 0 critical)", explanation: "Alpine + production-only deps = minim CVE. Bandingkan dengan nginx:latest (lebih banyak CVE karena lebih kompleks).", validation: [{ type: "command_history", command: "trivy" }] },
  ], 6, 200),

  lesson("Runtime Security", "Seccomp, AppArmor, Capabilities, Read-only FS", [
    { type: "subtitle", content: "Membatasi Container Saat Jalan" },
    { type: "text", content: "Runtime security membatasi apa yang bisa dilakukan container setelah berjalan. Tujuan: container hanya punya akses minimal yang dibutuhkan — prinsip least privilege." },
    { type: "grid", content: [
      { title: "Capabilities", desc: "Root privilege yang diizinkan. Drop ALL lalu tambah yang perlu: NET_BIND_SERVICE, CHOWN, DAC_OVERRIDE.", icon: "🔑" },
      { title: "Seccomp", desc: "System call filter. Blokir syscall berbahaya (mount, reboot, ptrace). Docker punya default seccomp profile.", icon: "🧱" },
      { title: "AppArmor/SELinux", desc: "Mandatory Access Control — batasi file, network, capability. Profil default: docker-default.", icon: "🛡️" },
      { title: "Read-only FS", desc: "--read-only: container tidak bisa menulis ke filesystem. Wajib untuk production. Gunakan --tmpfs untuk /tmp.", icon: "🔒" },
    ]},
    { type: "code", content: "# Produksi: security flags lengkap\ndocker run -d \\\n  --name app \\\n  --restart unless-stopped \\\n  --memory=256m --cpus=0.5 \\\n  --security-opt=no-new-privileges:true \\\n  --cap-drop=ALL --cap-add=NET_BIND_SERVICE \\\n  --read-only \\\n  --tmpfs /tmp:rw,noexec,nosuid,size=64m \\\n  --log-opt max-size=10m --log-opt max-file=3 \\\n  myapp:1.0" },
    { type: "warning", content: "--privileged memberi akses penuh ke host. JANGAN gunakan di production. Plugin Docker yang butuh akses kernel bisa menggunakan --device atau --cap-add spesifik, bukan --privileged." },
  ], 7, 100),

  lab("Praktek: Secure Container Runtime", "Capabilities, read-only, seccomp, user namespace", [
    { id: "s1", instruction: "Coba container dengan --privileged (danger)", why: "Lihat risiko privileged mode", hint: "docker run --rm --privileged alpine sh -c 'cat /proc/1/cmdline && echo \" — bisa lihat proses host!\"'", expectedOutput: "Access ke proses host", explanation: "Container privileged punya akses ke semua device host, kernel parameters, dan bisa mounting filesystem host. Ini sangat berbahaya.", validation: [{ type: "command_history", command: "--privileged" }] },
    { id: "s2", instruction: "Jalankan container dengan minimal capabilities", why: "Prinsip least privilege", hint: "docker run --rm --cap-drop=ALL --cap-add=CHOWN alpine sh -c 'chown 1000:1000 /tmp && echo \"CHOWN works\"'", expectedOutput: "CHOWN works", explanation: "Hanya capability CHOWN yang diizinkan. Semua capability lain di-drop. Container tidak bisa melakukan operasi lain seperti mount, reboot, dll.", validation: [{ type: "command_history", command: "--cap-drop" }] },
    { id: "s3", instruction: "Coba operasi yang tidak diizinkan", why: "Bukti capability restriction", hint: "docker run --rm --cap-drop=ALL alpine sh -c 'mount -t tmpfs tmpfs /mnt 2>&1 || echo \"Mount blocked — selamat!\"'", expectedOutput: "Mount: Operation not permitted", explanation: "Dengan --cap-drop=ALL, operasi mount (butuh SYS_ADMIN) ditolak. Inilah yang diinginkan — container tidak bisa mengakses kernel.", validation: [{ type: "command_history", command: "mount" }] },
    { id: "s4", instruction: "Jalankan container read-only", why: "Cegah penulisan ke filesystem", hint: "docker run --rm --read-only alpine sh -c 'touch /test.txt 2>&1 || echo \"Read-only filesystem confirmed\"'", expectedOutput: "Read-only file system", explanation: "--read-only membuat filesystem container immutable. Cocok untuk production. Gunakan --tmpfs /tmp untuk direktori yang perlu writable.", validation: [{ type: "command_history", command: "--read-only" }] },
    { id: "s5", instruction: "Buat container dengan tmpfs untuk /tmp", why: "Writable /tmp tanpa membahayakan", hint: "docker run --rm --read-only --tmpfs /tmp:rw,noexec,nosuid,size=32m alpine sh -c 'touch /tmp/test.txt && echo \"Write to /tmp ok\" || echo \"fail\"'", expectedOutput: "Write to /tmp ok", explanation: "--tmpfs membuat filesystem sementara di memory. size=32m membatasi ukuran. noexec = tidak bisa execute binary dari /tmp.", validation: [{ type: "command_history", command: "--tmpfs" }] },
    { id: "s6", instruction: "Verifikasi container non-root", why: "Pastikan tidak berjalan sebagai root", hint: "docker run --rm alpine whoami", expectedOutput: "root", explanation: "Alpine default: root. Untuk non-root: RUN adduser -D appuser && USER appuser di Dockerfile. Selalu buat user sendiri.", validation: [{ type: "command_history", command: "whoami" }] },
  ], 8, 200),

  // ═══════════════════════════════════════════
  // PART 3: ADVANCED OPERATIONS
  // ═══════════════════════════════════════════

  lesson("Docker Debugging & Troubleshooting", "Container logs, exec, inspect, events, stats", [
    { type: "subtitle", content: "Sistematika Debug Container" },
    { type: "text", content: "Container yang bermasalah butuh pendekatan sistematis. Mulai dari log → inspect → exec → events. Jangan restart dulu sebelum investigasi — Anda kehilangan bukti." },
    { type: "grid", content: [
      { title: "docker logs", desc: "Stdout/stderr container. -f: follow, --tail: N baris terakhir, --since: filter waktu.", icon: "📝" },
      { title: "docker inspect", desc: "JSON detail container: mount, network, config, state, health.", icon: "🔍" },
      { title: "docker exec", desc: "Masuk ke container: cek proses, file, network internal.", icon: "💻" },
      { title: "docker events", desc: "Stream event real-time: container start, stop, die, health status.", icon: "📡" },
      { title: "docker stats", desc: "Live resource usage: CPU, memory, network, disk per container.", icon: "📊" },
      { title: "docker top", desc: "Proses berjalan di container — mirip ps di host.", icon: "📋" },
    ]},
    { type: "code", content: "# Workflow debug\n# 1. Cek status\ndocker ps -a | grep <container>\n\n# 2. Log\ndocker logs --tail=50 --timestamps <container>\n\n# 3. Inspect untuk detil JSON\ndocker inspect <container> | jq '.[0].State'\n\n# 4. Cek proses\ndocker top <container>\n\n# 5. Masuk (jika masih jalan)\ndocker exec -it <container> sh\n\n# 6. Resource\ndocker stats --no-stream <container>\n\n# 7. Event (untuk container yang crash)\ndocker events --since 5m | grep <container>" },
    { type: "info", content: "Container yang exit cepat (CrashLoopBackOff) sulit di-debug karena mati sebelum Anda bisa exec. Solusi: docker run --entrypoint sh image — jalankan shell dulu, lalu execute aplikasi manual untuk lihat errornya." },
  ], 9, 100),

  lab("Praktek: Debug Container", "Simulasi error, diagnostik, recovery", [
    { id: "s1", instruction: "Jalankan container yang langsung crash", why: "Simulasi aplikasi error saat startup", hint: "docker run -d --name crash-app alpine sh -c 'echo \"Starting...\" && sleep 2 && exit 1'", expectedOutput: "Container ID", explanation: "Container akan jalan 2 detik lalu exit(1). Ini simulasi aplikasi yang crash saat startup.", validation: [{ type: "command_history", command: "docker run" }] },
    { id: "s2", instruction: "Cek status dan log container", why: "Diagnosa penyebab crash", hint: "docker ps -a --filter name=crash-app && echo '---LOGS---' && docker logs crash-app", expectedOutput: "Status Exited (1) dan log 'Starting...'", explanation: "Status Exited (1) + log 'Starting...' menunjukkan aplikasi crash setelah startup. Log adalah langkah pertama debug.", validation: [{ type: "command_history", command: "docker ps -a" }] },
    { id: "s3", instruction: "Inspect container untuk detail config", why: "Cek mount, env, restart policy", hint: "docker inspect crash-app | python3 -c 'import sys,json; d=json.load(sys.stdin); print(\"Restart:\", d[0][\"HostConfig\"][\"RestartPolicy\"][\"Name\"], \"\\nExitCode:\", d[0][\"State\"][\"ExitCode\"], \"\\nError:\", d[0][\"State\"][\"Error\"])'", expectedOutput: "RestartPolicy: no, ExitCode: 1, Error: (kosong)", explanation: "docker inspect memberikan detail lengkap. ExitCode 1 = error. RestartPolicy=no berarti tidak restart otomatis.", validation: [{ type: "command_history", command: "docker inspect" }] },
    { id: "s4", instruction: "Jalankan container dengan --entrypoint untuk debug", why: "Override entrypoint untuk investigasi", hint: 'docker run --rm -it --entrypoint sh alpine -c \'echo "Debug shell aktif"; ls -la /; echo "---"; id\'', expectedOutput: "Shell debug dengan ls dan id", explanation: "--entrypoint sh mengubah perintah startup menjadi shell. Berguna untuk memeriksa filesystem, environment, dan dependencies tanpa menjalankan aplikasi.", validation: [{ type: "command_history", command: "--entrypoint" }] },
    { id: "s5", instruction: "Monitor resource container yang berjalan", why: "Identifikasi memory leak atau CPU spike", hint: 'docker run -d --name stress-test alpine sh -c \'while true; do echo "work"; done\' && sleep 2 && docker stats --no-stream stress-test', expectedOutput: "CPU usage tinggi karena infinite loop", explanation: "Container dengan infinite loop akan memakan CPU 100%. docker stats menampilkan CPU dan memory usage real-time.", validation: [{ type: "command_history", command: "docker stats" }] },
    { id: "s6", instruction: "Cek proses di container", why: "Identifikasi proses berjalan", hint: "docker top stress-test", expectedOutput: "PID, PPID, CMD — proses sh + echo", explanation: "docker top = ps di dalam container. Berguna untuk melihat proses apa yang berjalan tanpa exec ke container.", validation: [{ type: "command_history", command: "docker top" }] },
    { id: "s7", instruction: "Bersihkan resource", why: "Housekeeping", hint: "docker rm -f crash-app stress-test 2>/dev/null; echo 'Cleaned'", expectedOutput: "Cleaned", explanation: "Hapus container lab untuk menghemat resource.", validation: [{ type: "command_history", command: "docker rm" }] },
  ], 10, 200),

  lesson("Docker Performance Tuning", "Resource limits, logging, storage driver, network perf", [
    { type: "subtitle", content: "Container yang Efisien dan Cepat" },
    { type: "text", content: "Container yang tidak di-tune bisa menghabiskan resource host. Setiap container harus punya limit CPU dan memory. Selain itu, storage driver, logging driver, dan network driver juga mempengaruhi performa." },
    { type: "table", content: { headers: ["Aspek", "Konfigurasi", "Dampak"], rows: [
      ["CPU limit", "--cpus=0.5 --cpuset-cpus=0-1", "Mencegah 1 container mengambil semua CPU"],
      ["Memory limit", "--memory=256m --memory-reservation=128m", "Cegah OOM, --memory-reservation untuk soft limit"],
      ["Storage driver", "overlay2 (default, recommended)", "Performances terbaik, support copy-on-write"],
      ["Log driver", "--log-opt max-size=10m --log-opt max-file=3", "Cegah disk penuh oleh log — rotated otomatis"],
      ["Network", "--network host (jika perlu latency rendah)", "Hilangkan overhead NAT, tapi port conflict risk"],
    ]}},
    { type: "code", content: "# Container production: resource limits lengkap\ndocker run -d \\\n  --name api \\\n  --memory=512m --memory-reservation=256m \\\n  --memory-swap=768m \\\n  --cpus=1.5 \\\n  --pids-limit=100 \\\n  --restart=unless-stopped \\\n  --log-opt max-size=10m --log-opt max-file=3 \\\n  --ulimit nofile=1024:2048 \\\n  myapi:1.0" },
    { type: "info", content: "OOM (Out of Memory) adalah penyebab utama container crash. Selalu set memory limit dan monitor dengan docker stats. Gunakan --memory-reservation sebagai soft limit — container bisa burst hingga --memory tapi biasanya di reservation." },
  ], 11, 100),

  lab("Praktek: Resource Optimization", "Set limits, monitor, stress test", [
    { id: "s1", instruction: "Jalankan container dengan memory limit", why: "Batasi penggunaan memory", hint: "docker run -d --name mem-limited --memory=64m alpine sh -c 'while true; do echo \"ok\"; done'", expectedOutput: "Container running dengan max 64MB", explanation: "Container tidak bisa memakai lebih dari 64MB RAM. Jika mencapai limit, container akan OOM killed.", validation: [{ type: "command_history", command: "docker run" }] },
    { id: "s2", instruction: "Cek memory limit di inspect", why: "Verifikasi limit teraplikasi", hint: "docker inspect mem-limited | python3 -c 'import sys,json; d=json.load(sys.stdin); print(\"Memory:\", d[0][\"HostConfig\"][\"Memory\"])'", expectedOutput: "Memory: 67108864 (64MB dalam bytes)", explanation: "Limit tersimpan di HostConfig.Memory. Nilai dalam bytes. 64 * 1024 * 1024 = 67108864.", validation: [{ type: "command_history", command: "docker inspect" }] },
    { id: "s3", instruction: "Stress test CPU dan monitor", why: "Lihat efek CPU limit", hint: "docker run -d --name cpu-limited --cpus=0.5 alpine sh -c 'while true; do :; done' && sleep 3 && docker stats --no-stream cpu-limited", expectedOutput: "CPU % ~50% (0.5 core dari 1 core)", explanation: "--cpus=0.5 membatasi container hanya memakai 50% 1 CPU core. docker stats menampilkan CPU% yang terbatas.", validation: [{ type: "command_history", command: "docker stats" }] },
    { id: "s4", instruction: "Bandingkan dengan tanpa CPU limit", why: "Lihat perbedaan performa", hint: "docker run -d --name cpu-unlimited alpine sh -c 'while true; do :; done' && sleep 3 && docker stats --no-stream cpu-unlimited", expectedOutput: "CPU % ~100% (full 1 core)", explanation: "Tanpa limit, container bisa memakai 100% CPU. Jika ada container lain, mereka berebut resource.", validation: [{ type: "command_history", command: "docker stats" }] },
    { id: "s5", instruction: "Test OOM dengan memory stress", why: "Lihat apa yang terjadi saat OOM", hint: "docker run --rm --memory=32m alpine sh -c 'x=\"\"; while true; do x=\"$x $(head -c 1M /dev/urandom)\"; done' 2>&1 | head -5; echo 'Container OOM killed'", expectedOutput: "Killed atau exit code 137 (SIGKILL)", explanation: "Container mencoba memakai >32MB → kernel OOM killer → container mati. docker ps -a untuk lihat status Exited (137).", validation: [{ type: "command_history", command: "Killed" }] },
    { id: "s6", instruction: "Bersihkan resource", why: "Housekeeping", hint: "docker rm -f mem-limited cpu-limited cpu-unlimited 2>/dev/null; echo 'Cleaned'", expectedOutput: "Cleaned", explanation: "Bersihkan semua container lab.", validation: [{ type: "command_history", command: "docker rm" }] },
  ], 12, 200),

  // ═══════════════════════════════════════════
  // PART 4: PRODUCTION & EXAM
  // ═══════════════════════════════════════════

  lesson("Docker in Production", "Orchestration, logging, monitoring, backup", [
    { type: "subtitle", content: "Dari Development ke Production" },
    { type: "text", content: "Menjalankan container di production membutuhkan lebih dari sekadar docker run. Orchestration (Kubernetes, Docker Swarm), centralized logging, monitoring, dan backup strategy adalah fondasi production-grade." },
    { type: "grid", content: [
      { title: "Orchestration", desc: "Kubernetes adalah standard. Atau Docker Swarm untuk yang lebih sederhana. Multi-node cluster, service discovery, load balancing.", icon: "🔄" },
      { title: "Logging", desc: "Jangan docker logs di production! Gunakan centralized logging: Loki, ELK, fluentd. Set log driver ke journald atau syslog.", icon: "📝" },
      { title: "Monitoring", desc: "cAdvisor, Prometheus, Grafana. Metric: CPU, memory, disk, network per container. Alert jika ada anomaly.", icon: "📊" },
      { title: "Backup", desc: "Volume backup: rsync, restic, Velero. Backup database dari dalam container. Test restore secara berkala!", icon: "💾" },
    ]},
    { type: "code", content: "# Production docker-compose.yml\nversion: '3.8'\nservices:\n  app:\n    build: .\n    restart: unless-stopped\n    deploy:\n      resources:\n        limits:\n          memory: 256m\n          cpus: '0.5'\n    logging:\n      driver: \"json-file\"\n      options:\n        max-size: \"10m\"\n        max-file: \"3\"\n    healthcheck:\n      test: [\"CMD\", \"curl\", \"-f\", \"http://localhost/health\"]\n      interval: 30s\n      timeout: 5s\n      retries: 3\n    security_opt:\n      - no-new-privileges:true\n    cap_drop:\n      - ALL\n    cap_add:\n      - NET_BIND_SERVICE\n    read_only: true\n    tmpfs:\n      - /tmp:size=64m" },
    { type: "warning", content: "Jangan gunakan ':latest' di production! Selalu pinned version atau digest. ':latest' bisa berubah kapan saja tanpa notice dan menyebabkan deploy yang tidak terduga." },
  ], 13, 100),

  quiz("Kuis: Docker Advanced", "Uji pemahaman Docker lanjutan", [
    { question: "Kelemahan utama menggunakan Alpine sebagai base image?", options: ["Menggunakan musl libc — tidak selalu kompatibel dengan native modules", "Lebih berat dari Debian", "Tidak aman untuk production", "Tidak support multi-stage"], correctIndex: 0, explanation: "Alpine menggunakan musl libc, bukan glibc. Native modules (node-gyp, psycopg2) mungkin tidak kompatibel. Pertimbangkan distroless atau slim." },
    { question: "Apa fungsi --cap-drop=ALL pada docker run?", options: ["Menghapus semua privilege root dari container", "Menghentikan semua proses", "Menghapus semua network", "Membatasi memory"], correctIndex: 0, explanation: "--cap-drop=ALL menghapus semua Linux capabilities. Container berjalan dengan privilege minimal. Tambahkan kembali hanya yang diperlukan." },
    { question: "Apa perbedaan multi-stage build dan single-stage?", options: ["Multi-stage: build dan runtime terpisah, image lebih kecil", "Single-stage lebih aman", "Multi-stage lebih lambat", "Tidak ada perbedaan"], correctIndex: 0, explanation: "Multi-stage memisahkan environment build (SDK, tools) dari runtime. Hanya artifact yang diperlukan yang masuk ke image final." },
    { question: "Apa kegunaan --mount=type=cache di BuildKit?", options: ["Menyimpan cache dependensi antar build untuk akselerasi", "Mount volume host", "Mengenkripsi data", "Membatasi disk usage"], correctIndex: 0, explanation: "Cache mount menyimpan data di host antara build. npm ci, apt-get, go mod download jadi jauh lebih cepat di build berikutnya." },
    { question: "Apa yang terjadi jika container melebihi memory limit?", options: ["Container di-OOM kill oleh kernel", "Container melambat", "Memory di-swap ke disk", "Container restart otomatis"], correctIndex: 0, explanation: "Jika container mencapai memory limit, kernel OOM killer akan mengirim SIGKILL. Container akan exit dengan code 137." },
  ], 14, 150),

  exam("Ujian Akhir: Docker Expert", "20 soal komprehensif Docker lanjutan", { questions: [
    { question: "Apa keuntungan utama multi-stage build?", options: ["Image final lebih kecil karena tool build tidak ikut", "Build lebih cepat", "Lebih aman dari serangan", "Semua benar"], correctIndex: 0, explanation: "Multi-stage memungkinkan Anda menggunakan SDK di stage build, lalu hanya menyalin binary ke stage runtime — image jauh lebih kecil." },
    { question: "Apa itu BuildKit?", options: ["Backend build modern dengan concurrent build dan cache mount", "Container runtime alternatif", "Docker CLI versi baru", "Registry pribadi"], correctIndex: 0, explanation: "BuildKit adalah backend build modern (default sejak Docker v23). Fitur: concurrent build, cache mount, secret mount, SSH mount." },
    { question: "Apa fungsi --mount=type=secret di BuildKit?", options: ["Menyediakan secret saat build tanpa meninggalkan jejak di image", "Mengenkripsi image", "Menyimpan password di registry", "Membatasi akses ke registry"], correctIndex: 0, explanation: "Secret mount membuat token/API key tersedia selama build tetapi tidak disimpan di layer image. Aman untuk private packages." },
    { question: "Bagaimana cara membatasi CPU container?", options: ["--cpus=0.5 untuk setengah core", "--cpu-limit=0.5", "--limit-cpu=50%", "--cpu-quota=50000"], correctIndex: 0, explanation: "--cpus=0.5 membatasi container ke 50% dari 1 CPU core. Alternatif: --cpu-quota=50000 --cpu-period=100000." },
    { question: "Apa dampak --read-only pada container?", options: ["Filesystem menjadi immutable — tidak bisa menulis file", "Container tidak bisa membaca file", "Container hanya bisa read dari network", "Container restart otomatis"], correctIndex: 0, explanation: "--read-only membuat filesystem container tidak bisa ditulisi. Cocok untuk security. Gunakan --tmpfs untuk direktori yang perlu writable." },
    { question: "Apa fungsi dari HEALTHCHECK di Dockerfile?", options: ["Docker secara periodik mengecek kesehatan container", "Memeriksa health API", "Menscan CVE", "Memvalidasi Dockerfile"], correctIndex: 0, explanation: "HEALTHCHECK mendefinisikan perintah yang dijalankan Docker secara periodik untuk mengecek apakah container berfungsi." },
    { question: "Apa kelemahan Alpine Linux untuk Docker?", options: ["Menggunakan musl libc — kompatibilitas library native terbatas", "Ukuran image lebih besar", "Tidak support multi-architecture", "Tidak ada package manager"], correctIndex: 0, explanation: "Alpine menggunakan musl libc, bukan glibc. Beberapa native modules (Python, Node.js) mungkin membutuhkan penyesuaian." },
    { question: "Apa itu Docker Bench Security?", options: ["Tool audit keamanan Docker otomatis", "Firewall untuk Docker", "Antivirus container", "Load balancer"], correctIndex: 0, explanation: "Docker Bench Security adalah script yang meng-audit konfigurasi Docker terhadap CIS Benchmark. Cek host config, daemon, images, dan runtime." },
    { question: "Perintah untuk melihat proses di dalam container?", options: ["docker top container-name", "docker ps container-name", "docker processes container-name", "docker exec container-name ps"], correctIndex: 0, explanation: "docker top menampilkan proses yang berjalan di dalam container. Mirip dengan perintah ps di Linux." },
    { question: "Bagaimana cara mengubah entrypoint container saat run?", options: ["--entrypoint sh", "--cmd sh", "--init sh", "--shell sh"], correctIndex: 0, explanation: "--entrypoint mengubah perintah yang dijalankan saat container start. Berguna untuk debugging: --entrypoint sh memberi shell." },
    { question: "Apa fungsi dari log rotation di Docker?", options: ["Membatasi ukuran dan jumlah file log agar disk tidak penuh", "Menghapus log lama", "Mengirim log ke central server", "Menganalisis log"], correctIndex: 0, explanation: "--log-opt max-size=10m --log-opt max-file=3: setiap 10MB file log di-rotate, maksimal 3 file lama disimpan." },
    { question: "Apa itu user namespace remapping di Docker?", options: ["Root di container = non-root di host", "Mengganti UID user", "SSH ke container", "Mount namespace"], correctIndex: 0, explanation: "User namespace remapping: root (UID 0) di container dipetakan ke UID non-root di host. Mencegah container escape dengan privilege escalation." },
    { question: "Mengapa distroless image lebih aman dari alpine?", options: ["Tidak punya shell, package manager, atau utility — surface attack minimal", "Lebih kecil", "Support lebih banyak bahasa", "Lebih cepat pull"], correctIndex: 0, explanation: "Distroless hanya berisi aplikasi dan runtime libraries. Tanpa shell, attacker tidak bisa exec shell meski berhasil masuk container." },
    { question: "Apa perbedaan docker save dan docker export?", options: ["save: image lengkap (layer), export: container filesystem (satu layer)", "Sama saja", "save lebih cepat", "export untuk backup"], correctIndex: 0, explanation: "docker save menyimpan image dengan semua layer history. docker export menyimpan snapshot filesystem container tanpa layer/metadata." },
    { question: "Apa fungsi docker system prune?", options: ["Menghapus container, image, network yang tidak terpakai", "Membersihkan log", "Mengoptimasi performa", "Mendefrag disk"], correctIndex: 0, explanation: "docker system prune membersihkan: stopped containers, dangling images, unused networks, build cache. Tambah --volumes untuk prune volume." },
    { question: "Bagaimana Docker menentukan base image yang paling optimal?", options: ["Image terkecil yang memenuhi dependency aplikasi", "Image terpopuler", "Image terbaru", "Image dari Docker Hub"], correctIndex: 0, explanation: "Pilih base image terkecil yang memenuhi kebutuhan: Alpine untuk yang kompatibel, Distroless untuk security, Slim untuk kompatibilitas tinggi." },
    { question: "Apa risiko utama menjalankan container sebagai root?", options: ["Jika container berhasil di-escape, attacker punya akses root ke host", "Container lebih lambat", "Tidak bisa akses network", "Memory lebih boros"], correctIndex: 0, explanation: "Root di container = root di namespace container. Dengan kernel exploit (CVE-2022-0847, CVE-2024-1086), attacker bisa escape ke host." },
    { question: "Apa itu Docker Context?", options: ["Konfigurasi untuk mengelola banyak Docker daemon dari 1 CLI", "Working directory", "Namespace", "Build argument"], correctIndex: 0, explanation: "Docker Context memungkinkan Anda mengelola beberapa daemon (lokal, remote, cloud) dari satu CLI. Ganti context: docker context use production." },
    { question: "Apa perbedaan docker commit dan Dockerfile?", options: ["commit dari container (ad-hoc), Dockerfile deklaratif (reproducible)", "Sama saja", "commit lebih baik", "Dockerfile lebih cepat"], correctIndex: 0, explanation: "docker commit membuat image dari container yang dimodifikasi — tidak reproducible. Dockerfile adalah deklarasi build yang reproducible dan versionable." },
    { question: "Apa itu Docker Content Trust?", options: ["Signature verification — pastikan image asli dari publisher", "Encryption image", "Access control ke registry", "Image scanning"], correctIndex: 0, explanation: "Docker Content Trust (DCT) menggunakan signing keys untuk verifikasi. Hanya image yang ditandatangani publisher yang bisa di-pull." },
  ],
  steps: [
    {
      id: "exam-adv-dkr-1",
      instruction: "Buat Dockerfile multi-stage: stage 'build' dari golang:1.21 COPY file && RUN go build, stage 'runtime' dari alpine COPY --from=build binary.",
      hint: "cat > Dockerfile << 'EOF'\nFROM golang:1.21 AS build\nWORKDIR /app\nCOPY main.go .\nRUN go build -o /server main.go\n\nFROM alpine:latest\nCOPY --from=build /server /server\nEXPOSE 8080\nCMD [\"/server\"]\nEOF",
      why: "Multi-stage build memisahkan build environment dari runtime — image final hanya berisi binary.",
      expectedOutput: "File Dockerfile multi-stage dengan build dan runtime stage",
      explanation: "Stage 'build' menggunakan SDK lengkap (golang:1.21). Stage 'runtime' hanya berisi binary dari stage build — ukuran jauh lebih kecil."
    },
    {
      id: "exam-adv-dkr-2",
      instruction: "Bangun image dengan BuildKit (DOCKER_BUILDKIT=1) dan cache mount. Gunakan tag 'adv-app:latest'.",
      hint: "DOCKER_BUILDKIT=1 docker build -t adv-app:latest .",
      why: "BuildKit adalah backend build modern dengan concurrent build dan caching lebih baik.",
      expectedOutput: "Image adv-app:latest berhasil di-build dengan BuildKit",
      explanation: "BuildKit (default Docker v23+) memberikan concurrent build, inline cache, dan fitur --mount=type=cache untuk mempercepat build."
    },
    {
      id: "exam-adv-dkr-3",
      instruction: "Jalankan container dari image adv-app dengan resource limit: --cpus=0.5 dan --memory=256m, beri nama 'adv-container'.",
      hint: "docker run -d --name adv-container --cpus=0.5 --memory=256m adv-app:latest",
      why: "Resource limit mencegah satu container menghabiskan resource host.",
      expectedOutput: "Container adv-container berjalan dengan CPU 0.5 dan memory 256MB",
      explanation: "--cpus=0.5 = setengah core CPU. --memory=256m = maksimal 256MB RAM. Jika melebihi, container di-OOM kill."
    },
    {
      id: "exam-adv-dkr-4",
      instruction: "Tambah HEALTHCHECK di Dockerfile: CMD curl -f http://localhost:8080/health || exit 1. Tulis ulang Dockerfile dengan HEALTHCHECK.",
      hint: "cat > Dockerfile << 'EOF'\nFROM golang:1.21 AS build\nWORKDIR /app\nCOPY main.go .\nRUN go build -o /server main.go\n\nFROM alpine:latest\nRUN apk add --no-cache curl\nCOPY --from=build /server /server\nEXPOSE 8080\nHEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD curl -f http://localhost:8080/health || exit 1\nCMD [\"/server\"]\nEOF",
      why: "HEALTHCHECK memberi tahu Docker apakah container berfungsi dengan baik.",
      expectedOutput: "Dockerfile dengan HEALTHCHECK curl ke /health",
      explanation: "Docker menjalankan HEALTHCHECK setiap 30 detik. Jika gagal 3 kali, container dianggap unhealthy. Berguna untuk orchestration."
    },
    {
      id: "exam-adv-dkr-5",
      instruction: "Bersihkan resource Docker yang tidak terpakai: container stop, dangling image, unused network.",
      hint: "docker system prune -f",
      why: "docker system prune membersihkan resource tidak terpakai untuk menghemat disk.",
      expectedOutput: "Resource yang tidak terpakai berhasil dibersihkan",
      explanation: "docker system prune menghapus: stopped containers, dangling images, unused networks, build cache. -f = force tanpa konfirmasi."
    },
  ] }, 15, 300),
]

export default {
  title: "Advanced Docker",
  desc: "Multi-stage, BuildKit, container security, debugging, production tuning",
  order: 9,
  xpReward: 2000,
  scenarios,
}
