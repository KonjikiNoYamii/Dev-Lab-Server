import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Cloud Architecture Patterns", "Region, AZ, VPC, subnet public/private, high availability", [
        { type: "subtitle", content: "Arsitektur Cloud Modern" },
        { type: "text", content: "Cloud computing mengubah cara kita membangun infrastruktur. Tidak perlu beli server — cukup API call. Tapi fleksibilitas ini butuh pemahaman arsitektur yang baik agar tidak boros dan tetap aman." },
        { type: "table", content: { headers: ["Konsep", "AWS", "GCP", "Azure"], rows: [
          ["Region", "us-east-1", "us-central1", "eastus"],
          ["VPC", "VPC (isolated network)", "VPC", "VNet"],
          ["Compute", "EC2", "Compute Engine", "VM"],
          ["Container", "ECS/EKS", "GKE", "AKS"],
          ["Serverless", "Lambda", "Cloud Functions", "Functions"],
          ["Database", "RDS", "Cloud SQL", "SQL Database"],
        ]}},
        { type: "grid", content: [
          { title: "Region & AZ", desc: "Region = lokasi geografis. AZ = data center dalam region. Minimal deploy di 2 AZ untuk HA.", icon: "🌍" },
          { title: "VPC", desc: "Jaringan virtual terisolasi. CIDR, subnet, routing table, internet gateway.", icon: "🌐" },
          { title: "Security Group", desc: "Firewall stateful di level instance. Hanya allow rules.", icon: "🛡️" },
          { title: "Load Balancer", desc: "Distribusi traffic antar instance. ALB (HTTP), NLB (TCP).", icon: "⚖️" },
          { title: "Auto Scaling", desc: "Tambah/kurangi instance otomatis berdasarkan metrik (CPU, request count).", icon: "📈" },
          { title: "Managed Service", desc: "RDS (database), ElastiCache (Redis), SQS (queue) — no server to manage.", icon: "⚡" },
        ]},
        { type: "subtitle", content: "High Availability Architecture" },
        { type: "flow", content: ["Route53 (DNS)", "CloudFront (CDN)", "ALB (Load Balancer)", "EC2 (AZ-a)", "EC2 (AZ-b)", "RDS Multi-AZ"] },
        { type: "tip", content: "Harga cloud bisa membengkak! Matikan resource tidak dipakai. Gunakan <b>tagging</b> untuk tracking biaya per project/environment." },
      ], 1, 100),
      lesson("Infrastructure as Code di Cloud", "Terraform untuk AWS/GCP, state management, remote backend", [
        { type: "text", content: "Manajemen cloud resource via console web rawan human error dan tidak reproducible. IaC (Terraform) memastikan infrastruktur konsisten, terversion di Git, dan bisa di-review via Pull Request." },
        { type: "code", content: '# contoh/main.tf\ngit add .\ngit commit -m "feat: add vpc"\ngit push\n# PR → review → merge → terraform apply otomatis di CI/CD' },
      ], 2, 100),
      quiz("Kuis: Cloud", "Uji pemahaman cloud",
        "Apa fungsi Security Group di cloud?",
        ["Firewall stateful di level instance (allow only)", "Load balancer", "DNS resolver", "Database service"],
        0, "Security Group adalah virtual firewall yang mengontrol traffic masuk/keluar instance. Stateful: response otomatis diizinkan.", 3)
]

export default {
  title: "Cloud Networking (AWS/GCP)",
  desc: "VPC, subnet, security groups, cloud architecture",
  order: 13,
  xpReward: 150,
  scenarios,
}
