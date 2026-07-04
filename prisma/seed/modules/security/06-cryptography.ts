import { S, lesson, lab, quiz, lessonLab } from "../../helpers"

const scenarios: S[] = [
  lesson("Cryptography Fundamentals", "Symmetric, asymmetric, hashing, digital signature, PKI", [
        { type: "subtitle", content: "Mengapa Kriptografi?" },
        { type: "text", content: "Tanpa kriptografi, semua data di internet bisa dibaca siapa saja. Email, chat, transaksi bank — semua bisa dicegat. Kriptografi mengubah data menjadi tidak terbaca tanpa kunci." },
        { type: "grid", content: [
          { title: "Symmetric", desc: "1 kunci enkripsi + dekripsi. Cepat: AES, ChaCha20.", icon: "🔑" },
          { title: "Asymmetric", desc: "Public key (enkripsi) + Private key (dekripsi). RSA, ECC.", icon: "🔐" },
          { title: "Hashing", desc: "Satu arah, tidak bisa balik. SHA-256, bcrypt. Untuk password.", icon: "🔢" },
          { title: "Digital Signature", desc: "Tanda tangan digital. Sign dengan private, verify dengan public.", icon: "✍️" },
        ]},
        { type: "subtitle", content: "Public Key Infrastructure (PKI)" },
        { type: "flow", content: ["Certificate Authority (CA)", "Terbitkan Sertifikat", "Server (pasang sertifikat)", "Client (verifikasi dengan CA public key)", "Koneksi TLS Aman"] },
        { type: "table", content: { headers: ["Komponen PKI", "Fungsi"], rows: [
          ["CA (Certificate Authority)", "Penerbit sertifikat digital (Let's Encrypt, DigiCert)"],
          ["Sertifikat", "Dokumen digital: public key + identitas + tanda tangan CA"],
          ["CRL/OCSP", "Daftar sertifikat yang dicabut / status real-time"],
          ["Chain of Trust", "Root CA → Intermediate CA → Server Certificate"],
        ]}},
        { type: "tip", content: "Let's Encrypt menyediakan sertifikat TLS gratis. Sertifikat valid 90 hari, auto-renew dengan Certbot. Pasang di semua website." },
      ], 1, 100),
      lab("Praktek: Kriptografi Tools", "OpenSSL, hashing, generate key pair, cek TLS", [
        { id: "s1", instruction: "Generate SHA256 hash dari string", hint: "echo -n \"DevLab Academy\" | sha256sum", validation: [{ type: "command_history", command: "sha256sum" }] },
        { id: "s2", instruction: "Cek hash file yang sama", hint: "echo -n \"DevLab Academy\" | sha256sum && echo -n \"devlab academy\" | sha256sum", validation: [{ type: "command_history", command: "sha256sum" }] },
        { id: "s3", instruction: "Cek koneksi TLS dan sertifikat", hint: "echo | openssl s_client -connect google.com:443 -servername google.com 2>/dev/null | openssl x509 -noout -subject -issuer -dates", validation: [{ type: "command_history", command: "openssl s_client" }] },
        { id: "s4", instruction: "Generate RSA key pair", hint: "openssl genrsa -out private.pem 2048 && openssl rsa -in private.pem -pubout -out public.pem && ls -la *.pem", validation: [{ type: "file_exists", path: "private.pem" }] },
        { id: "s5", instruction: "Enkripsi file dengan public key", hint: "echo 'Rahasia' > secret.txt && openssl pkeyutl -encrypt -pubin -inkey public.pem -in secret.txt -out secret.enc && ls -la secret.enc", validation: [{ type: "file_exists", path: "secret.enc" }] },
        { id: "s6", instruction: "Dekripsi dengan private key", hint: "openssl pkeyutl -decrypt -inkey private.pem -in secret.enc -out decrypted.txt && cat decrypted.txt", validation: [{ type: "command_history", command: "pkeyutl -decrypt" }] },
        { id: "s7", instruction: "Bersihkan file", hint: "rm -f private.pem public.pem secret.txt secret.enc decrypted.txt", validation: [{ type: "command_history", command: "rm" }] },
      ], 2, 200, "/root", true),
      quiz("Kuis: Kriptografi", "Uji pemahaman dasar kriptografi",
        "Apa perbedaan enkripsi simetris dan asimetris?",
        ["Simetris 1 kunci, asimetris public+private key", "Simetris lebih lambat", "Asimetris untuk hashing", "Tidak ada perbedaan"],
        0, "Simetris (AES) cepat, 1 kunci. Asimetris (RSA) lambat, public key untuk enkripsi, private key untuk dekripsi.", 3)
]

export default {
  title: "Cryptography",
  desc: "Enkripsi simetris/asimetris, hashing, PKI, TLS",
  order: 6,
  xpReward: 150,
  scenarios,
}
