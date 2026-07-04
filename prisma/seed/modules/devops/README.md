# DevOps Track — Curriculum Roadmap

## Visi
Lulusan DevOps mampu merancang, membangun, dan mengelola infrastruktur modern berbasis container secara profesional — dari development hingga production-grade deployment.

## Track Credential — Level Progression

| Level | Skor | Kompetensi |
|-------|------|------------|
| Bronze (50-69) | Menguasai dasar container dan pipeline sederhana |
| Silver (70-84) | Mampu mendesain multi-service architecture dan CI/CD |
| Gold (85-94) | Siap production: monitoring, security, HA |
| Platinum (95-100) | Expert: GitOps, IaC, observability end-to-end |

---

## Modul 1: Pengenalan DevOps (6 skenario) ⬜ Belum di-expand
**Deskripsi:** Filosofi, prinsip, budaya, dan toolchain DevOps  
**Target:** ~20 skenario

| Skill | Current | Target |
|-------|---------|--------|
| DevOps culture & CALMS | ✅ 3 lesson | 8 lesson |
| Git dasar & workflow | ✅ 1 lab | 3 lab |
| Toolchain ecosystem | ✅ 1 lab | 2 lab |
| DORA metrics | ➖ | 2 lesson |
| Ujian akhir | ✅ 1 quiz | 1 exam |

---

## Modul 2: Linux Fundamentals (10 skenario) ⬜ Belum di-expand
**Deskripsi:** Command line, file system, process, permission, shell scripting dasar  
**Target:** ~20 skenario

| Skill | Current | Target |
|-------|---------|--------|
| Linux command line | ✅ 3 lesson | 6 lesson |
| File system & permissions | ✅ 2 lab | 4 lab |
| Process management | ✅ 1 lab | 2 lab |
| Networking & package mgmt | ✅ 1 quiz | 2 lesson + lab |
| Shell scripting dasar | ✅ 1 lesson | 2 lesson |
| Ujian akhir | ➖ | 1 exam |

---

## Modul 3: Git & Collaboration (6 skenario) ⬜ Belum di-expand
**Deskripsi:** Branching strategy, code review, collaboration workflow  
**Target:** ~16 skenario

| Skill | Current | Target |
|-------|---------|--------|
| Git branching strategies | ✅ 2 lesson | 4 lesson |
| Advanced Git (rebase, cherry-pick, bisect) | ✅ 1 lab | 3 lab |
| Pull request & code review | ✅ 1 lab | 2 lab |
| Git hooks & automation | ➖ | 2 lab |
| Ujian akhir | ✅ 1 quiz | 1 exam |

---

## Modul 4: Docker Container (24 skenario) ✅ COMPLETE
**Deskripsi:** Fundamental containerization, Dockerfile, image management, Compose, security, registry  
**Target tercapai:** 24 skenario

| Part | Skenario | Type |
|------|----------|------|
| Foundations (1-6) | Konsep Docker, arsitektur, lab container pertama, image layers, lab images, kuis | 3 lesson, 2 lab, 1 quiz |
| Dockerfiles (7-10) | Dockerfile fundamental, lab build, best practices, multi-stage lab | 2 lesson, 2 lab |
| Data & Networking (11-14) | Volumes, volumes lab, networking, networking lab | 2 lesson, 2 lab |
| Compose (15-18) | Compose, fullstack lab, production readiness, production lab | 2 lesson, 2 lab |
| Security & Registry (19-23) | Security, scan lab, registry, private registry lab, kuis | 2 lesson, 2 lab, 1 quiz |
| Ujian Akhir (24) | 20 soal Docker mastery | 1 exam |

---

## Modul 5: Container Networking & Storage (21 skenario) ✅ COMPLETE
**Deskripsi:** Network driver, port mapping, DNS, storage driver, volume management, backup  
**Target tercapai:** 21 skenario

| Part | Skenario | Type |
|------|----------|------|
| Networking Fundamentals (1-6) | Driver deep dive, custom bridge lab, port mapping, port lab, DNS, kuis | 3 lesson, 2 lab, 1 quiz |
| Advanced Networking (7-9) | Network isolation, multi-tier isolation lab, troubleshooting | 2 lesson, 1 lab |
| Storage Drivers (10-13) | Storage drivers, inspection lab, volume plugins, NFS driver lab | 2 lesson, 2 lab |
| Advanced Storage (14-18) | Backup/restore strategy, backup lab, stateful apps, PostgreSQL lab, storage kuis | 2 lesson, 2 lab, 1 quiz |
| Integration (19-21) | Best practices, full stack lab, ujian akhir 20 soal | 1 lesson, 1 lab, 1 exam |

---

## Modul 6: CI/CD Pipeline (19 skenario) ✅ COMPLETE
**Deskripsi:** CI/CD konsep, GitHub Actions, deployment strategies, security, GitOps  
**Target tercapai:** 19 skenario

| Part | Skenario | Type |
|------|----------|------|
| Foundations (1-6) | Apa itu CI/CD, lab pipeline, tool comparison, lab workflow, stages, kuis | 3 lesson, 2 lab, 1 quiz |
| Build & Security (7-10) | Docker build via CI, lab build & push, security, lab scanning | 2 lesson, 2 lab |
| Deployment (11-14) | Deployment strategies, lab blue-green, monitoring, kuis | 2 lesson, 1 lab, 1 quiz |
| Advanced (15-18) | Monorepo, lab conditional pipeline, GitOps, kuis | 2 lesson, 1 lab, 1 quiz |
| Ujian Akhir (19) | 20 soal CI/CD mastery | 1 exam |

---

## Modul 7: Monitoring & Observability (2 skenario) 🔴 AKAN DI-EXPAND
**Deskripsi:** Metrik, log, tracing, alerting  
**Target:** ~20 skenario

| Skill | Current | Target |
|-------|---------|--------|
| Monitoring concepts (USE/RED methods) | ➖ | 2 lesson |
| Prometheus & metrics | ➖ | 2 lesson + 2 lab |
| Grafana dashboarding | ➖ | 1 lesson + 2 lab |
| Log management (Loki, ELK) | ✅ 1 lesson | 2 lesson + 1 lab |
| Distributed tracing (Jaeger, Tempo) | ➖ | 2 lesson + 1 lab |
| Alerting & on-call (Alertmanager) | ➖ | 1 lesson + 1 lab |
| Ujian akhir | ✅ 1 quiz | 1 exam |

---

## Modul 8: Kubernetes Dasar (3 skenario) 🔴 AKAN DI-EXPAND
**Deskripsi:** Orkestrasi container dengan Kubernetes  
**Target:** ~20 skenario

| Skill | Current | Target |
|-------|---------|--------|
| Kubernetes architecture | ➖ | 2 lesson |
| Pods, Deployments, Services | ✅ 1 lesson | 2 lesson + 2 lab |
| ConfigMaps & Secrets | ➖ | 1 lesson + 1 lab |
| Storage (PVC, PV) | ➖ | 1 lesson + 1 lab |
| Ingress & networking | ➖ | 1 lesson + 1 lab |
| Helm charts | ➖ | 1 lesson + 1 lab |
| kubectl mastery | ✅ 1 lab | 2 lab |
| Ujian akhir | ✅ 1 quiz | 1 exam |

---

## Modul 9-15: Status

| Modul | Current | Target | Priority |
|-------|---------|--------|----------|
| 9. Advanced Docker | 15 | ~16 | ✅ Complete |
| 10. Infrastructure as Code | 18 | ~18 | ✅ Complete |
| 11. Configuration Management | 17 | ~16 | ✅ Complete |
| 12. Logging & ELK Stack | 17 | ~16 | ✅ Complete |
| 13. Bash Scripting | 17 | ~16 | ✅ Complete |
| 14. Python untuk DevOps | 17 | ~16 | ✅ Complete |
| 15. GitOps & ArgoCD | 17 | ~16 | ✅ Complete |

---

## Ringkasan Progress DevOps

| Status | Modul | Skenario |
|--------|-------|----------|
| ✅ Complete | Docker Container | 24 |
| ✅ Complete | Container Networking & Storage | 21 |
| ✅ Complete | CI/CD Pipeline | 19 |
| ✅ Complete | Monitoring & Observability | 19 |
| ✅ Complete | Kubernetes Dasar | 21 |
| ✅ Complete | Advanced Docker | 15 |
| ✅ Complete | Infrastructure as Code | 18 |
| ✅ Complete | Configuration Management | 17 |
| ✅ Complete | Logging & ELK Stack | 17 |
| ✅ Complete | Bash Scripting | 17 |
| ✅ Complete | Python untuk DevOps | 17 |
| ✅ Complete | GitOps & ArgoCD | 17 |
| ⬜ Belum di-expand | Pengenalan DevOps (6), Linux (10), Git (6) | 22 total |
| 🔴 Belum mulai | 12 modul Networking + 13 modul Security | ~25 total |

**Total DevOps sekarang: 222 skenario. Target akhir: ~260 skenario.**
