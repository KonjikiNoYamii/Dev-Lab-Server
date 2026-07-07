import { prisma, createModule } from "./helpers"
import type { ModuleDef } from "./helpers"

import fundamentals_01_cli_terminal from "./modules/fundamentals/01-cli-terminal.ts"
import fundamentals_02_computational_thinking from "./modules/fundamentals/02-computational-thinking.ts"
import fundamentals_03_version_control_git from "./modules/fundamentals/03-version-control-git.ts"
import fundamentals_04_variables_data_types from "./modules/fundamentals/04-variables-data-types.ts"
import fundamentals_05_control_flow from "./modules/fundamentals/05-control-flow.ts"
import fundamentals_06_functions_modularization from "./modules/fundamentals/06-functions-modularization.ts"
import fundamentals_07_data_structures from "./modules/fundamentals/07-data-structures.ts"
import fundamentals_08_debugging_error_handling from "./modules/fundamentals/08-debugging-error-handling.ts"
import fundamentals_09_sql_database from "./modules/fundamentals/09-sql-database.ts"
import fundamentals_10_oop_basics from "./modules/fundamentals/10-oop-basics.ts"
import fundamentals_11_file_io_external_data from "./modules/fundamentals/11-file-io-external-data.ts"
import fundamentals_12_clean_code_testing_project from "./modules/fundamentals/12-clean-code-testing-project.ts"
import devops_01_pengenalan_devops from "./modules/devops/01-pengenalan-devops.ts"
import devops_02_linux_fundamentals from "./modules/devops/02-linux-fundamentals.ts"
import devops_03_git_collaboration from "./modules/devops/03-git-collaboration.ts"
import devops_04_docker_container from "./modules/devops/04-docker-container.ts"
import devops_05_container_networking_storage from "./modules/devops/05-container-networking-storage.ts"
import devops_06_ci_cd_pipeline from "./modules/devops/06-ci-cd-pipeline.ts"
import devops_07_monitoring_observability from "./modules/devops/07-monitoring-observability.ts"
import devops_08_kubernetes_dasar from "./modules/devops/08-kubernetes-dasar.ts"
import devops_09_advanced_docker from "./modules/devops/09-advanced-docker.ts"
import devops_10_infrastructure_as_code from "./modules/devops/10-infrastructure-as-code.ts"
import devops_11_configuration_management from "./modules/devops/11-configuration-management.ts"
import devops_12_logging_elk_stack from "./modules/devops/12-logging-elk-stack.ts"
import devops_13_bash_scripting from "./modules/devops/13-bash-scripting.ts"
import devops_14_python_untuk_devops from "./modules/devops/14-python-untuk-devops.ts"
import devops_15_gitops_argocd from "./modules/devops/15-gitops-argocd.ts"
import networking_01_tcp_ip_osi_model from "./modules/networking/01-tcp-ip-osi-model.ts"
import networking_02_ip_addressing_subnetting from "./modules/networking/02-ip-addressing-subnetting.ts"
import networking_03_dns_dhcp from "./modules/networking/03-dns-dhcp.ts"
import networking_04_http_api from "./modules/networking/04-http-api.ts"
import networking_05_routing_switching from "./modules/networking/05-routing-switching.ts"
import networking_06_firewall_security from "./modules/networking/06-firewall-security.ts"
import networking_07_network_troubleshooting from "./modules/networking/07-network-troubleshooting.ts"
import networking_08_load_balancing_high_availability from "./modules/networking/08-load-balancing-high-availability.ts"
import networking_09_network_automation from "./modules/networking/09-network-automation.ts"
import networking_10_cloud_networking from "./modules/networking/10-cloud-networking.ts"
import networking_11_ipv6 from "./modules/networking/11-ipv6.ts"
import networking_12_sdn_network_virtualization from "./modules/networking/12-sdn-network-virtualization.ts"
import networking_13_cloud_networking_aws_gcp from "./modules/networking/13-cloud-networking-aws-gcp.ts"
import security_01_security_fundamentals from "./modules/security/01-security-fundamentals.ts"
import security_02_web_application_security from "./modules/security/02-web-application-security.ts"
import security_03_sql_injection from "./modules/security/03-sql-injection.ts"
import security_04_xss_csrf_client_attacks from "./modules/security/04-xss-csrf-client-attacks.ts"
import security_05_network_security_ids from "./modules/security/05-network-security-ids.ts"
import security_06_cryptography from "./modules/security/06-cryptography.ts"
import security_07_log_analysis_incident_response from "./modules/security/07-log-analysis-incident-response.ts"
import security_08_system_hardening from "./modules/security/08-system-hardening.ts"
import security_09_malware_analysis from "./modules/security/09-malware-analysis.ts"
import security_10_penetration_testing from "./modules/security/10-penetration-testing.ts"
import security_11_osint_reconnaissance from "./modules/security/11-osint-reconnaissance.ts"
import security_12_cloud_security from "./modules/security/12-cloud-security.ts"
import security_13_devsecops from "./modules/security/13-devsecops.ts"

async function main() {
  // ONLY delete content data (scenarios, modules, tracks) — never user data!
  // This preserves all user progress, XP, badges, quests, sessions, comments.
  // Using upsert-based approach so existing track IDs stay stable.

  const upsertTrack = async (slug: string, name: string, desc: string, icon: string, order: number) => {
    return prisma.track.upsert({
      where: { slug },
      update: { name, desc, icon, order },
      create: { slug, name, desc, icon, order },
    })
  }

  const fundamentals = await upsertTrack("fundamentals", "Fondasi Pemrograman", "Terminal, CLI, Python, algoritma, struktur data, OOP, database, dan proyek akhir — dari nol sampai siap memilih spesialisasi", "terminal", 1)
  const devops = await upsertTrack("devops", "DevOps", "Container, CI/CD, Monitoring, IaC, dan otomatisasi infrastruktur modern", "devops", 2)
  const networking = await upsertTrack("networking", "Networking", "TCP/IP, subnetting, routing, firewall, dan troubleshooting jaringan", "networking", 3)
  const security = await upsertTrack("security", "Security", "Web security, cryptography, penetration testing, dan DevSecOps", "security", 4)

  const trackModules: Record<string, ModuleDef[]> = {
    fundamentals: [
      fundamentals_01_cli_terminal,
      fundamentals_02_computational_thinking,
      fundamentals_03_version_control_git,
      fundamentals_04_variables_data_types,
      fundamentals_05_control_flow,
      fundamentals_06_functions_modularization,
      fundamentals_07_data_structures,
      fundamentals_08_debugging_error_handling,
      fundamentals_09_sql_database,
      fundamentals_10_oop_basics,
      fundamentals_11_file_io_external_data,
      fundamentals_12_clean_code_testing_project,
    ],
    devops: [
      devops_01_pengenalan_devops,
      devops_02_linux_fundamentals,
      devops_03_git_collaboration,
      devops_04_docker_container,
      devops_05_container_networking_storage,
      devops_06_ci_cd_pipeline,
      devops_07_monitoring_observability,
      devops_08_kubernetes_dasar,
      devops_09_advanced_docker,
      devops_10_infrastructure_as_code,
      devops_11_configuration_management,
      devops_12_logging_elk_stack,
      devops_13_bash_scripting,
      devops_14_python_untuk_devops,
      devops_15_gitops_argocd,
    ],
    networking: [
      networking_01_tcp_ip_osi_model,
      networking_02_ip_addressing_subnetting,
      networking_03_dns_dhcp,
      networking_04_http_api,
      networking_05_routing_switching,
      networking_06_firewall_security,
      networking_07_network_troubleshooting,
      networking_08_load_balancing_high_availability,
      networking_09_network_automation,
      networking_10_cloud_networking,
      networking_11_ipv6,
      networking_12_sdn_network_virtualization,
      networking_13_cloud_networking_aws_gcp,
    ],
    security: [
      security_01_security_fundamentals,
      security_02_web_application_security,
      security_03_sql_injection,
      security_04_xss_csrf_client_attacks,
      security_05_network_security_ids,
      security_06_cryptography,
      security_07_log_analysis_incident_response,
      security_08_system_hardening,
      security_09_malware_analysis,
      security_10_penetration_testing,
      security_11_osint_reconnaissance,
      security_12_cloud_security,
      security_13_devsecops,
    ],
  }

  for (const [slug, modules] of Object.entries(trackModules)) {
    const track = slug === "fundamentals" ? fundamentals : slug === "devops" ? devops : slug === "networking" ? networking : security
    for (const mod of modules) {
      await createModule(track.id, mod.title, mod.desc, mod.order, mod.xpReward, mod.scenarios)
    }
  }

  const totalScenarios = await prisma.scenario.count()
  console.log(`Seed data berhasil! ${totalScenarios} scenarios`)

  // Seeding Tech Hub Articles
  const techArticles = [
    {
      title: "Mengenal Docker Init: Solusi Dockerizing Project Instan",
      content: "Docker memperkenalkan perintah `docker init` mulai dari versi 24. Perintah interaktif ini membantu developer membuat file `Dockerfile`, `.dockerignore`, dan `docker-compose.yml` secara otomatis berdasarkan tipe bahasa pemrograman proyek Anda. Fitur ini mempercepat workflow containerization tanpa perlu menulis konfigurasi dari nol.",
      quizQuestion: "Perintah interaktif apakah yang digunakan untuk menginisialisasi Docker konfigurasi otomatis?",
      quizOptions: JSON.stringify(["docker setup", "docker build init", "docker init", "docker create-config"]),
      quizCorrectIndex: 2,
    },
    {
      title: "Kubernetes v1.30: Fitur Cel (Common Expression Language) untuk Validasi",
      content: "Pada update Kubernetes terbaru v1.30, integrasi CEL (Common Expression Language) sudah berstatus Stable. Ini memungkinkan developer membuat aturan validasi skema CustomResourceDefinition (CRD) secara langsung di dalam deklarasi YAML tanpa memerlukan Admission Webhook eksternal yang rumit.",
      quizQuestion: "Bahasa ekspresi apa yang sekarang Stable digunakan untuk validasi CRD di K8s v1.30?",
      quizOptions: JSON.stringify(["CEL (Common Expression Language)", "RegEx", "JSON Schema", "YAML Expressions"]),
      quizCorrectIndex: 0,
    },
    {
      title: "Apa itu GitOps dan Mengapa ArgoCD Populer?",
      content: "GitOps adalah metodologi continuous delivery yang menggunakan Git sebagai 'single source of truth' untuk deklarasi infrastruktur sistem. ArgoCD bertindak sebagai controller Kubernetes yang menyinkronkan status kluster dengan repositori Git secara berkala. Jika ada perbedaan konfigurasi, ArgoCD akan melakukan auto-sync agar kluster kembali stabil.",
      quizQuestion: "Manakah konsep utama yang mendasari metodologi GitOps?",
      quizOptions: JSON.stringify(["Git sebagai repositori kode saja", "Git sebagai 'single source of truth' deklarasi infrastruktur", "Menggunakan Jenkins untuk deploy langsung", "Melakukan SSH manual ke server"]),
      quizCorrectIndex: 1,
    }
  ]

  for (const art of techArticles) {
    const existing = await prisma.techArticle.findFirst({ where: { title: art.title } })
    if (!existing) {
      await prisma.techArticle.create({ data: art })
    }
  }
  console.log("Seed data Tech Hub Articles berhasil!")
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
