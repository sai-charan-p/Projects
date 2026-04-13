# Drivo DevOps

Multi-environment setup for the Drivo backend.

## Structure

```
drivo-devops/
├── docker/
│   ├── docker-compose.dev.yml    # Local dev — MySQL + Adminer
│   ├── docker-compose.qa.yml     # QA single-machine stack
│   └── docker-compose.prod.yml   # Prod HA — 3 replicas + Nginx
├── nginx/
│   └── nginx.prod.conf           # Nginx load balancer + SSL config
├── github/workflows/
│   ├── ci.yml                    # Run tests on every PR
│   ├── deploy-qa.yml             # Deploy to QA on push to qa branch
│   └── deploy-prod.yml           # Deploy to prod on version tag
├── scripts/
│   ├── start-dev.sh              # Start local Docker services
│   ├── stop-dev.sh               # Stop local Docker services
│   ├── deploy-qa.sh              # Manual QA deploy
│   └── tag-and-release.sh        # Tag + trigger prod deploy
├── .env.dev.example              # Dev env vars template
├── .env.qa.example               # QA env vars template
├── .env.prod.example             # Prod env vars template
├── railway.qa.toml               # Railway QA service config
└── railway.prod.toml             # Railway Prod service config
```

## Branch Strategy

```
feature/xxx  →  develop  →  qa  →  main
                                     ↓
                               tag v1.x.x  →  prod deploy
```

| Branch | Auto-deploys to |
|--------|----------------|
| `develop` | Nothing (CI tests only) |
| `qa` | Railway QA environment |
| `main` + version tag | Railway Production |

## Environment URLs

| Env | URL | Swagger |
|-----|-----|---------|
| Dev | http://localhost:8080/api | http://localhost:8080/api/swagger-ui.html |
| QA | https://drivo-qa.railway.app/api | https://drivo-qa.railway.app/api/swagger-ui.html |
| Prod | https://drivo.app/api | ❌ Disabled in prod |

## Quick Start — Local Dev

```bash
# 1. Start MySQL
./scripts/start-dev.sh

# 2. Run the backend
cd ../drivo-backend
SPRING_PROFILES_ACTIVE=dev mvn spring-boot:run

# 3. Run the frontend
cd ../drivo-frontend
npm run dev
```

## Railway Setup (one-time)

### Create two Railway projects

1. **drivo-qa** — linked to `qa` branch
2. **drivo-prod** — linked to `main` branch (deploy on tag only)

### Add MySQL to each project

Railway dashboard → Your project → **New** → **MySQL**

### Add environment variables

For each project in Railway → **Variables**:
- Copy from the relevant `.env.*.example` file
- Do **NOT** add `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, `MYSQLPASSWORD` — Railway injects these automatically

### Add GitHub secrets

In your GitHub repo → **Settings** → **Secrets**:

| Secret | Value |
|--------|-------|
| `RAILWAY_TOKEN_QA` | Railway token for QA project |
| `RAILWAY_TOKEN_PROD` | Railway token for prod project |
| `QA_HEALTH_URL` | `https://your-qa-url.railway.app` |
| `PROD_HEALTH_URL` | `https://drivo.app` |

Railway tokens: Railway dashboard → Account Settings → Tokens

### Enable GitHub Environment protection for prod

GitHub repo → **Settings** → **Environments** → **production** → enable
**Required reviewers** — so prod deploys require manual approval.

## Deploying

### Deploy to QA
```bash
git push origin qa
# GitHub Actions deploys automatically
```

### Deploy to Prod
```bash
./scripts/tag-and-release.sh v1.0.0
# GitHub Actions builds, smoke-tests QA, then deploys to prod
# Requires manual approval in GitHub Environments
```

## High Availability (Prod)

Railway Pro plan supports `numReplicas = 3` in `railway.prod.toml`.
Railway handles:
- Rolling restarts (zero downtime deploys)
- Health check monitoring
- Automatic restart on failure
- Load balancing across replicas

If you outgrow Railway, the same Docker images work with:
- **AWS ECS** (Fargate) — just point at RDS MySQL
- **GCP Cloud Run** — fully managed, auto-scales to zero
- **Kubernetes** — use the k8s/ configs in this repo
