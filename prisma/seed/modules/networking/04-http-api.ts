import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("HTTP Protocol", "Evolusi HTTP, metode, status code", [
        { type: "table", content: { headers: ["Metode", "Fungsi", "Idempotent"], rows: [
          ["GET", "Ambil resource", "Ya"],
          ["POST", "Buat resource baru", "Tidak"],
          ["PUT", "Update/replace", "Ya"],
          ["PATCH", "Update partial", "Tidak"],
          ["DELETE", "Hapus resource", "Ya"],
        ]}},
        { type: "subtitle", content: "Status Code" },
        { type: "text", content: "<b>2xx</b>: 200 OK, 201 Created<br/><b>3xx</b>: 301 Moved, 302 Found, 304 Not Modified<br/><b>4xx</b>: 400 Bad Request, 401/403 Auth, 404 Not Found<br/><b>5xx</b>: 500 Internal, 502 Bad Gateway, 503 Unavailable" },
      ], 1, 100),
      lab("Praktek: HTTP dengan curl", "Tes HTTP request", [
        { id: "s1", instruction: "GET dengan curl — lihat header", hint: "curl -I https://example.com", validation: [{ type: "command_history", command: "curl -I" }] },
        { id: "s2", instruction: "Cek status code", hint: "curl -s -o /dev/null -w \"%{http_code}\" https://example.com", validation: [{ type: "command_history", command: "http_code" }] },
        { id: "s3", instruction: "Cek header response", hint: "curl -v https://example.com 2>&1 | head -30", validation: [{ type: "command_history", command: "curl -v" }] },
        { id: "s4", instruction: "Tes HTTP/2", hint: "curl --http2 -I https://nghttp2.org", validation: [{ type: "command_history", command: "--http2" }] },
        { id: "s5", instruction: "Download file", hint: "curl -o test.html https://example.com && ls -la test.html", validation: [{ type: "command_history", command: "curl -o" }] },
      ], 2, 200)
]

export default {
  title: "HTTP & API",
  desc: "HTTP/HTTPS, metode, status code, REST API",
  order: 4,
  xpReward: 150,
  scenarios,
}
