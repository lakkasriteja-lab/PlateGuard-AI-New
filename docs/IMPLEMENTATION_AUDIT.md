# PlateGuard AI — Complete Implementation Audit

**Audit Date:** 2026-12-08  
**Repository:** `E:\Projects\PlateGuard-AI-Recovery`  
**Specification Basis:** IEEE paper *"AI-Based Vehicle-Centric Intelligent Access and Parking Management"* (architecture, algorithms, test suites, benchmarks, and limitations specified in prompt Parts 4, 6, 7 and existing `docs/ARCHITECTURE.md`, `docs/METHODOLOGY.md`, `docs/LIMITATIONS.md`; note: no separate PDF/DOCX paper file was present in the repository).

---

## 1. Executive Summary

The recovered repository contains a working FastAPI + SQLAlchemy backend and a React 19 + Vite 8 + Tailwind CSS v4 frontend, along with YOLOv8 (`yolov8n.pt`) and EasyOCR dependencies installed in the `plateguard` conda environment. However, deep end-to-end tracing (`UI -> service -> API -> backend -> database`) uncovered **five critical architectural disconnects** between the frontend, backend, and PostgreSQL database:

1. **PostgreSQL Silent Fallback to SQLite (`server/database.py` & `server/config.py`)**:
   - The `plateguard` conda environment has `SQLAlchemy 2.1.10` and `psycopg2-binary 2.9.13` (no `psycopg` v3). Passing `postgresql://...` to SQLAlchemy 2.1 attempts to load `psycopg`, fails with `No module named 'psycopg'`, and silently falls back to local SQLite (`plateguard_dev.db`).
   - Additionally, `server/config.py` uses `env_file = ".env"` relative to CWD, so running from the repo root misses `server/.env`.
2. **Frontend Services Bypass Backend API (`client/src/services/*.js`)**:
   - Only `auth.js`, `vehicles.js` (with `DEFAULT_VEHICLES` fallback), `reports.js` (unused by UI), and `anpr.js` (hardcoded `http://localhost:8000` with `localStorage` fallback) call FastAPI.
   - `access.js`, `parking.js`, `entryExit.js`, `cameras.js`, `security.js`, `alerts.js`, `audit.js`, `notifications.js`, and `telemetry.js` run **exclusively in browser `localStorage` with hardcoded `DEFAULT_*` seed arrays**, completely disconnected from PostgreSQL.
3. **Authentication & Tenant Isolation Bypass (`server/utils/auth.py` & `server/routes/organizations.py`)**:
   - `get_current_user` falls back to unauthenticated `X-Organization-ID` header impersonation and then to `db.query(User).first()`, allowing unauthenticated requests to access or mutate tenant records.
   - `GET /api/v1/organizations` and `GET /api/v1/organizations/{org_id}` lack authentication checks.
4. **AI Pipeline & IEEE Algorithm Gaps**:
   - `PlateDetector.is_ready` and `OCREngine.is_ready` report `True` immediately before background thread loading finishes.
   - `PlateDetector.detect_plates` ignores YOLO class IDs (`conf >= 0.3` without vehicle class filter) and falls back to full-image evaluation, while `OCREngine.read_plate_text_opencv` returns `ocr_confidence: 91.0` with empty text when EasyOCR is not ready.
   - Access decision logic is duplicated/split between `server/routes/access.py` and `server/routes/entry_exit.py` instead of a centralized testable service; repeated-denial alerting, watchlist detection, alert deduplication/merging, and priority-ordered smart parking (`EMERGENCY > ACCESSIBLE > EV > VIP > STAFF > STANDARD`) are incomplete or only exist in disconnected JS files.
   - Multi-camera bounded queue, frame sampling, stale-frame dropping, and per-camera telemetry only exist in client JS (`cameras.js`), not in the backend.
5. **Hardcoded / Mocked Frontend Pages & Test Gaps**:
   - `AnalyticsView.jsx` renders static hardcoded arrays (`weeklyRevenueData`, `vehicleTypeData`, etc.).
   - `OrganizationsView.jsx`, `Settings.jsx`, and `BillingView.jsx` mutate local state / `VehicleDataContext` rather than persisting to PostgreSQL.
   - `client/src/services/__tests__/security.test.js` fails (`Test H Failed: Single unknown scan should NOT generate an alert!`).
   - Backend currently has 36 pytest tests (against 99 required across 6 suites in the IEEE paper).

---

## 2. Baseline Verification Results

| Check | Command | Outcome | Evidence |
|---|---|---|---|
| Backend pytest suite | `C:\Users\lakka\miniconda3\envs\plateguard\python.exe -m pytest server/tests -v` | **36 passed, 0 failed** (140 warnings) | Executed against SQLite fallback (`plateguard_dev.db`), not PostgreSQL |
| Frontend lint | `cd client; npm run lint` | **0 errors**, 220 warnings | Unused imports/vars across `AppLayout.jsx`, `AnalyticsView.jsx`, etc. |
| Frontend production build | `cd client; npm run build` | **Passed** (1.43s) | Bundle `dist/assets/index-*.js` is 1,455.61 kB (>500 kB warning) |
| Client service tests (`vehicles.test.js`, `access.test.js`, `parking.test.js`, `entryExit.test.js`, `cameras.test.js`, `telemetry.test.js`) | `node src/services/__tests__/*.test.js` | **6 suites passed** (in-memory JS mocks) | `cameras.test.js` Test X passes with `"TS 09 AB 4821"` on empty frame (false positive!) |
| Client service test (`security.test.js`) | `node src/services/__tests__/security.test.js` | **FAILED** at Test H | `Error: Test H Failed: Single unknown scan should NOT generate an alert!` |
| PostgreSQL live check | Direct `psycopg2` check on `localhost:5432/plateguard_db` | **Connected** (15 tables) | Contains seeded demo orgs (`org_nexus_01`, `org_apollo_02`) + genuine user org (`Vardhaman College of engineering`) |

---

## 3. Feature-by-Feature Audit (15 Required Areas)

Classification criteria:
- **Working**: End-to-end verified (`UI -> API -> Backend -> PostgreSQL`) with proper validation, auth, and tenant isolation.
- **Partially working**: Core pieces exist in backend or frontend, but disconnected, missing IEEE rules, using fallback/localStorage, or failing validation/auth checks.
- **Broken**: Fails tests, silently bypasses persistence/security, or produces incorrect results.
- **Missing**: Required by IEEE spec or prompt but absent from backend/frontend.
- **Not verifiable**: Depends on external hardware/credentials unavailable in local software environment.

| # | Area | Status | Evidence & Findings |
|---|---|---|---|
| 1 | **Authentication and user management** | **Partially working** | `POST /api/v1/auth/login`, `/register`, `/demo-login`, `GET /me` work with bcrypt + PyJWT (`server/routes/auth.py`). **Broken parts:** `server/utils/auth.py` falls back to `X-Organization-ID` or first DB user when unauthenticated; `auth.js` falls back to fake `pg_dev_jwt_` tokens in `localStorage`; no user CRUD/role management endpoints beyond `GET /api/v1/users`. |
| 2 | **Dashboard and analytics** | **Broken** (backend disconnected) | `DashboardView.jsx` calls `client/src/services/telemetry.js`, which reads `localStorage` mocks instead of `GET /api/v1/telemetry/snapshot`. `AnalyticsView.jsx` displays 100% hardcoded arrays (`weeklyRevenueData`, `vehicleTypeData`, `confidenceDistData`). Backend `/api/v1/telemetry/*` exists and computes real metrics, but UI never calls it. |
| 3 | **Vehicle registration and management** | **Partially working** | `vehicles.js` calls `/api/v1/vehicles` and `server/routes/vehicles.py` persists to DB with normalization and duplicate checks. **Gaps:** `vehicles.js` silently falls back to `DEFAULT_VEHICLES` on any error; `VehiclesView.jsx` imports `entryExitService` (localStorage) for timeline; missing `WATCHLIST` status/flag consistency and recognition metadata fields on vehicle identity. |
| 4 | **ANPR image upload and recognition** | **Partially working** | `POST /api/v1/anpr/scan-image` validates magic bytes (`JPEG/PNG/WEBP/BMP`), 10 MB limit, downscales >1920px, runs YOLOv8 + CLAHE + Bilateral + Sobel + EasyOCR (`detector.py`, `ocr_engine.py`). **Gaps:** `is_ready` flags lie before async load completes; `detect_plates` does not filter YOLO vehicle classes and falls back to raw full image; `anpr.js` uses hardcoded `http://localhost:8000` and falls back to `DEFAULT_HISTORY` / preset simulation in `localStorage`; does not automatically persist recognition records or link into backend intelligence workflow. |
| 5 | **Vehicle authorization and access policies** | **Partially working** | Backend `server/routes/access.py` evaluates blacklist/suspended/after-hours/visitors and stores `AccessEvent`. **Gaps:** `client/src/services/access.js` does NOT call backend at all (`localStorage` only); backend lacks centralized testable Access Decision Engine service, repeated-denial threshold alerts, watchlist status handling, and gate/camera context policy rules. |
| 6 | **Entry and exit management** | **Partially working** | Backend `server/routes/entry_exit.py` logs `ENTRY`/`EXIT` and updates `VehiclePresence`. **Gaps:** `client/src/services/entryExit.js` is 100% `localStorage`; backend `/entry` duplicates access logic instead of calling the access decision engine, does not prevent duplicate active entry when vehicle is already `INSIDE` (beyond 60s window), does not reject invalid exits when not `INSIDE`, does not compute/store dwell duration on `EntryExitEvent`, and does not auto-allocate by IEEE priority order. |
| 7 | **Parking areas, slots, and allocation** | **Partially working** | Backend `server/routes/parking.py` lists areas/slots/stats and allocates/releases slots. **Gaps:** `client/src/services/parking.js` is 100% `localStorage`; backend lacks `POST /areas`, `POST /slots`, `PATCH /slots/{id}` (reserved/out-of-service toggles), skips `RESERVED` and `OUT_OF_SERVICE` on allocate, lacks exact IEEE priority fallback chain (`Emergency > Accessible > EV > VIP > Staff > Standard`), and lacks per-class occupancy breakdown in `/stats`. |
| 8 | **Camera registration and monitoring** | **Broken** (backend disconnected & missing ingestion engine) | Backend `server/routes/cameras.py` only stores static `Camera` rows. **Missing:** Backend multi-camera ingestion service with frame sampling, bounded queues, queue capacity limits, stale-frame dropping, overflow monitoring, and software test mode; `client/src/services/cameras.js` is 100% `localStorage` and Test X returns `"TS 09 AB 4821"` on empty frames. |
| 9 | **Security alerts and alert management** | **Broken** (backend disconnected & missing rules) | Backend `server/routes/alerts.py` has basic CRUD/status updates. **Missing/Broken:** `client/src/services/security.js` is 100% `localStorage` and fails Test H; backend lacks duplicate open alert merging for same condition+vehicle, repeated-denial threshold alerting, offline/degraded/overflow camera alerts, and unauthorized movement alerts. |
| 10 | **Notifications** | **Partially working** | Backend `server/routes/notifications.py` supports list/unread-count/mark-read for `IN_APP`. **Gaps:** `client/src/services/notifications.js` is 100% `localStorage`; backend lacks Email and Webhook dispatch adapters with honest `CONFIGURED` / `LOGGED` / `DELIVERED` / `NOT_CONFIGURED` / `FAILED` status differentiation. |
| 11 | **Audit logs** | **Partially working** | Backend `AuditEvent` model and `server/routes/audit.py` + `/reports/audit-logs` exist. **Gaps:** `client/src/services/audit.js` is 100% `localStorage`; not every access decision writes an `AuditEvent` (`evaluate_access` only writes `AccessEvent`, not `AuditEvent`). |
| 12 | **Vehicle history and unified timeline** | **Partially working** | `GET /api/v1/entry-exit/timeline/{plate}` returns `movementEvents`, `accessDecisions`, `securityAlerts` (missing `parkingEvents` and `recognitionEvents`/chronological merged feed). Frontend `VehiclesView.jsx` uses `localStorage` `entryExitService`. |
| 13 | **Reports and telemetry** | **Broken** (frontend unused/mocked) | Backend `/api/v1/reports/export/csv` and `/telemetry-summary` exist, but `ReportsView.jsx` imports `localStorage` `auditService` and `entryExitService` instead of `reportsService`. `AnalyticsView.jsx` is 100% hardcoded data. |
| 14 | **Organization and tenant management** | **Broken** | `OrganizationsView.jsx` manages local React array only (never calls `/api/v1/organizations`). Backend `GET /organizations` is unauthenticated; `super_admin` tenant switching relies on client-side `localStorage` mutation without backend validation; `Settings.jsx` does not persist org profile or tariffs to backend. |
| 15 | **System health and AI readiness** | **Partially working** | `GET /health` and `GET /api/v1/anpr/status` return DB, YOLO, EasyOCR, and security status, **but** `detector.is_ready` and `ocr_engine.is_ready` are hardcoded `True` before weights finish loading, `database.py` silently fell back to SQLite, and the frontend does not expose a genuine system health & AI readiness panel backed by `/health`. |

---

## 4. Physical / External Verification Scope

- **Not verifiable in local environment:**
  - Physical RTSP IP camera streams and physical barrier relay hardware (software test mode and synthetic/image-frame ingestion will be implemented and verified; physical RTSP deployment remains documented as a limitation).
  - Real external SMTP server and external SIEM webhook delivery (software adapters with explicit `CONFIGURED` / `LOGGED` / `DELIVERED` / `NOT_CONFIGURED` states will be implemented and tested without fabricating delivery).
  - Labeled ANPR accuracy benchmark dataset (no fabricated accuracy numbers; only measured inference latency and pipeline behavior on test images will be reported).
