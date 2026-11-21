# Production Deployment & Operations Guide

**Application:** AI-Assisted Interactive E-Learning & Media Studio Platform (**Gloria Studio**)  
**Stack:** React 18 + Vite (Frontend), Express + Node.js (Backend), MySQL 8.0+ (Authoritative Storage), Google Gemini API (AI Layer)  
**Target Environments:** Cloud PaaS (Render, Railway, Fly.io) or VPS (Ubuntu 22.04 LTS / Docker)  

---

## 1. Low-Cost & Free-Tier Production Recommendations

For academic demonstrations, final-year project evaluations, and institution pilot launches with constrained budgets:

| Component | Recommended Free/Low-Cost Provider | Tier & Specifications | Estimated Cost |
| :--- | :--- | :--- | :--- |
| **Frontend SPA** | **Vercel** / **Cloudflare Pages** / **Netlify** | Global CDN Edge, unlimited bandwidth, automated HTTPS, preview deployments. | **$0.00 / month** (Free tier) |
| **Backend REST API** | **Render** / **Railway** / **Fly.io** | 512MB RAM, 0.5 vCPU, automated git deploys, health check restarts. | **$0.00 – $5.00 / month** |
| **Relational Database** | **Aiven MySQL** / **PlanetScale** / **Hostinger MySQL** | Managed MySQL 8.0, 5GB storage, SSL TLS connections, daily automated snapshots. | **$0.00 – $7.00 / month** |
| **AI LLM Acceleration** | **Google AI Studio (Gemini 1.5 Flash)** | Free tier rate limits (up to 15 RPM, 1 million TPM, 1,500 RPD). | **$0.00 / month** |
| **Total Monthly Cost** | | | **$0.00 – $12.00 / month** |

---

## 2. Environment Configuration Reference

Ensure that the environment files (`.env`) on production hosts are populated with valid production credentials. **Never commit `.env` to source control.**

### Backend Environment Variables (`apps/backend/.env`)

```env
# Server Runtime
PORT=4000
NODE_ENV=production

# MySQL Database Connection (Host, Port, Credentials)
DB_HOST=your-production-db-host.com
DB_PORT=3306
DB_USER=your_production_db_user
DB_PASSWORD=your_secure_db_password_min_16_chars
DB_NAME=elearning_production
DB_CONNECTION_LIMIT=15
DB_WAIT_FOR_CONNECTIONS=true
DB_QUEUE_LIMIT=0

# Security & Session Authentication
JWT_SECRET=production_cryptographic_secret_minimum_64_characters_random_hex
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_DAYS=7
CORS_ORIGIN=https://gloriastudio.yourdomain.edu

# AI Integration & Pedagogical Layer
AI_PROVIDER=gemini
GEMINI_API_KEY=AIzaSyProductionKeyHere
AI_MODEL=gemini-1.5-flash
AI_MAX_REQUEST_LENGTH=4000
AI_DAILY_USER_LIMIT=50
AI_TIMEOUT_MS=20000
```

### Frontend Environment Variables (`apps/frontend/.env`)

```env
VITE_API_BASE_URL=https://api.gloriastudio.yourdomain.edu/api/v1
```

---

## 3. Database Migration Procedures

The database schema is managed via incremental, idempotent SQL migration scripts in `database/migrations/`:
- `001_create_users_table.sql`
- `002_create_courses_table.sql`
- `003_create_enrollments_table.sql`
- `004_create_content_hierarchy.sql`
- `005_create_quizzes_and_analytics.sql`
- `006_create_audit_logs.sql`
- `007_create_platform_settings.sql`
- `008_create_announcements.sql`
- `009_create_ai_studio_tables.sql`
- `010_create_certificates_table.sql`
- `011_create_phase6_finalization.sql`

### Running Migrations in Production:
```bash
# From repository root:
npm --prefix apps/backend run db:migrate
```

### Migration Verification Query:
```sql
SELECT migration_name, executed_at FROM schema_migrations ORDER BY id DESC LIMIT 5;
```

---

## 4. Containerized Deployment with Docker

### 4.1 Production Docker Compose (`docker-compose.prod.yml`)

```yaml
version: '3.8'

services:
  db:
    image: mysql:8.0
    container_name: gloria-mysql
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MYSQL_DATABASE: elearning_production
      MYSQL_USER: ${DB_USER}
      MYSQL_PASSWORD: ${DB_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      timeout: 10s
      retries: 5

  backend:
    build:
      context: .
      dockerfile: apps/backend/Dockerfile
    container_name: gloria-backend
    restart: always
    environment:
      NODE_ENV: production
      PORT: 4000
      DB_HOST: db
      DB_PORT: 3306
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
      DB_NAME: elearning_production
      JWT_SECRET: ${JWT_SECRET}
      CORS_ORIGIN: ${FRONTEND_URL}
      GEMINI_API_KEY: ${GEMINI_API_KEY}
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "4000:4000"

  frontend:
    build:
      context: .
      dockerfile: apps/frontend/Dockerfile
    container_name: gloria-frontend
    restart: always
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  mysql_data:
```

---

## 5. Automated Database Backup & Disaster Recovery

### 5.1 Manual Backup Execution:
```bash
# Linux/macOS
bash scripts/backup-db.sh

# Windows (Command Prompt / PowerShell)
scripts\backup-db.bat
```

### 5.2 Scheduled Automated Daily Backups (Linux Cron):
```cron
# Run daily at 02:00 UTC
0 2 * * * /bin/bash /opt/gloria/scripts/backup-db.sh >> /var/log/gloria_backup.log 2>&1
```

### 5.3 Database Restoration Procedure:
```bash
# Linux/macOS
bash scripts/restore-db.sh /path/to/backup_file.sql.gz

# Windows
scripts\restore-db.bat C:\backups\backup_file.sql
```

---

## 6. Zero-Downtime Rollback Strategy

In the event that an update or migration introduces regressions or operational failure:

1. **Step 1: Traffic Drainage / Health Check Isolation**
   - The load balancer / reverse proxy detects backend failure via the `/api/v1/health/ready` probe and ceases routing new requests to affected container instances.

2. **Step 2: Database Rollback Protocol**
   - If an applied migration caused the fault, execute the inverse migration script or restore from the pre-deployment snapshot:
     ```bash
     bash scripts/restore-db.sh /var/backups/pre_deployment_snapshot.sql.gz
     ```

3. **Step 3: Container Image Reversion**
   - Re-tag and deploy the previous stable release container image:
     ```bash
     docker compose -f docker-compose.prod.yml pull backend:v1.0.0
     docker compose -f docker-compose.prod.yml up -d --no-deps backend
     ```

4. **Step 4: Verification & Smoke Test**
   - Verify liveness and readiness:
     ```bash
     curl -f https://api.yourdomain.edu/api/v1/health/ready
     ```

