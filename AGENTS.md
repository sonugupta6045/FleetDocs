# FleetDocs: project rules

## What we are building
FleetDocs is a web app for small transport and logistics businesses in India. It tracks compliance documents (RC, insurance, PUC, permits, driving licences, GST, etc.) for vehicles, drivers, and companies, and sends alerts before documents expire.

The UI designs are in /design (exported from Stitch). Match them: layout, colours, spacing, components, and states. If the design conflicts with these rules, follow these rules and report the conflict.

## Tech stack (do not change without my approval)
Frontend (/frontend):
- React 18+ with TypeScript, built with Vite
- React Router for routing
- TanStack Query for server state
- React Hook Form + Zod for forms and validation
- Tailwind CSS + shadcn/ui for components
- Vitest + React Testing Library for unit tests
- Playwright for end-to-end tests

Backend (/backend):
- Java 21 (or 17 LTS), Spring Boot 3.x, Maven
- Spring Web (REST), Spring Data JPA (Hibernate), Spring Validation
- Spring Security with BCrypt password hashing and JWT in HTTP-only, Secure, SameSite cookies
- Flyway for all database migrations (never edit the schema by hand)
- Spring Mail (JavaMailSender) for email
- Spring Scheduler with ShedLock, so the job runs once even if the app runs on more than one instance
- Apache Tika (or manual magic-byte checks) for file type detection
- JUnit 5, Mockito, Testcontainers (real PostgreSQL in integration tests)

Database: PostgreSQL 16. Store all timestamps as timestamptz (UTC). Store business dates (issue and expiry) as DATE.

## Architecture rules
- Layered backend: controller → service → repository. No business logic in controllers. No entity objects returned from controllers; use DTOs.
- Put every permission check in one class (for example, `PermissionService`) and call it from services. Also enforce it with `@PreAuthorize` on the controller methods. The UI hides buttons, but the server is the real check.
- Validation runs on both sides: Zod in the frontend, Bean Validation in the backend. The backend is the source of truth.
- Errors use one JSON shape across the API: `{ code, message, fieldErrors[] }`. The frontend maps these to inline form errors.
- REST base path: `/api/v1`. Frontend talks to it through one API client module.
- Files are never public. They are served only through an authenticated endpoint that checks the user's permission before streaming the file.

## Roles (MVP)
- ADMIN (developer): everything a USER can do, plus Settings (document types, alert schedule, users, audit log).
- USER (owner): manage vehicles, drivers, companies, documents, renewals, alerts, and the dashboard. No Settings.
- Roles are stored in an enum. The role check lives in one place so more roles can be added later.

## Data rules
- Vehicle number: store normalised (uppercase, no spaces or hyphens) in a unique column. Display as "MH 12 AB 1234". Uniqueness is checked among non-deleted rows only (partial unique index: `WHERE deleted_at IS NULL`).
- Capacity: `NUMERIC(5,1)`, 0.1 to 100 tons. The API accepts kg and converts (÷1000) when the unit is kg.
- Phone: exactly 10 digits, stored with +91.
- GST: 15 characters, standard GSTIN pattern.
- Document ownership: one document belongs to exactly one of vehicle, driver, or company. Use three nullable foreign keys (`vehicle_id`, `driver_id`, `company_id`) with a CHECK constraint that exactly one is set. Do not use a polymorphic owner_type/owner_id pair without database-level checks.
- Soft delete (`deleted_at`) for vehicles, drivers, companies, and documents. Hard delete is not exposed in the API.
- Document versions: one row per version. A renewal creates a new row and marks the previous one `is_current = false`. Nothing is overwritten.
- Audit log: every create, update, upload, renewal, delete, restore, and settings change writes an audit row with before and after JSON.

## Business rules
1. Status is computed, never stored:
   - No document → MISSING
   - noExpiry = true → VALID (never alerts)
   - Document exists but no expiry date → MISSING_DATE (no alerts)
   - Days left > 30 → VALID
   - 0 to 30 days left → EXPIRING
   - Expiry passed → EXPIRED
2. Time rules: business timezone is Asia/Kolkata. An expiry DATE means the end of that day in IST. Compute the expiry instant as `expiryDate.plusDays(1).atStartOfDay(ZoneId.of("Asia/Kolkata")).toInstant()`. Use the injected `Clock` for "now" so tests can control time.
3. Expiry date cannot be earlier than the issue date. A past expiry date is allowed but returns a warning.
4. Uploads: PDF, JPG, PNG only. Check the file's magic bytes, not the extension. Maximum 10 MB. Compute SHA-256. If the same hash already exists on the same record, return a warning that links to the existing version.
5. Renewal runs in one transaction: create the new version, mark the old one as not current, cancel its PENDING alerts.
6. Deleting a document type that is in use is blocked. The API returns a clear error and the UI offers "Deactivate".

## Alerts
- Default offsets: 30, 15, 7, 1 days before expiry; the expiry day (DUE); every 3 days after expiry (OVERDUE) until renewed. Offsets come from `document_type.reminder_days`, editable by Admin.
- The scheduler runs hourly. For each due trigger it inserts an Alert row with a unique constraint on (document_version_id, trigger_type, channel) first, then sends. A duplicate insert is ignored. Running the job twice must not send duplicates.
- Channels: in-app notification (always) and email.
- Recipients: active USER and ADMIN accounts. Keep recipient logic in one method.
- Quiet hours: send email only between 8 AM and 8 PM IST. Other times are queued for the next allowed window.
- Daily summary email at 8:00 AM IST, grouped by record, listing items expiring within 30 days.
- Retry failed sends 3 times with backoff. Then mark FAILED and show it on the Alerts screen.
- Each scheduler run is recorded in `scheduler_run`. The Alerts screen shows the last run time.
- Inactive users and inactive or deleted records get no alerts.

## Security
- Never store or log plain-text passwords. Never log tokens or file contents.
- Login rate limit: lock or delay after repeated failures.
- Secrets come from environment variables only. Commit `.env.example` with empty values, never `.env`.
- File URLs are never public. Downloads go through an authenticated endpoint.

## Working method (follow strictly)
1. For each phase, first write a plan: files to create or change, endpoints, database migrations, tests. Wait for my approval.
2. Build only the phase I approve. At the end, run all tests, report what passed and what failed, and stop for my review.
3. Keep `PROGRESS.md` updated: what is done, what is pending, decisions I made.
4. If a business rule is unclear, ask me one short question before coding that part. Do not guess on business rules.
5. For each screen built, give a short description and a screenshot, so I can compare it with the Stitch design.

## Design tokens (use everywhere)
- Primary #1F4E79, accent #0F766E, background #F7F8FA
- Valid #15803D, Expiring #B45309, Expired #B91C1C, Missing #6B7280
- Body text 16px minimum; touch targets 44px minimum
- Radius 8px; define all tokens once in `frontend/src/styles/tokens.ts`
- Status badges always show text, not colour alone
- Dates shown as "15 Mar 2027" in IST; currency in ₹
- Responsive: no horizontal scroll at 375px width