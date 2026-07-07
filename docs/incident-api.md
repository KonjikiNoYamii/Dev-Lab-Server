# Incident Simulation API

## Public Endpoints

### `GET /api/incident`
Returns list of all available incident scenarios.

**Response:**
```json
{
  "results": [
    {
      "slug": "devops-nginx-port-conflict",
      "track": "devops",
      "title": "Port Conflict — Nginx vs Apache",
      "difficulty": "beginner",
      "timeLimit": 600,
      "xpReward": 100,
      "description": "Deskripsi skenario..."
    }
  ]
}
```

### `GET /api/incident/:slug`
Returns detail of a scenario (without hints).

**Response:**
```json
{
  "slug": "devops-nginx-port-conflict",
  "track": "devops",
  "title": "Port Conflict — Nginx vs Apache",
  "difficulty": "beginner",
  "timeLimit": 600,
  "xpReward": 100,
  "description": "...",
  "totalHints": 3,
  "totalChecks": 4,
  "maxScore": 100
}
```

## Protected Endpoints (require authentication)

### `POST /api/incident/start`
Start or resume an incident attempt.

**Request:**
```json
{ "slug": "devops-nginx-port-conflict" }
```

**Response (new attempt):**
```json
{
  "attemptId": "uuid",
  "incident": "devops-nginx-port-conflict",
  "started": true,
  "resumed": false,
  "state": { ... },
  "commands": [],
  "hintsUsed": 0,
  "timeSpent": 0
}
```

**Notes:**
- If an incomplete attempt exists, it is resumed (state re-initialized).
- If a completed attempt exists, it is deleted and a fresh one is created.

### `POST /api/incident/:id/exec`
Execute a command in the simulated environment.

**Request:**
```json
{ "command": "systemctl status nginx" }
```

**Response:**
```json
{
  "output": "● nginx.service - nginx service\n   Loaded: ...\n   Active: active (running) ...",
  "checks": [
    { "id": "nginx-running", "label": "Nginx berjalan", "passed": true, "score": 35, "earned": 35 }
  ],
  "commands": 5,
  "allPassed": false
}
```

**Supported commands:**
- `systemctl`, `service` — service management
- `journalctl` — log viewing
- `ps`, `netstat`, `ss`, `lsof`, `top`, `free`, `df`, `du` — system monitoring
- `fuser`, `kill` — process management
- `cat`, `head`, `tail`, `find`, `ls`, `rm`, `truncate`, `echo`, `nano` — file operations
- `curl`, `ping`, `host`, `nslookup` — network diagnostics
- `ufw`, `iptables` — firewall (limited)
- `docker`, `crontab` — container/job management
- `history`, `clear`, `help`, `whoami`, `id`, `pwd`, `cd`, `date` — utility

### `POST /api/incident/:id/hint`
Request a progressive hint.

**Response:**
```json
{
  "hint": "Cek status nginx — apakah service-nya sedang berjalan?",
  "hintNumber": 1,
  "totalHints": 4
}
```

**Notes:**
- Hints unlock progressively based on checks passed (33% checks → 33% hints unlocked).
- Hint 0 is always available.
- Using hints reduces quality score by 8 per hint.
- If all hints are exhausted, the last hint is returned without incrementing.

### `POST /api/incident/:id/finish`
Finish the attempt and calculate score.

**Request:**
```json
{ "timeSpent": 320 }
```

**Response:**
```json
{
  "score": 78,
  "qualityScore": 65,
  "timeBonus": 10,
  "baseScore": 80,
  "hintsUsed": 1,
  "checks": [...],
  "totalChecks": 4,
  "passedChecks": 3,
  "xpEarned": 100,
  "commands": 12,
  "timeSpent": 320
}
```

**Scoring formula:**
```
finalScore = min(100, round(baseScore * (0.7 + 0.3 * qualityScore / 100) + timeBonus))
```

- `baseScore` = percentage of checks passed
- `qualityScore` = diagnosis quality (0-100), penalized for kill -9, irrelevant commands, and hints used (-8/hint)
- `timeBonus` = +10 if finished in <50% of time limit, else 0

### `GET /api/incident/:id/state`
Get the current simulation state.

**Response:**
```json
{
  "checks": [...],
  "commands": 12,
  "timeSpent": 180
}
```

### `GET /api/incident/history`
Get the user's incident attempt history.

**Response:**
```json
{
  "results": [
    {
      "id": "uuid",
      "slug": "devops-nginx-port-conflict",
      "title": "Port Conflict — Nginx vs Apache",
      "difficulty": "beginner",
      "score": 85,
      "qualityScore": 72,
      "passedChecks": 4,
      "totalChecks": 4,
      "commands": 8,
      "timeSpent": 240,
      "completed": true,
      "createdAt": "2026-06-15T10:00:00.000Z"
    }
  ]
}
```

---

# Scenario YAML Format

Scenarios are stored as YAML files in `backend/scenarios/{track}/*.yaml`.

```yaml
slug: devops-nginx-port-conflict
track: devops
title: "Port Conflict — Nginx vs Apache"
difficulty: beginner       # beginner | medium | advanced
timeLimit: 600             # seconds
xpReward: 100
description: |
  Deskripsi skenario...

initialState:
  services:
    nginx: failed
    apache2: running
    sshd: running
  processes:
    - name: nginx
      pid: 0
      state: dead
    - name: apache2
      pid: 1234
      user: www-data
      cpu: 0.2
      mem: 0.4
      state: Ss
      port: 80
    - name: bash
      pid: 789
      user: root
      cpu: 0
      mem: 0.1
      state: Ss
  ports:
    80: 1234
  files:
    /var/log/nginx/error.log: |
      File content here...
  http:
    localhost:
      status: 502
      body: "<html>..."

checks:
  - id: nginx-running
    label: "Nginx berjalan"
    type: service_active
    params: { service: "nginx" }
    score: 35
  - id: port-80-free
    label: "Port 80 tidak dipakai service lain"
    type: port_not_listening
    params: { port: 80 }
    score: 25

hints:
  - "Hint pertama (paling umum, selalu tersedia)"
  - "Hint kedua (membutuhkan ~33% checks passed)"
  - "Hint ketiga (membutuhkan ~66% checks passed)"
```

**Check types:**

| Type | Params | Description |
|------|--------|-------------|
| `service_active` | `service` | Check if a systemd service is running |
| `port_listening` | `port` | Check if a port is in use |
| `port_not_listening` | `port` | Check if a port is free |
| `http_status` | `url`, `expectedCode` | Check HTTP response code |
| `process_exists` | `name` | Check if a process is running |
| `process_not_exists` | `name` | Check if a process is not running |
| `file_content` | `file`, `contains` | Check if a file contains a string |
| `file_not_exists` | `file` | Check if a file does not exist |
| `file_empty` | `file` | Check if a file is empty |
| `file_size_check` | `file`, `maxSize` | Check file size (e.g., "1M") |
| `dns_resolvable` | `hostname` | Check if DNS can resolve a hostname |
| `firewall_active` | | Check if firewall (ufw/fail2ban) is active |

---

# Scenario List (17 total)

## DevOps (8)
1. `devops-nginx-port-conflict` — Port conflict nginx vs apache2 (beginner)
2. `devops-disk-space-full` — Disk penuh, bersihkan file besar (beginner)
3. `devops-logs-disk-full` — Log penuh, atur log rotation (beginner)
4. `devops-mysql-crashed` — MySQL crash, restart dan perbaiki (medium)
5. `devops-cert-expired` — SSL expired, renew sertifikat (medium)
6. `devops-jenkins-failed` — Jenkins down, perbaiki pipeline (medium)
7. `devops-container-oom` — Container OOM, atur memory limit (advanced)
8. `devops-cron-malware` — Cryptominer di cron job (advanced)

## Networking (5)
1. `networking-dns-resolution-failure` — DNS tidak resolve (medium)
2. `networking-firewall-block` — Firewall salah konfigurasi (beginner)
3. `networking-dhcp-failure` — DHCP server gagal (beginner)
4. `networking-dns-failure` — Bind9 configuration missing (medium)
5. `networking-vpn-down` — OpenVPN tunnel putus (advanced)

## Security (4)
1. `security-ssh-brute-force` — SSH brute force prevention (beginner)
2. `security-suspicious-login` — Ribuan login gagal (medium)
3. `security-compromised-user` — Akun disusupi (advanced)
4. `security-ddos-attack` — Mitigasi DDoS (advanced)
