import { S, lesson, lab, quiz, quizSet, exam } from "../../helpers"

const scenarios: S[] = [

  // ═══════════════════════════════════════════
  // PART 1: TERRAFORM BASICS
  // ═══════════════════════════════════════════

  lesson("IaC Concepts & Terraform", "Declarative vs imperative, terraform workflow", [
    { type: "subtitle", content: "Infrastruktur sebagai Kode" },
    { type: "text", content: "Infrastructure as Code (IaC) adalah praktik mengelola infrastruktur (server, network, database) melalui file konfigurasi — bukan manual UI atau SSH. Ini membawa software engineering practices (version control, code review, CI/CD) ke infrastruktur." },
    { type: "table", content: { headers: ["Dimensi", "Manual", "IaC"], rows: [
      ["Konsistensi", "Human error — beda orang beda hasil", "Identical every time — kode adalah kebenaran"],
      ["Speed", "Jam sampai hari", "Menit — terraform apply"],
      ["Audit", "Siapa ingat apa yang diubah?", "Git log — setiap perubahan tercatat"],
      ["Rollback", "Manual — stress", "Git revert + terraform apply"],
      ["Scale", "1 server = 1 jam", "100 server = 1 terraform apply"],
    ]}},
    { type: "grid", content: [
      { title: "Terraform (HashiCorp)", desc: "Declarative, multi-cloud. State-based — bandingkan desired vs actual state. Bahasa HCL.", icon: "📋" },
      { title: "Ansible (Red Hat)", desc: "Procedural, agentless (SSH). YAML playbook. Konfigurasi management + provisioning.", icon: "⚙️" },
      { title: "Pulumi", desc: "General purpose languages (TS, Python, Go, C#). Real programming: loops, functions, classes.", icon: "🔧" },
      { title: "CloudFormation (AWS)", desc: "AWS native, JSON/YAML. Deep integration dengan AWS services.", icon: "☁️" },
    ]},
    { type: "flow", content: ["Write HCL code", "terraform init", "terraform plan", "Review plan", "terraform apply", "Infra created", "terraform destroy"] },
    { type: "code", content: "# Terraform Workflow\nterraform init      # Download providers & modules\nterraform fmt       # Format kode standar\nterraform validate  # Cek sintaks\nterraform plan      # Preview: apa yang akan berubah?\nterraform apply     # Eksekusi perubahan\nterraform destroy   # Hapus semua resource\nterraform state list  # Lihat resource yang dikelola" },
  ], 1, 100),

  lab("Praktek: Setup Terraform & First Resource", "Install, init, apply resource sederhana", [
    { id: "s1", instruction: "Cek versi Terraform", why: "Verifikasi Terraform terinstall", hint: "terraform version", expectedOutput: "Terraform v1.x.x", explanation: "Terraform v1.x adalah major version stabil. Format file .tf backward compatible dalam major yang sama.", validation: [{ type: "command_history", command: "terraform version" }] },
    { id: "s2", instruction: "Buat direktori dan file main.tf", why: "File konfigurasi utama", hint: "mkdir -p ~/tf-lab && cat > ~/tf-lab/main.tf << 'EOF'\nresource \"local_file\" \"hello\" {\n  filename = \"/tmp/hello.txt\"\n  content  = \"Hello, Terraform!\"\n}\nEOF", expectedOutput: "main.tf terbuat", explanation: "Provider 'local' bisa manage file lokal. resource 'local_file.hello' membuat file dengan konten tertentu. Ini contoh resource paling sederhana.", validation: [{ type: "file_exists", path: "/root/tf-lab/main.tf" }] },
    { id: "s3", instruction: "Init terraform", why: "Download provider dan setup backend", hint: "cd ~/tf-lab && terraform init", expectedOutput: "Terraform has been successfully initialized!", explanation: "terraform init mengunduh provider 'local', menginisialisasi backend (default: local), dan mendownload modules. Wajib dijalankan pertama kali.", validation: [{ type: "command_history", command: "terraform init" }] },
    { id: "s4", instruction: "Lihat rencana perubahan", why: "Plan menunjukkan apa yang akan dilakukan", hint: "cd ~/tf-lab && terraform plan", expectedOutput: "Plan: 1 to add, 0 to change, 0 to destroy", explanation: "terraform plan = dry run. Lihat resource apa yang akan dibuat/diubah/dihapus. Selalu review plan sebelum apply.", validation: [{ type: "command_history", command: "terraform plan" }] },
    { id: "s5", instruction: "Apply konfigurasi", why: "Eksekusi resource", hint: "cd ~/tf-lab && terraform apply -auto-approve", expectedOutput: "Apply complete! Resources: 1 added.", explanation: "-auto-approve skip konfirmasi manual. Di production, selalu review plan dulu tanpa auto-approve. File /tmp/hello.txt sekarang terbuat.", validation: [{ type: "command_history", command: "terraform apply" }] },
    { id: "s6", instruction: "Verifikasi file dan cek state", why: "File terbuat + state menyimpan metadata", hint: "cat /tmp/hello.txt && echo '---' && terraform state list", expectedOutput: "Hello, Terraform! + local_file.hello", explanation: "File terbuat sesuai content. terraform state list menampilkan resource yang dikelola. State disimpan di terraform.tfstate.", validation: [{ type: "command_history", command: "terraform state list" }] },
    { id: "s7", instruction: "Hapus resource dengan destroy", why: "Cleanup", hint: "cd ~/tf-lab && terraform destroy -auto-approve", expectedOutput: "Destroy complete! Resources: 1 destroyed.", explanation: "terraform destroy menghapus SEMUA resource yang dikelola. Hati-hati di production! Di lab kita bersihkan untuk lanjut ke modul berikutnya.", validation: [{ type: "command_history", command: "terraform destroy" }] },
  ], 2, 200),

  lesson("HCL Syntax & Resource Types", "Blocks, arguments, attributes, depends_on", [
    { type: "subtitle", content: "Bahasa HCL (HashiCorp Configuration Language)" },
    { type: "text", content: "HCL adalah DSL (Domain Specific Language) untuk Terraform. Sintaksnya sederhana: blok resource, arguments, dan expressions. HCL mirip JSON tapi lebih manusiawi — komentar, heredoc, interpolation." },
    { type: "code", content: "# Struktur dasar HCL\n# Block type + label\nresource \"aws_instance\" \"web\" {\n  ami           = \"ami-0c55b159cbfafe1f0\"\n  instance_type = \"t2.micro\"\n\n  tags = {\n    Name = \"Web Server\"\n  }\n}" },
    { type: "code", content: "# Resource types umum\n# AWS\nresource \"aws_s3_bucket\" \"data\" {}\nresource \"aws_db_instance\" \"main\" {}\nresource \"aws_lb\" \"api\" {}\n\n# GCP\nresource \"google_storage_bucket\" \"static\" {}\nresource \"google_compute_instance\" \"vm\" {}\n\n# Docker (belajar tanpa cloud)\nresource \"docker_image\" \"nginx\" {}\nresource \"docker_container\" \"web\" {}\n\n# Lokal\nresource \"local_file\" \"config\" {}\nresource \"local_sensitive_file\" \"secret\" {}" },
    { type: "code", content: "# Depends On — kontrol ordering\nresource \"aws_s3_bucket\" \"data\" {\n  bucket = \"my-app-data\"\n}\n\nresource \"aws_s3_bucket_object\" \"config\" {\n  bucket  = aws_s3_bucket.data.bucket\n  key     = \"config.json\"\n  content = \"{}\"\n  # depends_on tidak wajib — Terraform infer dependency dari referensi\n}\n\nresource \"aws_s3_bucket_policy\" \"policy\" {\n  bucket = aws_s3_bucket.data.id\n  # Explicit dependency (jarang diperlukan)\n  depends_on = [aws_s3_bucket_object.config]\n}" },
    { type: "info", content: "Terraform Registry (registry.terraform.io) menyediakan ribuan provider dan module. Setiap provider mendokumentasikan semua resource types yang didukung. Selalu cek dokumentasi resmi untuk argument yang tersedia." },
  ], 3, 100),

  lab("Praktek: Manage Resources", "AWS/Docker resources, attributes, destroy", [
    { id: "s1", instruction: "Buat konfigurasi dengan Docker provider", why: "Belajar tanpa cloud — pakai Docker", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nterraform {\n  required_providers {\n    docker = {\n      source  = \"kreuzwerker/docker\"\n      version = \"~> 3.0\"\n    }\n  }\n}\n\nprovider \"docker\" {}\n\nresource \"docker_image\" \"nginx\" {\n  name         = \"nginx:alpine\"\n  keep_locally = true\n}\n\nresource \"docker_container\" \"web\" {\n  image = docker_image.nginx.image_id\n  name  = \"tf-nginx\"\n  ports {\n    internal = 80\n    external = 8081\n  }\n}\nEOF", expectedOutput: "main.tf dengan Docker provider", explanation: "Kreuzwerker/Docker provider memungkinkan Terraform manage Docker containers. keep_locally=true: jangan hapus image saat destroy.", validation: [{ type: "file_exists", path: "/root/tf-lab/main.tf" }] },
    { id: "s2", instruction: "Init dan apply", why: "Buat container via Terraform", hint: "cd ~/tf-lab && terraform init && terraform apply -auto-approve", expectedOutput: "Provider downloaded + container created", explanation: "Terraform mendownload provider Docker, lalu membuat image dan container. docker ps untuk verifikasi container tf-nginx berjalan.", validation: [{ type: "command_history", command: "terraform init" }] },
    { id: "s3", instruction: "Verifikasi container berjalan", why: "Cek status container", hint: "docker ps --filter name=tf-nginx", expectedOutput: "Container tf-nginx running, port 8081→80", explanation: "Container yang dibuat Terraform bisa diinspeksi dengan docker. Terraform state merekam container_id dan atribut lainnya.", validation: [{ type: "command_history", command: "docker ps" }] },
    { id: "s4", instruction: "Ubah konfigurasi — ganti port", why: "Update resource via Terraform", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nterraform {\n  required_providers {\n    docker = {\n      source  = \"kreuzwerker/docker\"\n      version = \"~> 3.0\"\n    }\n  }\n}\n\nprovider \"docker\" {}\n\nresource \"docker_image\" \"nginx\" {\n  name         = \"nginx:alpine\"\n  keep_locally = true\n}\n\nresource \"docker_container\" \"web\" {\n  image = docker_image.nginx.image_id\n  name  = \"tf-nginx\"\n  ports {\n    internal = 80\n    external = 8082\n  }\n}\nEOF", expectedOutput: "main.tf dengan port 8082", explanation: "Ubah port dari 8081 ke 8082. Terraform akan mendeteksi perubahan dan menerapkannya.", validation: [{ type: "command_history", command: "cat" }] },
    { id: "s5", instruction: "Apply perubahan", why: "Lihat bagaimana Terraform update resource", hint: "cd ~/tf-lab && terraform apply -auto-approve", expectedOutput: "docker_container.web will be updated — port berubah", explanation: "Terraform mendeteksi port berubah. Container lama dihapus, yang baru dibuat dengan port 8082. Rolling update? Tidak — container di-recreate.", validation: [{ type: "command_history", command: "terraform apply" }] },
    { id: "s6", instruction: "Destroy semua resource", why: "Cleanup", hint: "cd ~/tf-lab && terraform destroy -auto-approve", expectedOutput: "Container dan image dihapus", explanation: "terraform destroy menghapus container dan image. keep_locally=true memastikan image nginx tidak dihapus dari host.", validation: [{ type: "command_history", command: "terraform destroy" }] },
  ], 4, 200),

  quiz("Kuis: Terraform Basics", "HCL syntax, resources, providers, workflow", [
    { question: "Apa fungsi terraform init?", options: ["Mengunduh provider dan menginisialisasi backend", "Membuat resource", "Menghapus resource", "Menformat kode"], correctIndex: 0, explanation: "terraform init adalah langkah pertama — mendownload provider, modules, dan setup backend. Wajib sebelum plan/apply." },
    { question: "Apa perbedaan terraform plan dan terraform apply?", options: ["Plan = dry run (tidak ada perubahan), Apply = eksekusi", "Sama saja", "Plan lebih cepat", "Apply hanya untuk production"], correctIndex: 0, explanation: "Plan menunjukkan apa yang akan terjadi (add, change, destroy) tanpa mengubah apapun. Apply mengeksekusi perubahan." },
    { question: "Apa itu resource block di Terraform?", options: ["Deklarasi infrastruktur yang akan dibuat", "Variable definition", "Output definition", "Provider configuration"], correctIndex: 0, explanation: "resource block mendefinisikan infrastruktur: resource \"type\" \"name\" { args }. Contoh: resource \"aws_instance\" \"web\" {}." },
    { question: "Apa fungsi terraform destroy?", options: ["Menghapus semua resource yang dikelola Terraform", "Menghapus state file", "Menghentikan Terraform", "Membersihkan cache"], correctIndex: 0, explanation: "terraform destroy menghapus SEMUA resource dalam state. Operasi destruktif — hati-hati di production." },
    { question: "Apa itu state file (terraform.tfstate)?", options: ["File JSON yang menyimpan status resource yang dikelola", "File konfigurasi Terraform", "File log", "File provider"], correctIndex: 0, explanation: "State file adalah source of truth Terraform — berisi mapping kode ke resource nyata. Jangan edit manual. Backup state file!" },
  ], 5, 150),

  // ═══════════════════════════════════════════
  // PART 2: STATE & VARIABLES
  // ═══════════════════════════════════════════

  lesson("Terraform State Management", "Local state, remote backend, state locking", [
    { type: "subtitle", content: "State = Sumber Kebenaran" },
    { type: "text", content: "State file (terraform.tfstate) adalah 'source of truth' Terraform. Ia menyimpan ID resource, atribut, dan dependency. Tanpa state, Terraform tidak tahu resource apa yang sudah dibuat. State juga mengandung sensitive data (password, key) — lindungi!" },
    { type: "table", content: { headers: ["Backend Type", "Use Case", "Fitur"], rows: [
      ["Local", "Development, single user", "Sederhana, file .tfstate di disk"],
      ["S3 (AWS)", "Team collaboration", "Remote state, locking via DynamoDB, encryption"],
      ["GCS (GCP)", "Team collaboration", "Remote state, locking, versioning"],
      ["Terraform Cloud", "Enterprise", "Remote runs, policy, collaboration"],
      ["azurerm (Azure)", "Team collaboration", "Azure Storage, locking via blob"],
    ]}},
    { type: "code", content: "# Remote state dengan S3 + DynamoDB locking\nterraform {\n  backend \"s3\" {\n    bucket         = \"my-terraform-state\"\n    key            = \"prod/network/terraform.tfstate\"\n    region         = \"ap-southeast-1\"\n    encrypt        = true\n    dynamodb_table = \"terraform-state-lock\"\n  }\n}" },
    { type: "warning", content: "State file mengandung plaintext resource attributes — termasuk database password, API keys, dan private key. Jangan commit state ke Git! Gunakan remote backend dengan encryption at rest. Terraform Cloud dan S3 backend mendukung encryption." },
  ], 6, 100),

  lab("Praktek: Remote State Backend", "Simulasi remote state, state locking", [
    { id: "s1", instruction: "Buat konfigurasi dengan backend local", why: "Default backend — state di file lokal", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nresource \"local_file\" \"config\" {\n  filename = \"/tmp/config.json\"\n  content  = jsonencode({\n    app   = \"myapp\"\n    env   = \"dev\"\n    port  = 8080\n  })\n}\nEOF", expectedOutput: "main.tf dengan local_file", explanation: "Backend local: state disimpan di terraform.tfstate. Cocok untuk belajar, tidak untuk tim.", validation: [{ type: "file_exists", path: "/root/tf-lab/main.tf" }] },
    { id: "s2", instruction: "Init dan apply", why: "Buat state file", hint: "cd ~/tf-lab && terraform init && terraform apply -auto-approve", expectedOutput: "State file terbuat", explanation: "Setelah apply, terraform.tfstate terbuat. Cat isinya dengan cat terraform.tfstate — file JSON dengan atribut resource.", validation: [{ type: "command_history", command: "terraform apply" }] },
    { id: "s3", instruction: "Cek isi state file", why: "Lihat struktur state", hint: "cd ~/tf-lab && cat terraform.tfstate | python3 -m json.tool | head -30", expectedOutput: "JSON: version, terraform_version, resources dengan attributes", explanation: "State file JSON: version, backend, resources. Setiap resource punya attributes seperti filename, content, id. Jangan commit file ini!", validation: [{ type: "command_history", command: "terraform.tfstate" }] },
    { id: "s4", instruction: "Import resource yang sudah ada", why: "Terraform bisa mengelola resource existing", hint: "cd ~/tf-lab && terraform import local_file.config /tmp/config.json", expectedOutput: "Import successful! Resource added to state.", explanation: "terraform import memasukkan resource yang sudah ada ke state. Berguna untuk mengadopsi infrastruktur yang dibuat manual.", validation: [{ type: "command_history", command: "terraform import" }] },
    { id: "s5", instruction: "Refresh state", why: "Sinkronisasi state dengan real world", hint: "cd ~/tf-lab && terraform refresh", expectedOutput: "State di-refresh (atribut terbaru dari resource)", explanation: "terraform refresh membaca atribut terkini dari provider dan mengupdate state. Berguna jika ada perubahan di luar Terraform.", validation: [{ type: "command_history", command: "terraform refresh" }] },
    { id: "s6", instruction: "Simulasi state locking", why: "Mencegah konflik concurrent write", hint: 'cd ~/tf-lab && echo \'{"version":3,"serial":1}\' > terraform.tfstate && terraform plan 2>&1 | head -10; echo \'State locking berfungsi jika backend support (S3+DynamoDB, GCS, TFC)\'', expectedOutput: "Error atau warning tentang state", explanation: "Backend lokal tidak support locking. Remote backend (S3+DynamoDB) mengunci state saat operasi write — mencegah dua orang apply simultan.", validation: [{ type: "command_history", command: "terraform plan" }] },
    { id: "s7", instruction: "Destroy", why: "Cleanup", hint: "cd ~/tf-lab && terraform destroy -auto-approve && rm -f terraform.tfstate terraform.tfstate.backup", expectedOutput: "Destroyed + state file dihapus", explanation: "Destroy menghapus resource. State file tetap ada — hapus manual jika tidak diperlukan lagi.", validation: [{ type: "command_history", command: "terraform destroy" }] },
  ], 7, 200),

  lesson("Variables, Outputs, Data Sources", "Input variables, locals, outputs, data", [
    { type: "subtitle", content: "Konfigurasi yang Flexible" },
    { type: "text", content: "Variable membuat konfigurasi reusable untuk environment berbeda (dev/staging/prod). Output menampilkan informasi penting setelah apply. Data sources membaca informasi dari infrastruktur yang sudah ada." },
    { type: "code", content: "# Variables\nvariable \"environment\" {\n  description = \"Environment name\"\n  type        = string\n  default     = \"dev\"\n\n  validation {\n    condition     = contains([\"dev\", \"staging\", \"prod\"], var.environment)\n    error_message = \"Must be dev, staging, or prod\"\n  }\n}\n\nvariable \"instance_type\" {\n  type    = map(string)\n  default = {\n    dev     = \"t2.micro\"\n    staging = \"t2.small\"\n    prod    = \"t2.medium\"\n  }\n}\n\n# Menggunakan variable\nresource \"aws_instance\" \"web\" {\n  instance_type = var.instance_type[var.environment]\n  tags = {\n    Environment = var.environment\n  }\n}" },
    { type: "code", content: "# Outputs\noutput \"instance_ip\" {\n  value       = aws_instance.web.public_ip\n  description = \"Public IP of web server\"\n  sensitive   = false\n}\n\noutput \"db_password\" {\n  value     = aws_db_instance.main.password\n  sensitive = true  # Tidak ditampilkan di console\n}\n\n# Data Sources\n# Membaca informasi VPC yang sudah ada\ndata \"aws_vpc\" \"existing\" {\n  tags = {\n    Environment = \"production\"\n  }\n}\n\nresource \"aws_subnet\" \"app\" {\n  vpc_id     = data.aws_vpc.existing.id\n  cidr_block = \"10.0.1.0/24\"\n}" },
    { type: "table", content: { headers: ["Elemen", "Fungsi", "Contoh"], rows: [
      ["Input Variable", "Parameter konfigurasi", "var.instance_type, var.environment"],
      ["Local Value", "Expression berulang yang di-simplify", "locals { name_prefix = \"${var.env}-web\" }"],
      ["Output Value", "Nilai yang di-expose ke user/panggil module", "output \"instance_ip\" { value = ... }"],
      ["Data Source", "Baca data dari resource yang sudah ada", "data \"aws_vpc\" \"existing\" {}"],
    ]}},
  ], 8, 100),

  lab("Praktek: Modular Terraform", "Variable, output, locals, tfvars", [
    { id: "s1", instruction: "Buat konfigurasi dengan variable", why: "Parameterized resources", hint: "cat > ~/tf-lab/variables.tf << 'EOF'\nvariable \"container_name\" {\n  description = \"Nama container\"\n  type        = string\n  default     = \"tf-web\"\n}\n\nvariable \"external_port\" {\n  description = \"Port external\"\n  type        = number\n  default     = 8080\n}\nEOF", expectedOutput: "variables.tf terbuat", explanation: "Definisi variable terpisah dari main.tf. Best practice: variables.tf, outputs.tf, main.tf dipisah per file.", validation: [{ type: "file_exists", path: "/root/tf-lab/variables.tf" }] },
    { id: "s2", instruction: "Buat main.tf yang menggunakan variable", why: "Gunakan variable dalam resource", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nterraform {\n  required_providers {\n    docker = {\n      source  = \"kreuzwerker/docker\"\n      version = \"~> 3.0\"\n    }\n  }\n}\n\nprovider \"docker\" {}\n\nresource \"docker_image\" \"nginx\" {\n  name         = \"nginx:alpine\"\n  keep_locally = true\n}\n\nresource \"docker_container\" \"web\" {\n  name  = var.container_name\n  image = docker_image.nginx.image_id\n  ports {\n    internal = 80\n    external = var.external_port\n  }\n}\nEOF", expectedOutput: "main.tf dengan variable reference", explanation: "var.container_name dan var.external_port mereferensi variable. Nilai bisa di-set via file .tfvars atau CLI.", validation: [{ type: "file_exists", path: "/root/tf-lab/main.tf" }] },
    { id: "s3", instruction: "Buat outputs.tf", why: "Expose informasi setelah apply", hint: "cat > ~/tf-lab/outputs.tf << 'EOF'\noutput \"container_id\" {\n  value       = docker_container.web.id\n  description = \"ID container yang dibuat\"\n}\n\noutput \"container_url\" {\n  value       = \"http://localhost:${var.external_port}\"\n  description = \"URL untuk akses aplikasi\"\n}\nEOF", expectedOutput: "outputs.tf terbuat", explanation: "Output menampilkan informasi setelah terraform apply. Berguna untuk passing data antar module.", validation: [{ type: "file_exists", path: "/root/tf-lab/outputs.tf" }] },
    { id: "s4", instruction: "Buat file terraform.tfvars", why: "Set nilai variable", hint: "cat > ~/tf-lab/terraform.tfvars << 'EOF'\ncontainer_name = \"tf-modular\"\nexternal_port  = 8090\nEOF", expectedOutput: "terraform.tfvars dengan nilai variable", explanation: "terraform.tfvars otomatis dibaca Terraform. Bisa juga: terraform apply -var='port=9090' atau file .auto.tfvars.", validation: [{ type: "file_exists", path: "/root/tf-lab/terraform.tfvars" }] },
    { id: "s5", instruction: "Init dan apply", why: "Terapkan konfigurasi modular", hint: "cd ~/tf-lab && terraform init && terraform apply -auto-approve", expectedOutput: "Container dibuat dengan nama tf-modular port 8090", explanation: "Container menggunakan nilai dari terraform.tfvars. Output menampilkan container_id dan URL.", validation: [{ type: "command_history", command: "terraform apply" }] },
    { id: "s6", instruction: "Cek output", why: "Lihat output setelah apply", hint: "cd ~/tf-lab && terraform output", expectedOutput: "container_id = ... dan container_url = http://localhost:8090", explanation: "terraform output menampilkan nilai output. Berguna untuk scripting: terraform output -raw container_id.", validation: [{ type: "command_history", command: "terraform output" }] },
    { id: "s7", instruction: "Destroy", why: "Cleanup", hint: "cd ~/tf-lab && terraform destroy -auto-approve", expectedOutput: "Resource dihapus", explanation: "Walaupun variable berubah, Terraform tetap track resource via state dan menghapusnya dengan benar.", validation: [{ type: "command_history", command: "terraform destroy" }] },
  ], 9, 200),

  quiz("Kuis: State & Variables", "State management, input variables, outputs", [
    { question: "Apa risiko menyimpan state file di Git?", options: ["State mengandung sensitive data (password, key)", "File terlalu besar", "Tidak bisa di-merge", "Git tidak support JSON"], correctIndex: 0, explanation: "State file bisa berisi database password, API keys, dan private key dalam plaintext. Gunakan remote backend dengan encryption." },
    { question: "Apa fungsi variable di Terraform?", options: ["Parameterisasi konfigurasi untuk berbagai environment", "Menyimpan state", "Mendefinisikan provider", "Output informasi"], correctIndex: 0, explanation: "Variable membuat konfigurasi reusable: var.environment = 'dev' vs 'prod'. Nilai bisa dari file, CLI, atau environment variable." },
    { question: "Apa perbedaan input variable dan output?", options: ["Input = parameter, Output = nilai yang dihasilkan", "Sama saja", "Input lebih penting", "Output untuk variables"], correctIndex: 0, explanation: "Input: parameter ke module (var.name). Output: nilai yang di-expose (output \"ip\" { value = ... })." },
    { question: "Mengapa remote backend penting untuk tim?", options: ["State bisa di-share dan locking mencegah konflik", "Lebih cepat", "Lebih murah", "Tidak perlu provider"], correctIndex: 0, explanation: "Remote backend (S3, GCS, TFC) memungkinkan tim berbagi state dan locking mencegah dua orang apply simultan." },
    { question: "Apa fungsi data source di Terraform?", options: ["Membaca informasi resource yang sudah ada", "Membuat resource baru", "Menghapus resource", "Mengubah tipe resource"], correctIndex: 0, explanation: "Data source membaca atribut dari resource yang sudah ada di luar Terraform. Contoh: data \"aws_vpc\" \"existing\" {} untuk mendapatkan VPC ID." },
  ], 10, 150),

  // ═══════════════════════════════════════════
  // PART 3: ADVANCED TERRAFORM
  // ═══════════════════════════════════════════

  lesson("Modules & Registry", "Module structure, versioning, registry, reusability", [
    { type: "subtitle", content: "DRY untuk Infrastructure" },
    { type: "text", content: "Module adalah kontainer untuk multiple resources yang digunakan bersama. Module memungkinkan Anda: package infrastruktur standar (VPC, web server, database), versioning module, dan berbagi via Terraform Registry." },
    { type: "code", content: "# Struktur module\nmodules/\n  web-app/\n    main.tf          # Resource utama\n    variables.tf     # Input variables\n    outputs.tf       # Output values\n    README.md        # Dokumentasi\n    versions.tf      # Provider requirements" },
    { type: "code", content: "# Menggunakan module dari Registry\nmodule \"vpc\" {\n  source  = \"terraform-aws-modules/vpc/aws\"\n  version = \"5.0.0\"\n\n  name = \"my-vpc\"\n  cidr = \"10.0.0.0/16\"\n\n  azs             = [\"ap-southeast-1a\", \"ap-southeast-1b\"]\n  private_subnets = [\"10.0.1.0/24\", \"10.0.2.0/24\"]\n  public_subnets  = [\"10.0.101.0/24\", \"10.0.102.0/24\"]\n\n  enable_nat_gateway = true\n  tags = {\n    Terraform = \"true\"\n  }\n}" },
    { type: "code", content: "# Module versioning\nmodule \"database\" {\n  source = \"git::https://github.com/org/terraform-modules.git//rds?ref=v1.2.0\"\n  # ref: tag, branch, commit\n}\n\n# Local module\nmodule \"web_app\" {\n  source = \"./modules/web-app\"\n  env    = var.environment\n}" },
    { type: "info", content: "Terraform Registry (registry.terraform.io) adalah marketplace module publik. HashiCorp Verified Modules (AWS VPC, RDS, EKS) adalah yang paling populer. Selalu pin version module — jangan pakai 'latest'." },
  ], 11, 100),

  lab("Praktek: Reusable Module", "Buat module sendiri, gunakan dari main", [
    { id: "s1", instruction: "Buat struktur module nginx", why: "Module untuk deploy nginx container", hint: "mkdir -p ~/tf-lab/modules/nginx-container && cat > ~/tf-lab/modules/nginx-container/variables.tf << 'EOF'\nvariable \"name\" {\n  description = \"Container name\"\n  type        = string\n}\n\nvariable \"external_port\" {\n  description = \"External port\"\n  type        = number\n  default     = 8080\n}\nEOF", expectedOutput: "variables.tf module terbuat", explanation: "Module memiliki variables.tf sendiri. Input variables mendefinisikan parameter yang bisa di-set pengguna module.", validation: [{ type: "file_exists", path: "/root/tf-lab/modules/nginx-container/variables.tf" }] },
    { id: "s2", instruction: "Buat main.tf module", why: "Resource definition di module", hint: "cat > ~/tf-lab/modules/nginx-container/main.tf << 'EOF'\nterraform {\n  required_providers {\n    docker = {\n      source  = \"kreuzwerker/docker\"\n      version = \"~> 3.0\"\n    }\n  }\n}\n\nresource \"docker_image\" \"this\" {\n  name         = \"nginx:alpine\"\n  keep_locally = true\n}\n\nresource \"docker_container\" \"this\" {\n  name  = var.name\n  image = docker_image.this.image_id\n  ports {\n    internal = 80\n    external = var.external_port\n  }\n}\nEOF", expectedOutput: "main.tf module terbuat", explanation: "Module mendefinisikan resource Docker. Pengguna module tidak perlu tahu detail implementasi.", validation: [{ type: "file_exists", path: "/root/tf-lab/modules/nginx-container/main.tf" }] },
    { id: "s3", instruction: "Buat outputs.tf module", why: "Expose informasi dari module", hint: "cat > ~/tf-lab/modules/nginx-container/outputs.tf << 'EOF'\noutput \"container_id\" {\n  value = docker_container.this.id\n}\n\noutput \"container_url\" {\n  value = \"http://localhost:${var.external_port}\"\n}\nEOF", expectedOutput: "outputs.tf module terbuat", explanation: "Output module bisa diakses dari kode yang memanggil module: module.nginx.container_url.", validation: [{ type: "file_exists", path: "/root/tf-lab/modules/nginx-container/outputs.tf" }] },
    { id: "s4", instruction: "Buat main.tf root yang panggil module", why: "Gunakan module dari root", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nprovider \"docker\" {}\n\nmodule \"web\" {\n  source        = \"./modules/nginx-container\"\n  name          = \"tf-module-web\"\n  external_port = 8083\n}\n\nmodule \"api\" {\n  source        = \"./modules/nginx-container\"\n  name          = \"tf-module-api\"\n  external_port = 8084\n}\nEOF", expectedOutput: "Root main.tf dengan dua module call", explanation: "Module dipanggil dua kali dengan parameter berbeda. Ini reusability — satu module untuk banyak instance.", validation: [{ type: "file_exists", path: "/root/tf-lab/main.tf" }] },
    { id: "s5", instruction: "Init dan apply", why: "Buat resource dari module", hint: "cd ~/tf-lab && terraform init && terraform apply -auto-approve", expectedOutput: "Dua container: tf-module-web (8083) dan tf-module-api (8084)", explanation: "Terraform membuat dua container dari module yang sama. docker ps untuk verifikasi.", validation: [{ type: "command_history", command: "terraform apply" }] },
    { id: "s6", instruction: "Cek output dari module", why: "Lihat output tiap module", hint: "cd ~/tf-lab && terraform output", expectedOutput: "module.web.container_url = http://localhost:8083, module.api.container_url = http://localhost:8084", explanation: "Output dari module diakses via module.<name>.<output_name>. Berguna untuk chaining module.", validation: [{ type: "command_history", command: "terraform output" }] },
    { id: "s7", instruction: "Destroy", why: "Cleanup", hint: "cd ~/tf-lab && terraform destroy -auto-approve", expectedOutput: "Kedua container dihapus", explanation: "Destroy menghapus semua resource dari kedua module. Satu perintah untuk cleanup lengkap.", validation: [{ type: "command_history", command: "terraform destroy" }] },
  ], 12, 200),

  lesson("Provisioners & Lifecycle", "file, remote-exec, local-exec, lifecycle rules", [
    { type: "subtitle", content: "Konfigurasi Setelah Resource Dibuat" },
    { type: "text", content: "Provisioner menjalankan script atau file copy setelah resource dibuat. Terraform memiliki tiga provisioner: file (copy file), remote-exec (run via SSH/WinRM), local-exec (run di mesin lokal). Gunakan provisioner sebagai last resort — lebih baik gunakan tool config management seperti Ansible." },
    { type: "code", content: "# Provisioner remote-exec\nresource \"aws_instance\" \"web\" {\n  ami           = \"ami-0c55b159cbfafe1f0\"\n  instance_type = \"t2.micro\"\n\n  provisioner \"remote-exec\" {\n    inline = [\n      \"sudo apt-get update -y\",\n      \"sudo apt-get install -y nginx\",\n      \"sudo systemctl start nginx\",\n    ]\n    connection {\n      type        = \"ssh\"\n      user        = \"ubuntu\"\n      private_key = file(\"~/.ssh/id_rsa\")\n      host        = self.public_ip\n    }\n  }\n}" },
    { type: "code", content: "# Lifecycle rules\nresource \"aws_instance\" \"web\" {\n  # ...\n\n  lifecycle {\n    create_before_destroy = true  # Buat baru dulu, baru hapus lama\n    prevent_destroy       = true  # Cegah penghapusan (database!)\n    ignore_changes = [\n      ami,                       # Abaikan perubahan AMI\n      tags,                      # Abaikan perubahan tag\n    ]\n  }\n}" },
    { type: "table", content: { headers: ["Lifecycle Rule", "Fungsi", "Contoh"], rows: [
      ["create_before_destroy", "Buat resource baru sebelum menghapus lama", "Zero-downtime update instance"],
      ["prevent_destroy", "Cegah penghapusan resource", "Production database — jangan hapus!"],
      ["ignore_changes", "Abaikan perubahan atribut tertentu", "Tag yang diubah oleh external process"],
    ]}},
    { type: "warning", content: "Provisioner bersifat 'last resort' — tidak declarative, error handling terbatas, dan tidak idempotent. Untuk konfigurasi server, gunakan user_data, Ansible, atau Packer daripada remote-exec." },
  ], 13, 100),

  lab("Praktek: Lifecycle & Provisioner", "local-exec, create_before_destroy, prevent_destroy", [
    { id: "s1", instruction: "Buat main.tf dengan local-exec", why: "Jalankan script lokal setelah resource", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nresource \"local_file\" \"readme\" {\n  filename = \"/tmp/terraform-readme.txt\"\n  content  = \"Infrastructure created by Terraform\"\n\n  provisioner \"local-exec\" {\n    command = \"echo 'File created at \\$(date)' >> /tmp/terraform-readme.txt\"\n  }\n}\nEOF", expectedOutput: "main.tf dengan provisioner", explanation: "local-exec menjalankan perintah di mesin lokal (bukan di resource). Berguna untuk logging, notifikasi, atau trigger.", validation: [{ type: "file_exists", path: "/root/tf-lab/main.tf" }] },
    { id: "s2", instruction: "Apply dan verifikasi output", why: "Lihat efek provisioner", hint: "cd ~/tf-lab && terraform apply -auto-approve && cat /tmp/terraform-readme.txt", expectedOutput: "File dengan konten + timestamp", explanation: "Provisioner local-exec menambahkan timestamp ke file. Setiap apply akan menambah baris baru.", validation: [{ type: "command_history", command: "terraform apply" }] },
    { id: "s3", instruction: "Test lifecycle create_before_destroy", why: "Zero-downtime update", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nresource \"local_file\" \"readme\" {\n  filename = \"/tmp/terraform-readme.txt\"\n  content  = \"Updated content v2\"\n\n  lifecycle {\n    create_before_destroy = true\n  }\n\n  provisioner \"local-exec\" {\n    command = \"echo 'Updated at \\$(date)' >> /tmp/terraform-readme.txt\"\n  }\n}\nEOF", expectedOutput: "main.tf dengan lifecycle rule", explanation: "create_before_destroy: file baru dibuat dulu, baru yang lama dihapus. Mencegah downtime — file selalu ada.", validation: [{ type: "command_history", command: "cat" }] },
    { id: "s4", instruction: "Apply dengan lifecycle", why: "Lihat ordering create before destroy", hint: "cd ~/tf-lab && terraform apply -auto-approve", expectedOutput: "Resource dibuat, file berisi 'Updated content v2' + timestamp", explanation: "Terraform membuat resource baru (dengan content v2) sebelum menghancurkan yang lama. File selalu tersedia selama proses.", validation: [{ type: "command_history", command: "terraform apply" }] },
    { id: "s5", instruction: "Test prevent_destroy", why: "Cegah penghapusan resource penting", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nresource \"local_file\" \"readme\" {\n  filename = \"/tmp/terraform-readme.txt\"\n  content  = \"JANGAN HAPUS!\"\n\n  lifecycle {\n    prevent_destroy = true\n  }\n}\nEOF", expectedOutput: "main.tf dengan prevent_destroy", explanation: "prevent_destroy mencegah terraform destroy menghapus resource. Berguna untuk database production.", validation: [{ type: "command_history", command: "cat" }] },
    { id: "s6", instruction: "Coba destroy — harus error", why: "Bukti prevent_destroy bekerja", hint: "cd ~/tf-lab && terraform destroy -auto-approve 2>&1 | head -15", expectedOutput: "Error: Instance cannot be destroyed", explanation: "prevent_destroy menyebabkan error saat destroy. Resource dilindungi. Untuk menghapus, hapus dulu prevent_destroy dari kode.", validation: [{ type: "command_history", command: "terraform destroy" }] },
    { id: "s7", instruction: "Hapus prevent_destroy dan cleanup", why: "Final cleanup", hint: "cat > ~/tf-lab/main.tf << 'EOF'\nresource \"local_file\" \"readme\" {\n  filename = \"/tmp/terraform-readme.txt\"\n  content  = \"Cleanup\"\n}\nEOF\ncd ~/tf-lab && terraform apply -auto-approve && terraform destroy -auto-approve", expectedOutput: "Resource dihapus setelah prevent_destroy dicabut", explanation: "Setelah prevent_destroy dihapus, destroy bisa dilakukan. rm -rf ~/tf-lab untuk bersihkan semua.", validation: [{ type: "command_history", command: "terraform destroy" }] },
  ], 14, 200),

  lesson("Terraform in CI/CD", "GitOps, plan in PR, apply in pipeline, Terragrunt", [
    { type: "subtitle", content: "IaC + CI/CD = Automasi Total" },
    { type: "text", content: "Kekuatan sejati IaC muncul ketika digabung dengan CI/CD. Setiap PR ke branch main menjalankan terraform plan, dan merge ke main menjalankan terraform apply. Ini adalah fondasi GitOps untuk infrastruktur." },
    { type: "code", content: "# GitHub Actions — Terraform CI/CD\nname: 'Terraform'\n\non:\n  pull_request:\n    branches: [main]\n  push:\n    branches: [main]\n\njobs:\n  terraform:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n\n      - uses: hashicorp/setup-terraform@v3\n        with:\n          terraform_version: 1.7\n\n      - name: Terraform Init\n        run: terraform init\n\n      - name: Terraform Format\n        run: terraform fmt -check\n\n      - name: Terraform Plan (PR)\n        if: github.event_name == 'pull_request'\n        run: terraform plan -no-color\n        continue-on-error: true\n\n      - name: Terraform Apply (Push)\n        if: github.event_name == 'push' && github.ref == 'refs/heads/main'\n        run: terraform apply -auto-approve -no-color" },
    { type: "grid", content: [
      { title: "Terragrunt", desc: "Wrapper Terraform: DRY configuration, remote state otomatis, multi-environment.", icon: "🔧" },
      { title: "Atlantis", desc: "Terraform PR Automation: plan/apply via PR comments. Self-hosted.", icon: "🤖" },
      { title: "Terraform Cloud", desc: "Managed: remote runs, policy, cost estimation, team management.", icon: "☁️" },
      { title: "Spacelift", desc: "Alternatif TFC: GitOps, policy as code, multi-IaC support.", icon: "🚀" },
    ]},
    { type: "info", content: "Best practice: jangan simpan AWS credentials di repo! Gunakan OIDC (OpenID Connect) antara GitHub dan AWS. Setup Terraform Cloud atau Atlantis untuk approval workflow. Selalu jalankan plan di PR agar tim bisa review perubahan." },
  ], 15, 100),

  // ═══════════════════════════════════════════
  // PART 4: BEYOND TERRAFORM
  // ═══════════════════════════════════════════

  lesson("Pulumi & Alternative IaC", "General purpose IaC, Crossplane, CDKTF", [
    { type: "subtitle", content: "Ekosistem IaC Modern" },
    { type: "text", content: "Terraform dominan, tapi ada alternatif menarik. Pulumi menggunakan bahasa pemrograman umum (TS, Python, Go). Crossplane membawa IaC ke dalam Kubernetes. CDKTF (CDK for Terraform) menggabungkan Terraform dengan programming." },
    { type: "table", content: { headers: ["Tool", "Bahasa", "Kelebihan"], rows: [
      ["Terraform", "HCL", "Mature, multi-cloud, komunitas besar"],
      ["Pulumi", "TS, Python, Go, C#", "Programming real: loops, functions, testing"],
      ["CDKTF", "TS, Python, Java, C#", "Terraform provider + programming constructs"],
      ["Crossplane", "Kubernetes CRDs", "Manage infrastruktur via kubectl. GitOps native"],
      ["OpenTofu", "HCL", "Terraform fork open source (Linux Foundation)"],
    ]}},
    { type: "code", content: "# Pulumi (TypeScript)\nimport * as aws from \"@pulumi/aws\"\n\nconst bucket = new aws.s3.Bucket(\"my-bucket\", {\n  website: { indexDocument: \"index.html\" }\n})\n\n// Real programming: loop, condition, function\nconst env = process.env.ENV || \"dev\"\nconst instanceType = env === \"prod\" ? \"t2.medium\" : \"t2.micro\"\n\nexport const bucketName = bucket.id" },
    { type: "code", content: "# Crossplane (Kubernetes CRD)\napiVersion: s3.aws.upbound.io/v1beta1\nkind: Bucket\nmetadata:\n  name: my-crossplane-bucket\nspec:\n  forProvider:\n    region: us-east-1\n  providerConfigRef:\n    name: aws-provider" },
    { type: "info", content: "OpenTofu adalah fork Terraform di bawah Linux Foundation, dibuat setelah HashiCorp mengubah lisensi BSL. OpenTofu 100% compatible dengan provider Terraform. Pilih sesuai preferensi: OpenTofu untuk open source purity, Terraform untuk HashiCorp ecosystem." },
  ], 16, 100),

  lesson("Infrastructure Testing & Policy", "Terratest, Sentinel, OPA, compliance as code", [
    { type: "subtitle", content: "Infrastruktur yang Teruji" },
    { type: "text", content: "Sama seperti aplikasi, infrastruktur perlu di-test. Terratest (Go library) memungkinkan integration test untuk Terraform. Sentinel (HashiCorp) dan OPA (Open Policy Agent) menerapkan policy: 'pastikan semua S3 bucket terenkripsi'." },
    { type: "code", content: "# Terratest (Go) — integration test\nfunc TestTerraformWebApp(t *testing.T) {\n  terraformOptions := &terraform.Options{\n    TerraformDir: \"../examples/web-app\",\n    Vars: map[string]interface{}{\n      \"environment\": \"test\",\n    },\n  }\n\n  // Destroy after test\n  defer terraform.Destroy(t, terraformOptions)\n\n  // Apply\n  terraform.InitAndApply(t, terraformOptions)\n\n  // Test: cek HTTP response\n  url := terraform.Output(t, terraformOptions, \"url\")\n  resp, _ := http.Get(url)\n  assert.Equal(t, 200, resp.StatusCode)\n}" },
    { type: "code", content: "# OPA/Rego policy — semua S3 bucket harus encrypted\npackage terraform\n\ndeny[msg] {\n  resource := input.resource_changes[_]\n  resource.type == \"aws_s3_bucket\"\n  not resource.change.after.server_side_encryption_configuration\n  msg := sprintf(\n    \"Bucket %v harus punya encryption\",\n    [resource.change.after.bucket]\n  )\n}" },
    { type: "table", content: { headers: ["Tool", "Fungsi"], rows: [
      ["Terratest", "Go library untuk integration test Terraform"],
      ["OPA (Rego)", "Policy as code — enforce rules sebelum apply"],
      ["Sentinel", "HashiCorp's policy framework (Terraform Cloud)"],
      ["tfsec", "Static analysis — cari misconfiguration di HCL"],
      ["Checkov", "SAST untuk Terraform, CloudFormation, K8s"],
    ]}},
    { type: "info", content: "tfsec adalah static analysis tool untuk Terraform. Integration: tfsec di CI/CD akan mendeteksi: S3 bucket tanpa encryption, security group terlalu terbuka, IAM policy terlalu permisif. Jalankan sebagai bagian dari pipeline." },
  ], 17, 100),

  exam("Ujian Akhir: IaC Mastery", "20 soal komprehensif Infrastructure as Code", { questions: [
    { question: "Apa itu Infrastructure as Code?", options: ["Mengelola infrastruktur melalui file konfigurasi — bukan manual UI/SSH", "Menulis kode untuk aplikasi", "Mengelola server via SSH", "Menggunakan cloud provider"], correctIndex: 0, explanation: "IaC membawa software engineering (version control, code review, CI/CD) ke infrastruktur. File konfigurasi = single source of truth." },
    { question: "Apa fungsi terraform init?", options: ["Download provider dan module, inisialisasi backend", "Membuat resource", "Menghapus resource", "Menformat kode"], correctIndex: 0, explanation: "terraform init wajib sebelum plan/apply. Mendownload provider, module, dan setup backend." },
    { question: "Apa perbedaan terraform plan dan terraform apply?", options: ["Plan = dry run preview, Apply = eksekusi perubahan", "Sama saja", "Plan diperlukan sebelum destroy", "Apply hanya untuk production"], correctIndex: 0, explanation: "Plan menunjukkan apa yang akan berubah tanpa mengubah apapun. Apply mengeksekusi perubahan yang direncanakan." },
    { question: "Apa itu state file (terraform.tfstate)?", options: ["JSON yang menyimpan mapping antara kode dan resource nyata", "Konfigurasi provider", "Log file", "Variable definitions"], correctIndex: 0, explanation: "State adalah source of truth Terraform. Berisi ID resource, atribut, dan dependency. Jangan commit ke Git — berisi sensitive data." },
    { question: "Mengapa remote backend penting untuk kolaborasi tim?", options: ["Sharing state + locking mencegah concurrent apply", "Lebih cepat", "Lebih murah", "Otomatis backup"], correctIndex: 0, explanation: "Remote backend (S3+DynamoDB, GCS, TFC) memungkinkan tim berbagi state dan locking mencegah dua orang apply bersamaan." },
    { question: "Apa fungsi variable di Terraform?", options: ["Parameterisasi konfigurasi untuk environment berbeda", "Menyimpan state", "Mendefinisikan resource", "Output values"], correctIndex: 0, explanation: "Variable membuat konfigurasi reusable: var.environment menentukan nilai untuk dev/staging/prod." },
    { question: "Apa itu data source di Terraform?", options: ["Membaca informasi resource yang sudah ada di luar Terraform", "Membuat resource baru", "Menghapus resource", "Mengubah tipe resource"], correctIndex: 0, explanation: "Data source membaca atribut resource existing. Contoh: data \"aws_vpc\" \"existing\" {} untuk mendapatkan VPC ID yang sudah ada." },
    { question: "Apa fungsi output di Terraform?", options: ["Mengekspos nilai resource setelah apply untuk digunakan kode lain", "Variable definition", "Logging", "Error handling"], correctIndex: 0, explanation: "Output menampilkan nilai setelah apply. Bisa diakses module lain atau script: terraform output -raw instance_ip." },
    { question: "Apa keuntungan utama menggunakan module Terraform?", options: ["Reusability — package infrastruktur standar dengan versioning", "Lebih cepat", "Lebih murah", "Tidak perlu provider"], correctIndex: 0, explanation: "Module mengemas resource terkait (VPC, web server). Bisa di-version dan di-share via Registry. DRY untuk infrastruktur." },
    { question: "Apa fungsi lifecycle.create_before_destroy?", options: ["Buat resource baru sebelum menghapus yang lama — zero downtime", "Cegah penghapusan", "Abaikan perubahan", "Membuat backup"], correctIndex: 0, explanation: "create_before_destroy memastikan resource baru dibuat dulu sebelum yang lama dihapus. Penting untuk zero-downtime deployment." },
    { question: "Apa risiko utama provisioner remote-exec?", options: ["Tidak declarative, error handling terbatas, tidak idempotent", "Lebih lambat", "Lebih mahal", "Tidak secure"], correctIndex: 0, explanation: "Provisioner adalah 'last resort'. Gunakan user_data, Ansible, atau Packer untuk konfigurasi server." },
    { question: "Apa fungsi terraform import?", options: ["Memasukkan resource existing ke dalam state Terraform", "Membuat resource baru", "Mengekspor state", "Mengunduh provider"], correctIndex: 0, explanation: "terraform import mengadopsi resource yang sudah ada (dibuat manual) ke dalam manajemen Terraform." },
    { question: "Apa perbedaan Terraform dan Ansible?", options: ["Terraform declarative provisioning, Ansible procedural config mgmt", "Sama saja", "Ansible untuk cloud", "Terraform lebih baru"], correctIndex: 0, explanation: "Terraform: declarative — deskripsikan state akhir. Ansible: procedural — tulis langkah mencapai state." },
    { question: "Apa itu OpenTofu?", options: ["Terraform fork open source di bawah Linux Foundation", "Cloud provider", "Module registry", "Testing tool"], correctIndex: 0, explanation: "OpenTofu adalah fork Terraform setelah lisensi BSL. 100% kompatibel dengan provider Terraform. Dikelola Linux Foundation." },
    { question: "Apa fungsi Pulumi dibanding Terraform?", options: ["Menggunakan bahasa pemrograman umum (TS, Python, Go) — programming real", "Lebih cepat", "Lebih murah", "Hanya untuk AWS"], correctIndex: 0, explanation: "Pulumi menggunakan bahasa pemrograman: loops, functions, classes. Real programming power untuk infrastruktur." },
    { question: "Apa itu Terratest?", options: ["Go library untuk integration test infrastruktur Terraform", "Static analysis tool", "Policy engine", "Module registry"], correctIndex: 0, explanation: "Terratest memungkinkan Anda menulis test: apply Terraform, test resource (HTTP, SSH), lalu destroy." },
    { question: "Apa fungsi OPA (Open Policy Agent) di IaC?", options: ["Policy as code — enforce aturan sebelum apply (contoh: S3 harus encrypted)", "Testing tool", "Module manager", "State backend"], correctIndex: 0, explanation: "OPA menggunakan bahasa Rego untuk mendefinisikan policy. Contoh: semua S3 bucket harus punya encryption." },
    { question: "Bagaimana Terraform tahu resource apa yang perlu diubah?", options: ["Membandingkan state (tfstate) dengan kode (.tf) — delta detection", "Membaca dari cloud API", "Menggunakan AI", "User menentukan manual"], correctIndex: 0, explanation: "Terraform membandingkan desired state (kode) dengan actual state (tfsate). Perbedaan = perubahan yang perlu diterapkan." },
    { question: "Apa fungsi backend di Terraform?", options: ["Menyimpan state dan operasi locking", "Provider configuration", "Variable storage", "Module registry"], correctIndex: 0, explanation: "Backend menentukan di mana state disimpan dan locking. Local = file lokal, S3 = remote, Terraform Cloud = managed." },
    { question: "Apa best practice untuk mengelola multi-environment (dev/staging/prod)?", options: ["Direktori terpisah per environment dengan variable berbeda", "Satu file untuk semua environment", "Module per environment", "Terraform workspace"], correctIndex: 0, explanation: "Best practice: direktori terpisah (dev/, staging/, prod/) atau git branch per environment. Masing-masing punya state sendiri." },
  ],
  steps: [
    {
      id: "exam-iac-1",
      instruction: "Buat file 'main.tf' dengan provider 'local' dan resource 'local_file' bernama 'example' dengan content 'Hello IaC' dan filename '/tmp/hello.txt'.",
      hint: "cat > main.tf << 'EOF'\nterraform {\n  required_providers {\n    local = {\n      source = \"hashicorp/local\"\n      version = \"2.5.2\"\n    }\n  }\n}\n\nresource \"local_file\" \"example\" {\n  content  = \"Hello IaC\"\n  filename = \"/tmp/hello.txt\"\n}\nEOF",
      why: "Terraform file utama mendefinisikan provider dan resource yang akan dibuat.",
      expectedOutput: "File main.tf dengan provider local dan resource local_file",
      explanation: "resource = apa yang dibuat. local_file adalah resource sederhana yang membuat file lokal. filename = path file output."
    },
    {
      id: "exam-iac-2",
      instruction: "Buat file 'variables.tf' dengan variable 'file_content' bertipe string dengan default 'Hello from Terraform' dan deskripsi 'Content of the file'.",
      hint: "cat > variables.tf << 'EOF'\nvariable \"file_content\" {\n  description = \"Content of the file\"\n  type        = string\n  default     = \"Hello from Terraform\"\n}\nEOF",
      why: "Variables membuat konfigurasi reusable dan parameterized.",
      expectedOutput: "File variables.tf dengan variable file_content",
      explanation: "Variable bisa di-override via terraform.tfvars, environment variable (TF_VAR_file_content), atau -var flag."
    },
    {
      id: "exam-iac-3",
      instruction: "Ubah main.tf agar filename menggunakan var.file_content sebagai content. Juga buat 'outputs.tf' dengan output 'file_path' yang menampilkan filename.",
      hint: "cat > main.tf << 'EOF'\nterraform {\n  required_providers {\n    local = {\n      source = \"hashicorp/local\"\n      version = \"2.5.2\"\n    }\n  }\n}\n\nresource \"local_file\" \"example\" {\n  content  = var.file_content\n  filename = \"/tmp/hello.txt\"\n}\nEOF\n\ncat > outputs.tf << 'EOF'\noutput \"file_path\" {\n  value = local_file.example.filename\n}\n\noutput \"file_content\" {\n  value = local_file.example.content\n}\nEOF",
      why: "Output mengekspos nilai setelah apply untuk digunakan script atau module lain.",
      expectedOutput: "main.tf menggunakan var.file_content dan outputs.tf mengekspos file_path + file_content",
      explanation: "Output bisa diakses: terraform output -raw file_path. Berguna untuk pass nilai ke script lain."
    },
    {
      id: "exam-iac-4",
      instruction: "Inisialisasi Terraform (terraform init) lalu jalankan terraform plan untuk melihat apa yang akan dibuat.",
      hint: "terraform init && terraform plan",
      why: "terraform init mendownload provider, terraform plan menunjukkan perubahan tanpa mengeksekusi.",
      expectedOutput: "Provider terdownload dan plan menunjukkan resource akan dibuat",
      explanation: "terraform init = setup (sekali). terraform plan = dry run yang menunjukkan: create (biru), destroy (merah), modify (kuning)."
    },
    {
      id: "exam-iac-5",
      instruction: "Terapkan konfigurasi dengan terraform apply -auto-approve, lalu verifikasi file yang dibuat.",
      hint: "terraform apply -auto-approve && cat /tmp/hello.txt",
      why: "terraform apply mengeksekusi perubahan. -auto-approve skip konfirmasi manual.",
      expectedOutput: "File /tmp/hello.txt berisi 'Hello from Terraform'",
      explanation: "Terraform membuat resource sesuai state file. Setelah apply, file /tmp/hello.txt berisi konten dari variable."
    },
  ] }, 18, 300),
]

export default {
  title: "Infrastructure as Code",
  desc: "Terraform, state management, modules, CI/CD, testing, policy",
  order: 10,
  xpReward: 2000,
  scenarios,
}
