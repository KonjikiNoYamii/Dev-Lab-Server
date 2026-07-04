import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Routing Concepts", "Routing table, metric, AD, static vs dynamic", [
        { type: "table", content: { headers: ["Protokol", "Tipe", "Metric", "Convergence"], rows: [
          ["Static", "Manual", "N/A", "N/A"],
          ["RIP", "Distance Vector", "Hop count (max 15)", "Lambat"],
          ["OSPF", "Link State", "Cost (bandwidth)", "Cepat"],
          ["BGP", "Path Vector", "Path attributes", "Lambat"],
        ]}},
        { type: "flow", content: ["Source", "Router A", "Router B", "Router C", "Destination"] },
        { type: "code", content: "# Cek routing table\nip route show\nip route get 8.8.8.8         # Rute spesifik\nip route show default         # Default gateway\ntraceroute google.com         # Lihat hop" },
      ], 1, 100),
      lab("Praktek: Routing", "Cek routing table dan traceroute", [
        { id: "s1", instruction: "Cek routing table", hint: "ip route show", validation: [{ type: "command_history", command: "ip route" }] },
        { id: "s2", instruction: "Cek default gateway", hint: "ip route | grep default", validation: [{ type: "command_history", command: "grep default" }] },
        { id: "s3", instruction: "Cek rute menuju IP", hint: "ip route get 8.8.8.8", validation: [{ type: "command_history", command: "ip route get" }] },
        { id: "s4", instruction: "Traceroute", hint: "traceroute google.com", validation: [{ type: "command_history", command: "traceroute" }] },
        { id: "s5", instruction: "Ping ke gateway", hint: "ping -c 2 $(ip route | grep default | awk '{print $3}')", validation: [{ type: "command_history", command: "ping" }] },
      ], 2, 200)
]

export default {
  title: "Routing & Switching",
  desc: "Static/dynamic routing, OSPF, BGP",
  order: 5,
  xpReward: 150,
  scenarios,
}
