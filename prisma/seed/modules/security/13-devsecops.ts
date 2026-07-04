import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Shift-Left Security", "Integrasi keamanan di setiap tahap SDLC, bukan setelah deploy", [
        { type: "subtitle", content: "Mengapa Shift-Left?" },
        { type: "text", content: "Memperbaiki bug keamanan di produksi bisa 100x lebih mahal daripada di tahap coding. Shift-Left: deteksi dan perbaiki kerentanan <b>sejak dini</b> di pipeline, bukan setelah deploy." },
        { type: "table", content: { headers: ["Tahap", "Aktivitas Keamanan", "Tools"], rows: [
          ["Code", "Pre-commit hooks, lint keamanan", "git-secrets, detect-secrets"],
          ["Build", "SAST — Static Analysis", "Semgrep, SonarQube, CodeQL"],
          ["Test", "DAST — Dynamic Analysis", "OWASP ZAP, Burp Suite"],
          ["Dependencies", "Scan CVE di library", "Snyk, Dependabot, Trivy"],
          ["Image", "Scan container image", "Trivy, Grype, Docker Scout"],
          ["Deploy", "Policy check, admission control", "Kyverno, OPA/Gatekeeper"],
        ]}},
        { type: "flow", content: ["Developer Commit", "Pre-commit Hook", "SAST Scan", "Dep Scan", "Build Image", "Image Scan", "Deploy", "Runtime Monitor"] },
        { type: "info", content: "Prinsip <b>Secure by Design</b>: keamanan bukan fitur tambahan, tapi bagian dari arsitektur. Setiap developer bertanggung jawab atas keamanan kodenya." },
      ], 1, 100),
      lesson("Supply Chain Security", "SBOM, software signing, dependency confusion, trusted registry", [
        { type: "subtitle", content: "Supply Chain Attack" },
        { type: "text", content: "SolarWinds 2020, log4shell 2021, eslint-scope 2018 — supply chain semakin menjadi target. Attacker tidak perlu menembus pertahananmu, cukup kompromi library yang kamu pakai." },
        { type: "table", content: { headers: ["Ancaman", "Contoh", "Pencegahan"], rows: [
          ["Malicious Package", "event-stream (npm) curi Bitcoin", "Lockfile, integrity check"],
          ["Dependency Confusion", "Nama package sama di public & private", "Scoped packages, verified publisher"],
          ["Typosquatting", "urllib vs urrllib (typo)", "Package lock, manual review"],
          ["Compromised Dep", "Codecov bash loader", "Lockfile hash, SBOM attestation"],
        ]}},
        { type: "code", content: "# SBOM (Software Bill of Materials)\n# Daftar semua dependencies — seperti daftar bahan makanan\ngenerate-sbom:\n  trivy image --format cyclonedx --output sbom.json myapp:latest\n\n# Verifikasi image signature sebelum deploy\ncosign verify --key pubkey.pem myapp:latest" },
        { type: "tip", content: "Gunakan Dependabot atau Renovate untuk auto-update dependencies. Aktifkan npm audit, pip-audit, atau cargo audit di CI pipeline." },
      ], 2, 100),
      quiz("Kuis: DevSecOps", "Uji pemahaman DevSecOps",
        "Apa perbedaan SAST dan DAST?",
        ["SAST analisis source code (statis), DAST tes aplikasi berjalan (dinamis)", "SAST lebih cepat", "DAST tanpa akses source", "Tidak ada perbedaan"],
        0, "SAST (Static) menganalisis kode sumber tanpa menjalankan aplikasi. DAST (Dynamic) menguji aplikasi yang sedang berjalan dari luar.", 3)
]

export default {
  title: "DevSecOps",
  desc: "Shift-left security, SAST/DAST, dependency scanning, supply chain",
  order: 13,
  xpReward: 150,
  scenarios,
}
