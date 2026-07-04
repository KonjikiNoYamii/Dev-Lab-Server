import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Cloud Security Model", "Shared responsibility, IAM best practices, cloud defense in depth", [
        { type: "subtitle", content: "Mengapa Cloud Security Berbeda?" },
        { type: "text", content: "Di cloud, kamu tidak punya akses fisik ke server. Keamanan adalah tanggung jawab bersama (shared responsibility). Provider amankan 'of the cloud', kamu amankan 'in the cloud'." },
        { type: "table", content: { headers: ["Layer", "On-Prem", "IaaS", "PaaS", "SaaS"], rows: [
          ["Data & Access", "Kamu", "Kamu", "Kamu", "Kamu"],
          ["Application", "Kamu", "Kamu", "Kamu", "Provider"],
          ["OS", "Kamu", "Kamu", "Provider", "Provider"],
          ["Network", "Kamu", "Kamu/Provider", "Provider", "Provider"],
          ["Hypervisor", "Kamu", "Provider", "Provider", "Provider"],
          ["Physical", "Kamu", "Provider", "Provider", "Provider"],
        ]}},
        { type: "grid", content: [
          { title: "IAM", desc: "Identity & Access Management. User, group, role, policy.", icon: "👤" },
          { title: "Encryption", desc: "At rest (S3, RDS) & in transit (TLS). Kunci di KMS.", icon: "🔐" },
          { title: "Network", desc: "VPC, security groups, NACL, WAF.", icon: "🌐" },
          { title: "Monitoring", desc: "CloudTrail (API log), Config (compliance), GuardDuty (threat).", icon: "📊" },
        ]},
        { type: "subtitle", content: "Cloud Defense Best Practices" },
        { type: "text", content: "<b>Least Privilege:</b> IAM policy minimal. Jangan beri AdministratorAccess.<br/><b>Encryption:</b> Enkripsi semua data at rest (S3, RDS, EBS) dan in transit (TLS everywhere).<br/><b>Patch:</b> Auto-update AMI, scan container image.<br/><b>Audit:</b> Aktifkan audit log (CloudTrail), alert anomali (GuardDuty)." },
        { type: "info", content: "CIS Benchmark untuk cloud (AWS, GCP, Azure) menyediakan checklist hardening. CIS Foundations Benchmark adalah langkah awal yang baik." },
      ], 1, 100),
      lesson("Container Security", "Image scanning, runtime security, Kubernetes security", [
        { type: "table", content: { headers: ["Area", "Ancaman", "Pencegahan"], rows: [
          ["Image", "Base image usang, CVE", "Scan dengan Trivy, gunakan image minimal"],
          ["Build", "Secret ter-expose di layer", "Multi-stage, .dockerignore, secret mount"],
          ["Registry", "Image tidak signed", "Content trust, signature verification"],
          ["Runtime", "Privilege escalation dari container", "Seccomp, AppArmor, read-only fs"],
          ["K8s", "RBAC longgar, pod escape", "Pod Security Standards, network policy"],
        ]}},
        { type: "code", content: "# Trivy: scan image untuk CVE\ntrivy image node:18-alpine\n\n# Docker security\n--read-only                    # Root filesystem read-only\n--cap-drop=ALL                 # Drop semua capabilities\n--security-opt=no-new-privileges  # Cegah privesc\n--user=1001                    # Non-root user" },
        { type: "tip", content: "Gunakan distroless image untuk production. Distroless tidak punya shell, package manager, atau utility — sangat mengurangi permukaan serangan." },
      ], 2, 100),
      lab("Praktek: Cloud Security", "Simulasi IAM dan container security", [
        { id: "s1", instruction: "Simulasikan IAM: cek user dan group di sistem", hint: "cat /etc/group | head -10", validation: [{ type: "command_history", command: "/etc/group" }] },
        { id: "s2", instruction: "Cek siapa di group sudo", hint: "grep -E 'sudo|wheel|admin' /etc/group", validation: [{ type: "command_history", command: "/etc/group" }] },
        { id: "s3", instruction: "Cek akses file sensitif", hint: "ls -la /etc/shadow 2>/dev/null && ls -la /etc/ssh/ssh_host_*", validation: [{ type: "command_history", command: "/etc/shadow" }] },
        { id: "s4", instruction: "Simulasikan container security: non-root", hint: "id && echo 'Current user. Di container, jangan root.'", validation: [{ type: "command_history", command: "id" }] },
        { id: "s5", instruction: "Cek capabilities proses", hint: "cat /proc/self/status | grep CapEff", validation: [{ type: "command_history", command: "CapEff" }] },
        { id: "s6", instruction: "Cek file permission di direktori penting", hint: "ls -la /etc/ | head -10", validation: [{ type: "command_history", command: "ls -la /etc" }] },
      ], 3, 200, "/root", true),
      quiz("Kuis: Cloud Security", "Uji pemahaman cloud security",
        "Apa yang dimaksud shared responsibility di cloud?",
        ["Provider amankan infrastruktur, user amankan data & akses", "Provider bertanggung jawab atas segalanya", "User bertanggung jawab atas segalanya", "Tidak ada yang bertanggung jawab"],
        0, "Shared responsibility: provider amankan 'of the cloud' (fisik, network, hypervisor). User amankan 'in the cloud' (data, akses, aplikasi, OS).", 4)
]

export default {
  title: "Cloud Security",
  desc: "Shared responsibility, IAM, cloud defense, container security",
  order: 12,
  xpReward: 150,
  scenarios,
}
