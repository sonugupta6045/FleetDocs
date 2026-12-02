# FleetDocs Deployment Checklist

## 1. Production Environment Variables

Configure the following environment variables on the host/platform (never commit `.env`):

### Backend (`/backend`)
| Variable | Description | Example / Notes |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | Active Spring profile | `prod` |
| `DATABASE_URL` | PostgreSQL 16 JDBC URL | `jdbc:postgresql://<host>:5432/fleetdocs` |
| `DATABASE_USERNAME` | DB user with DDL/DML access for Flyway | `fleetdocs_app` |
| `DATABASE_PASSWORD` | DB password | Strong secret |
| `JWT_SECRET` | HS256 signing key (min 32 bytes) | `openssl rand -base64 48` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin(s) | `https://app.fleetdocs.in` |
| `APP_TIMEZONE` | Business timezone | `Asia/Kolkata` |
| `STORAGE_DRIVER` | File storage backend | `s3` (production) or `local` (dev) |
| `S3_BUCKET` | Private S3 bucket name | `fleetdocs-prod-docs` |
| `S3_REGION` | AWS region | `ap-south-1` |
| `S3_PRESIGN_MINUTES` | Signed URL TTL (5–10 min) | `10` |
| `MAIL_HOST` | SMTP host | `email-smtp.ap-south-1.amazonaws.com` |
| `MAIL_PORT` | SMTP port | `587` |
| `MAIL_USERNAME` | SMTP username | Secret |
| `MAIL_PASSWORD` | SMTP password | Secret |
| `MAIL_FROM` | Sender address | `alerts@fleetdocs.in` |

### Frontend (`/frontend`)
| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Backend API origin (or empty if reverse-proxied) | `https://api.fleetdocs.in` |

---

## 2. Database Backup & Restore

### Backup (run before every deploy / daily cron)
```bash
pg_dump --format=custom --no-owner --file="fleetdocs_$(date +%Y%m%d_%H%M%S).dump" "$DATABASE_URL"
```

### Restore (tested procedure)
```bash
# Restore into a fresh target database:
createdb fleetdocs_restore
pg_restore --no-owner --dbname=fleetdocs_restore fleetdocs_YYYYMMDD_HHMMSS.dump
```
Verify row counts on `app_user`, `vehicle`, `driver`, `company`, `document`, and `document_version` after restore.

---

## 3. Flyway Migrations & Rollback Notes

- Flyway runs automatically on startup (`spring.flyway.enabled=true`).
- Migrations are forward-only (`V1__init_schema.sql` through `V8__phase7_indexes.sql`).
- **Rollback procedure**:
  1. Take a `pg_dump` backup *before* deploying a new release.
  2. If a release must be rolled back, restore the pre-deploy `pg_dump` snapshot (or apply a new forward-fix `V9__...` migration) and redeploy the previous application image. Never edit applied migration files.

---

## 4. Scheduler & Multi-Instance Locking (ShedLock)

- `AlertSchedulerJob` (hourly) and `DailySummaryJob` (08:00 IST) use `@SchedulerLock` backed by PostgreSQL (`shedlock` table via `JdbcTemplateLockProvider`).
- Only one instance acquires the lock per scheduled window.
- Verify in logs/DB: `SELECT name, lock_until, locked_at, locked_by FROM shedlock;`

---

## 5. Health Endpoint & Monitoring

- **App Health**: `GET /api/v1/health` → `{"status":"UP"}`
- **Actuator Health**: `GET /actuator/health` includes `SchedulerHealthIndicator` (`components.scheduler`):
  - Reports `UP` when the last `HOURLY_ALERT_JOB` succeeded within the past 2 hours.
  - Reports `DOWN` if the last run `FAILED` or `startedAt` is older than 2 hours.
- Configure your uptime monitor / load balancer to alert on-call if `/actuator/health` returns `503` or `components.scheduler.status != "UP"` for > 15 minutes.

---

## 6. Logging & Security Rules

- **Never log**: plain-text passwords, JWT cookies (`fleetdocs_token`), invite tokens, or uploaded file bytes/contents.
- **Cookies**: `fleetdocs_token` is issued with `HttpOnly`, `Secure`, `SameSite=Lax`.
- **Files**: S3 bucket must block all public access; downloads are served only via authenticated `/api/v1/documents/{id}/versions/{versionId}/file`.
- **Login rate limit**: `LoginRateLimiter` throttles repeated failed login attempts by email + client IP.
