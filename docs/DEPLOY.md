# Deployment — DevLab Academy

## Prasyarat Server
- VPS 2GB RAM minimal
- Ubuntu 22.04+ / Debian 12+
- Domain (opsional, untuk frontend)

## 1. Setup Server (Sekali)

```bash
# Install Docker
sudo apt update && sudo apt install docker.io docker-compose-v2 -y
sudo usermod -aG docker $USER
# Logout/login atau reboot

# Buat folder proyek
mkdir -p ~/devlab && cd ~/devlab

# Clone repo
git clone <url-repo-backend> backend
git clone <url-repo-frontend> frontend

# Buat file env production
nano .env.production
```

Isi `.env.production`:
```env
JWT_SECRET=<generate 64-char-random>
CREDENTIAL_SECRET=<generate 64-char-random-different>
FRONTEND_URL=http://<ip-atau-domain>
```

## 2. docker-compose.yml (di ~/devlab)

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: devlab
      POSTGRES_PASSWORD: devlab
      POSTGRES_DB: devlab
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U devlab"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    depends_on:
      postgres:
        condition: service_healthy
    env_file: .env.production
    environment:
      DATABASE_URL: postgresql://devlab:devlab@postgres:5432/devlab
      PORT: "3001"
    ports:
      - "3001:3001"
    command: >
      sh -c "npx prisma migrate deploy && npx prisma db seed && npx tsx src/index.ts"

  frontend:
    build: ./frontend
    depends_on:
      - backend
    ports:
      - "80:80"

volumes:
  postgres_data:
```

## 3. Jalankan Pertama Kali

```bash
cd ~/devlab
docker compose up -d
# Backend: http://<ip>:3001/api/health
# Frontend: http://<ip>
```

## 4. Setup Deploy Key (GitHub → Server)

```bash
ssh-keygen -t ed25519 -f ~/.ssh/devlab-deploy -N ""
cat ~/.ssh/devlab-deploy.pub >> ~/.ssh/authorized_keys
cat ~/.ssh/devlab-deploy   # copy output, ini private key
```

## 5. GitHub Secrets

Tambahkan di masing-masing repo (Settings → Secrets and variables → Actions):

| Secret | Isi |
|--------|-----|
| `VPS_HOST` | IP VPS |
| `VPS_USER` | `root` atau user |
| `VPS_SSH_KEY` | private key dari langkah 4 |

## 6. GitHub Actions Workflow

### Backend — `.github/workflows/deploy-backend.yml`

```yaml
name: Deploy Backend
on:
  push:
    branches: [main]
    paths:
      - 'src/**'
      - 'prisma/**'
      - 'Dockerfile'
      - 'package.json'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd ~/devlab/backend
            git pull origin main
            cd ~/devlab
            docker compose build backend
            docker compose up -d backend
            docker image prune -f
```

### Frontend — `.github/workflows/deploy-frontend.yml`

```yaml
name: Deploy Frontend
on:
  push:
    branches: [main]
    paths:
      - 'src/**'
      - 'Dockerfile'
      - 'nginx.conf'
      - 'package.json'
      - 'index.html'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd ~/devlab/frontend
            git pull origin main
            cd ~/devlab
            docker compose build frontend
            docker compose up -d frontend
            docker image prune -f
```

## 7. Update

Cukup push ke `main` di masing-masing repo. GitHub Actions akan:
1. SSH ke server
2. `git pull`
3. `docker compose build <service>`
4. `docker compose up -d <service>`
5. Bersihkan image lama

## 8. Rollback

```bash
cd ~/devlab
git -C backend log --oneline -5   # lihat commit
git -C backend checkout <commit-sebelumnya>
docker compose build backend && docker compose up -d backend
```
