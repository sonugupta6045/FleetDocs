# FleetDocs — Progress

## Done
### Phase 0: Project Setup
- Populated `/backend` (Java 17, Spring Boot 3.4.3, Maven) and `/frontend` (React 18, TypeScript, Vite).
- Created `README.md`, `backend/.env.example`, `frontend/.env.example`, `.gitignore`, and `test-all.ps1`.
- Flyway `V1__init_schema.sql` with all core tables, partial unique index on `vehicle_number`, single-owner `CHECK` constraint on `document`, `TIMESTAMPTZ` (UTC), `DATE` for business dates.
- Added `ClockConfig` (`Asia/Kolkata`), `GlobalExceptionHandler` (`{ code, message, fieldErrors[] }`), `HealthController`, idempotent `DevDataSeeder` (`dev` profile), Spotless, ESLint, Prettier, Vitest, and Playwright.

### Phase 1: Authentication and Roles
- **Database**: Added `V2__add_user_last_login.sql` (`last_login_at TIMESTAMPTZ` on `app_user`).
- **Backend**:
  - Added `Role`, `AppUser`, `AppUserRepository`, `UserDto`, `LoginRequest`.
  - Implemented `JwtService` (HS256, `rememberMe` TTL), `JwtAuthenticationFilter` (reads `fleetdocs_token` HTTP-only cookie), `LoginRateLimiter` (email + IP rate limiting), and `PermissionService` (`canManageSettings`, `canManageRecords`).
  - Implemented `AuthService` and `AuthController`: `POST /api/v1/auth/login` (BCrypt verify, HTTP-only `Secure` `SameSite=Lax` cookie, `lastLoginAt` update, generic `"Email or password is incorrect"` on failure, `403 ACCOUNT_INACTIVE` for inactive accounts), `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`.
  - Added `SettingsController` (`GET /api/v1/settings`) guarded by `@PreAuthorize("@permissionService.canManageSettings(authentication)")`, returning `403 ACCESS_RESTRICTED` for `USER`.
  - Added unit tests (`PasswordHashingTest`, `PermissionServiceTest`, `LoginRateLimiterTest`) and integration tests (`AuthIntegrationTest`).
- **Frontend**:
  - Added `AuthProvider` (`src/lib/auth.tsx`) backed by TanStack Query.
  - Built `LoginPage` (`/login`) matching `/design/01-login/screen.html` (show/hide password, Remember me, Forgot password, inline error, Zod validation), `AccessRestrictedPage`, and `AccountInactivePage` (`/account-inactive`).
  - Added `ProtectedRoute` and `AdminRoute`, updated `AppShell` to show `Settings` only for `ADMIN` and added `Log out` in the top bar.
  - Added Vitest tests (`RouteGuards.test.tsx`, `LoginPage.test.tsx`) and Playwright E2E tests (`e2e/auth.spec.ts`).

### Phase 2: Master Records (Vehicles, Drivers, Companies)
- **Database**: Uses `V1__init_schema.sql` and `V3__phase2_master_records.sql` (`driver.address`, nullable `vehicle.capacity_tons`).
- **Backend**:
  - Updated `PermissionService` (`canRestoreRecords` for `ADMIN`) and `IndianContactValidator` (`normalizePhone`, `normalizeOptionalPhone`, `formatPhoneDisplay`, `normalizeAndValidateGst`).
  - **Vehicles** (`/api/v1/vehicles`): `VehicleService`, `VehicleController` (list with search/status/type/pagination/sort, get, create, update, soft delete, `ADMIN`-only restore), `VehicleNumberUtils`, `CapacityConverter` (0.1–100.0 T, KG conversion, required for Truck/Tanker/Mini truck/Trailer), `VEHICLE_EXISTS` conflict check, audit logging.
  - **Drivers** (`/api/v1/drivers`): `Driver`, `DriverRepository`, `DriverRequest`, `DriverDto`, `DriverService`, `DriverController` (CRUD + soft delete + `ADMIN`-only restore, duplicate names allowed, `+91` phone normalization, audit logging).
  - **Companies** (`/api/v1/companies`): `Company`, `CompanyRepository`, `CompanyRequest`, `CompanyDto`, `CompanyService`, `CompanyController` (CRUD + soft delete + `ADMIN`-only restore, 15-char GSTIN validation, audit logging).
  - Updated `DevDataSeeder` with sample driver phone/licence/address and `Sai Logistics Pvt Ltd` contact details.
  - Added unit tests (`VehicleNumberUtilsTest`, `CapacityConverterTest`, `IndianContactValidatorTest`) and integration tests (`MasterRecordsIntegrationTest`).
- **Frontend**:
  - Added `src/lib/format.ts`, `src/lib/pagination.ts`, `src/lib/vehicles.ts`, `src/lib/drivers.ts`, `src/lib/companies.ts`.
  - Added shared components in `src/components/master/` (`StatusBadge`, `ConfirmDeleteDialog`, `PaginationBar`, `DetailTabs`, `DocumentChecklistPlaceholder`).
  - Built Vehicles (`VehiclesListPage`, `VehicleFormDrawer`, `VehicleDetailPage`), Drivers (`DriversListPage`, `DriverFormDrawer`, `DriverDetailPage` with `tel:` link), and Companies (`CompaniesListPage`, `CompanyFormDrawer`, `CompanyDetailPage`).
  - Wired routes in `App.tsx`, added Vitest tests (`MasterRecords.test.tsx`) and Playwright E2E (`e2e/master-records.spec.ts`).

### Phase 3: Document Types, Document Add, File Handling, and Document Detail
- **Database**: Added `V4__phase3_documents.sql` (`document.label`, `document.no_expiry`, `document_version.doc_number`, nullable file metadata columns on `document_version` for manual entry).
- **Backend**:
  - Added AWS SDK v2 (`software.amazon.awssdk:s3`) and multipart limits in `pom.xml` / `application.yml`.
  - Added `StorageService` with `LocalFileStorage` and `S3FileStorage` (5–10 min signed URLs), selected via `STORAGE_DRIVER`.
  - Added `DocumentType`, `DocumentTypeRepository`, `DocumentTypeDto`, `DocumentTypeService`, and `DocumentTypeController` (`GET /api/v1/document-types?section=VEHICLE|DRIVER|COMPANY`).
  - Added `FileMagicByteValidator` (10 MB max `FILE_TOO_LARGE`, magic-byte check for PDF/JPEG/PNG `FILE_TYPE_NOT_ALLOWED`), `Sha256Utils`, `DocumentStatusCalculator` (`Asia/Kolkata`, `DATE_RANGE_INVALID`, past-expiry warning).
  - Added `Document`, `DocumentVersion`, repositories, `DocumentService`, `DocumentController` (`GET /api/v1/documents`, `GET /api/v1/documents/{id}`, `POST /api/v1/documents` multipart & JSON, `GET /api/v1/documents/{id}/versions/{versionId}/file` authenticated streaming / S3 signed URL).
  - Added unit tests (`FileMagicByteValidatorTest`, `Sha256UtilsTest`, `DocumentStatusCalculatorTest`) and integration test (`DocumentIntegrationTest`).
- **Frontend**:
  - Added `src/lib/documents.ts`, `DocumentStatusBadge.tsx`, `OwnerDocumentsSection.tsx` (wired into Vehicle, Driver, and Company detail pages).
  - Built `AddDocumentDrawer.tsx` (Upload file / Enter manually toggle, desktop drag-and-drop & mobile camera/file picker, preview & Remove, date echo in words, `No expiry` checkbox, inline `DATE_RANGE_INVALID`, `"Save anyway?"` for past expiry, `DUPLICATE_FILE` dialog).
  - Built `DocumentDetailPage.tsx` (`/documents/:id` with PDF/image viewer, zoom controls, download button, metadata card, Version 1 timeline).
  - Added Vitest tests (`AddDocumentDrawer.test.tsx`) and Playwright E2E (`e2e/documents.spec.ts`).

### Phase 4: Status Calculation, Renewal with Versioning, History, and Dashboard
- **Database**: Added `V5__phase4_renewals.sql` (`document_version.superseded_at`, `document_version.renewal_gap_days`).
- **Backend**:
  - Added pure `StatusCalculator` (`calculate(expiryDate, noExpiry, hasDocument, now, zone)`) and delegated `DocumentStatusCalculator` to it.
  - Added `Alert` / `AlertRepository` (`cancelPendingByDocumentVersionId`) and `DocumentRenewalRequest`.
  - Implemented `DocumentService.renew` (`POST /api/v1/documents/{id}/renewals` multipart/JSON: creates new version, marks old version `is_current = false` + `supersededAt`, cancels `PENDING` alerts for old version in one transaction, records `renewalGapDays`) and `GET /api/v1/documents/{id}/versions` (with uploader name and `statusAtTime`).
  - Added `DashboardService`, `DashboardController`, `DashboardDto`, and `ActivityItemDto` (`GET /api/v1/dashboard` with live status counts + urgency-sorted `needsAttention` list, and `GET /api/v1/activity`).
  - Added `StatusCalculatorTest` and `Phase4IntegrationTest`.
- **Frontend**:
  - Built `RenewDocumentPage.tsx` (`/documents/:id/renew` with summary card, renewal form, reminders note, and confirmation dialog).
  - Updated `DocumentDetailPage.tsx` with `Renew Document` button and vertical `Version History` timeline (`Current`, `Expired`, `renewalGapDays`, uploader, per-version download).
  - Built `DashboardPage.tsx` (`/dashboard` with 4 clickable summary cards in `2x2` mobile / `4-col` desktop, `Needs attention` list with section filter, `Quick actions`, and `Recent activity` feed).
  - Added Playwright E2E (`e2e/phase4.spec.ts`).

### Phase 5: Alerts, Scheduler, Email, Notifications, and Alerts Screen
- **Database**: Added `V6__phase5_alerts.sql` (unique constraint `uq_alert_version_trigger_channel_recipient` including `recipient_user_id`, `alert.next_retry_at`, notification index).
- **Backend**:
  - Added `SchedulerConfig` (`@EnableScheduling`, `@EnableSchedulerLock` with `JdbcTemplateLockProvider`).
  - Added `AlertTriggerCalculator` (`D30`, `D15`, `D7`, `D1`, `DUE`, `OVERDUE_*` every 3 days) and `QuietHours` (`08:00–20:00 IST`).
  - Added `AlertGenerationService` (`INSERT ... ON CONFLICT DO NOTHING`, active `USER`/`ADMIN` recipients only, skips inactive users, deleted records, `noExpiry`, and missing dates).
  - Added `AlertDispatcherService` (in-app `Notification` dispatch, quiet-hours-aware `JavaMailSender` email dispatch, 3-retry backoff before `FAILED` + admin notification).
  - Added `AlertSchedulerJob` (hourly `@Scheduled` + `@SchedulerLock`, records `SchedulerRun`) and `DailySummaryJob` (`08:00 IST` daily summary grouped by record).
  - Added `NotificationController` (`/api/v1/notifications`, `/read-all`, `/{id}/read`) and `AlertController` / `AlertQueryService` (`/api/v1/alerts`, `/api/v1/scheduler/last-run`, `/api/v1/scheduler/run`).
  - Added `AlertTriggerCalculatorTest`, `QuietHoursTest`, and `Phase5IntegrationTest`.
- **Frontend**:
  - Added `src/lib/alerts.ts`, `NotificationsPanel.tsx` (dropdown on desktop, full screen on mobile, unread dot, time ago, `Mark all as read`, empty state `"You're all caught up."`), and wired unread badge into `AppShell.tsx`.
  - Built `AlertsPage.tsx` (`/alerts` with last-run IST banner, `Upcoming` / `History` tabs, section/status/date/search filters, desktop table & mobile cards, pagination) and wired it in `App.tsx`.
  - Added Playwright E2E (`e2e/phase5.spec.ts`).

### Phase 6: Settings (Admin Only), System Pages, Empty & Loading States, and Accessibility
- **Database**: Added `V7__phase6_settings.sql` (`document_type.is_mandatory`, `app_settings` table, `user_invite_token` table).
- **Backend**:
  - Added `AppSettings`, `AppSettingsRepository`, `UserInviteToken`, `UserInviteTokenRepository`, `SettingsService`, and expanded `SettingsController` (`ADMIN` only via `@PreAuthorize("@permissionService.canManageSettings(authentication)")`).
  - Document types CRUD (`/api/v1/settings/document-types`): `DOCUMENT_TYPE_IN_USE` (`409`) blocks deleting types in use; editable reminder days, mandatory flag, active toggle.
  - Alert schedule (`/api/v1/settings/alert-schedule`): global default offsets, daily summary time, quiet hours (`08:00–20:00 IST`).
  - Users & invites (`/api/v1/settings/users`, `/invite`, `/{id}/role`, `/{id}/status`, plus public `/api/v1/auth/accept-invite` with 48-hour one-time token): `LAST_ADMIN_PROTECTED` (`409`) blocks deactivating/demoting the last active `ADMIN`.
  - Audit log (`/api/v1/settings/audit-logs`, `/{id}`): paginated, filterable by date/user/action/entity with before/after JSON.
  - Added `Phase6IntegrationTest`.
- **Frontend**:
  - Built `SettingsLayout.tsx` (`Admin only` header + left sub-nav), `DocumentTypesSettingsPage.tsx`, `AlertScheduleSettingsPage.tsx`, `UsersSettingsPage.tsx`, `AuditLogSettingsPage.tsx` (with `View changes` diff panel), and `AcceptInvitePage.tsx`.
  - Built `NotFoundPage.tsx` (404), `ServerErrorPage.tsx` (500 + `AppErrorBoundary`), `OfflineBanner.tsx` (blocks mutating requests while offline), `Skeletons.tsx` (`DashboardSkeleton`, `TableSkeleton`), and `EmptyState.tsx`.
  - Added Playwright + `@axe-core/playwright` E2E (`e2e/phase6.spec.ts`).

### Phase 7: Test Coverage, Hardening, and Deployment Checklist
- **Database**: Added `V8__phase7_indexes.sql` (partial indexes on active `vehicle`/`driver`/`company`, `document` owner FKs, `document_version.expiry_date` & `document_id` where `is_current = TRUE`, and `alert (status, scheduled_for)`).
- **Actuator & Monitoring**: Added `spring-boot-starter-actuator` and `SchedulerHealthIndicator` (`/actuator/health` reports `DOWN` if hourly scheduler failed or is > 2 hours old).
- **Performance**: Replaced string key concatenation in `DashboardService` with `OwnerTypeKey` record; `DashboardServicePerformanceTest` verified 50,000 documents compute in **138 ms** (< 300 ms).
- **Security & Dependency Review**: Verified `@PreAuthorize` on all mutating endpoints (only public `/auth/login`, `/auth/logout`, `/auth/accept-invite` are open), confirmed zero `.env` files or hardcoded secrets, and ran `npm audit`.
- **Deployment**: Created `DEPLOY.md` with production env vars, PostgreSQL backup/restore, Flyway rollback notes, ShedLock verification, `/actuator/health` monitoring, and logging rules.

## Pending
- Run Testcontainers integration tests (`AuthIntegrationTest`, `MasterRecordsIntegrationTest`, `DocumentIntegrationTest`, `Phase4IntegrationTest`, `Phase5IntegrationTest`, `Phase6IntegrationTest`) in an environment with Docker running.

## Decisions
- Skipped `docker-compose.yml` per user instruction; `AbstractIntegrationTest` uses `@Testcontainers(disabledWithoutDocker = true)` so unit/slice tests pass without a running Docker daemon.
- Used `JdbcTemplate` in `DevDataSeeder` so Phase 0 stays lean without premature JPA entity coupling.
- Cookie `fleetdocs_token` is issued with `HttpOnly`, `Secure`, and `SameSite=Lax`.
