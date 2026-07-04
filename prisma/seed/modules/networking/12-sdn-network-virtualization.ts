import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("SDN Architecture", "Pemisahan control plane dan data plane, OpenFlow, controller", [
        { type: "subtitle", content: "Apa itu SDN?" },
        { type: "text", content: "Jaringan tradisional: setiap switch punya control plane sendiri (mengambil keputusan routing) dan data plane sendiri (meneruskan paket). SDN memisahkan keduanya — control plane terpusat di controller, data plane tetap di switch." },
        { type: "flow", content: ["Aplikasi Network", "API (REST)", "SDN Controller (ONOS, OpenDaylight)", "OpenFlow", "Switch/Router (Data Plane)"] },
        { type: "table", content: { headers: ["Aspek", "Tradisional", "SDN"], rows: [
          ["Control Plane", "Tersebar di setiap device", "Terpusat di controller"],
          ["Konfigurasi", "CLI per device", "Programmable via API"],
          ["Vendor Lock-in", "Tinggi (Cisco CLI)", "Rendah (OpenFlow standar)"],
          ["Evolusi", "Butuh upgrade hardware", "Software update saja"],
        ]}},
        { type: "grid", content: [
          { title: "SDN", desc: "Control plane terpusat, data plane forwarding. Fleksibel.", icon: "🔄" },
          { title: "NFV", desc: "Virtualisasi fungsi jaringan: firewall, LB, router di VM.", icon: "📦" },
          { title: "Overlay", desc: "Tunnel di atas network fisik. VXLAN (L2 over L3), GRE.", icon: "🔗" },
        ]},
        { type: "info", content: "VXLAN memungkinkan Layer 2 network meluas di atas Layer 3 network. Ini kunci untuk virtualisasi data center dan Kubernetes networking (Calico, Flannel)." },
      ], 1, 100),
      lesson("NFV & Overlay Network", "Network Function Virtualization dan tunnel", [
        { type: "text", content: "NFV memvirtualisasi fungsi jaringan: firewall (pfSense), router (vyOS), load balancer. Overlay network (VXLAN, GRE, WireGuard) membuat tunnel di atas network fisik." },
        { type: "code", content: "# VXLAN: L2 over L3\n# Di Linux, bisa pakai ip-link:\nip link add vxlan0 type vxlan id 100 remote 10.0.0.2 dstport 4789\n# VXLAN header: outer MAC | outer IP | UDP | VNI | inner frame" },
      ], 2, 100),
      lab("Praktek: Network Virtualization", "Buat bridge dan interface virtual di Linux", [
        { id: "s1", instruction: "Cek bridge network yang ada", hint: "ip link show type bridge", validation: [{ type: "command_history", command: "type bridge" }] },
        { id: "s2", instruction: "Buat bridge virtual", hint: "ip link add br0 type bridge && ip link set br0 up", validation: [{ type: "command_history", command: "ip link add" }] },
        { id: "s3", instruction: "Buat interface veth pair", hint: "ip link add veth0 type veth peer name veth1", validation: [{ type: "command_history", command: "veth" }] },
        { id: "s4", instruction: "Hubungkan veth ke bridge", hint: "ip link set veth0 master br0 && ip link set veth0 up", validation: [{ type: "command_history", command: "master br0" }] },
        { id: "s5", instruction: "Verifikasi bridge", hint: "bridge link show", validation: [{ type: "command_history", command: "bridge link" }] },
        { id: "s6", instruction: "Cek semua interface virtual", hint: "ip link show type veth && ip link show type bridge", validation: [{ type: "command_history", command: "type veth" }] },
        { id: "s7", instruction: "Bersihkan interface virtual", hint: "ip link del br0 && ip link del veth0", validation: [{ type: "command_history", command: "ip link del" }] },
      ], 3, 200)
]

export default {
  title: "SDN & Network Virtualization",
  desc: "Software-Defined Networking, NFV, overlay network",
  order: 12,
  xpReward: 150,
  scenarios,
}
