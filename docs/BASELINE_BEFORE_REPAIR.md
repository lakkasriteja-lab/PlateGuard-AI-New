# PlateGuard AI — Mandatory Baseline Before Repair & Optimization

**Captured Before Pass Modifications:** `2026-12-16` (against repository commits `4c3c151` and `794f9dc`)  
**Environment:** Windows 11 · `.venv` (`Python 3.12.16`) · PostgreSQL (`localhost:5432/plateguard_db`) · YOLOv8 + OpenCV + EasyOCR (CPU)  
**Rule:** This baseline document is immutable and must not be overwritten after repairs or optimizations.

---

## 1. Original Pre-Recovery Baseline (`4c3c151` — Initial Commit Audit)

Verified via `git ls-tree -r --name-only 4c3c151`, `git show 4c3c151`, and [IMPLEMENTATION_AUDIT.md](file:///E:/Projects/PlateGuard-AI-Recovery/docs/IMPLEMENTATION_AUDIT.md):

| Dimension | Condition at Initial Commit (`4c3c151`) |
|---|---|
| **Backend Test Suites** | Only `20 / 99` IEEE core tests existed (`test_backend_api.py`: `12`, `test_anpr.py`: `8`; `0` tests in `camera`, `entry_exit`, `parking`, `access_control` suites) plus `16` Phase 12 / E2E tests (`36` total). Ran against SQLite fallback. |
| **Database Layer** | `server/database.py` passed raw `postgresql://` to SQLAlchemy 2.1 (`No module named 'psycopg'`) and silently fell back to SQLite `plateguard_dev.db`. `AUTO_SEED_DEMO_DATA=True` and `ALLOW_SQLITE_FALLBACK=True`. |
| **Auth & Isolation** | `server/utils/auth.py` allowed unauthenticated `X-Organization-ID` header / first-user DB fallback; `GET /organizations` lacked auth. |
| **Backend Domain Engines** | Missing centralized `access_engine.py`, `entry_exit_service.py`, `parking_service.py`, `camera_ingestion.py`, `security_service.py`, `notification_service.py`, `evaluation_service.py`, `RecognitionEvent` model, and `conftest.py`. |
| **Frontend Services & UI** | `9` frontend services (`access`, `parking`, `entryExit`, `cameras`, `security`, `alerts`, `audit`, `notifications`, `telemetry`) bypassed FastAPI using browser `localStorage` mocks; `AnalyticsView` used hardcoded arrays; `security.test.js` failed Test H. |
| **Runtime Benchmarks (`4c3c151`)** | **NOT MEASURED** (not executed prior to recovery; no machine-readable evaluation artifact existed in `4c3c151`). |

---

## 2. Pre-Pass Current Repository Baseline (`794f9dc` — Before Final Repairs & Optimization)

All checks below were executed on `2026-12-16` inside `E:\Projects\PlateGuard-AI-Recovery\.venv` prior to any code changes in this pass:

### A. Independent & Full Automated Test Execution
| Test Suite | Paper Expected | Baseline Result (`.venv`) | Execution Time |
|---|---:|---|---:|
| `server/tests/test_backend_api.py` | 12 | **12 passed, 0 failed, 0 skipped** | 29.88 s |
| `server/tests/test_anpr.py` | 8 | **8 passed, 0 failed, 0 skipped** | 10.55 s |
| `server/tests/test_camera_domain.py` | 25 | **25 passed, 0 failed, 0 skipped** | 2.70 s |
| `server/tests/test_entry_exit_domain.py` | 25 | **25 passed, 0 failed, 0 skipped** | 16.42 s |
| `server/tests/test_parking_domain.py` | 20 | **20 passed, 0 failed, 0 skipped** | 2.50 s |
| `server/tests/test_access_control_domain.py` | 9 | **9 passed, 0 failed, 0 skipped** | 8.27 s |
| **IEEE 6-Suite Subtotal** | **99** | **99 passed, 0 failed, 0 skipped** | — |
| Full Suite (`test_phase12_hardening.py` + `test_e2e_integration.py` incl.) | — | **119 passed, 0 failed, 0 skipped** | 39.95 s |

### B. Frontend Build, Lint & Git Hygiene
- **`npm run lint` (`oxlint`):** `0` errors, `26` warnings (`115 ms`, `94` files).
- **`npm run build` (`vite build`):** `PASS` (`1.98 s`, `dist/assets/index-1nGB3MUG.js` `849.91 kB`).
- **Git Secret/Artifact Audit (`git ls-files`):** `0` committed `.env`, `.db`, `.sqlite`, `.pt`, `.venv/`, or `node_modules/`.
- **Host Files Note:** Untracked legacy `plateguard_dev.db` file exists in repo root (ignored via `.gitignore`).

### C. Baseline Backend Startup, DB & AI Readiness
- **Backend (`server/start_server.py`, `.venv`):** `Application startup complete.` in `<3 s`, `/`, `/docs`, `/openapi.json`, `/health` all return `HTTP 200`, PostgreSQL `2.37–2.54 ms`, `yolo_ready=True`, `opencv_ready=True`, `easyocr_ready=True` (`CPU`).

### D. Baseline Performance Measurements (`eval_20261209_092640_f33ee7` + Stage Profiler)
Measured on CPU (`n=20` ANPR, `n=30/endpoint` Backend P95 nearest-rank):

| Metric | IEEE Paper Target | Baseline Actual (`Client / Server`) |
|---|---:|---|
| AI pipeline mean | 30.54 ms | **423.25 ms** (server mean `412.24 ms`) |
| AI pipeline minimum | 14.19 ms | **353.84 ms** |
| AI pipeline maximum | 62.11 ms | **502.78 ms** (P95 `502.69 ms`) |
| — AI stage breakdown (`task-902` CPU profile) | — | `detect_plates=49.13 ms`, `EasyOCR.readtext=413.32 ms` |
| Plate lookup P95 | 19.94 ms | **14.21 ms** client / **6.95 ms** server |
| Parking inventory P95 | 17.53 ms | **11.80 ms** client / **6.03 ms** server |
| Active vehicle roster P95 | 65.62 ms | **11.94 ms** client / **6.03 ms** server |
| Camera fleet telemetry P95 | 14.52 ms | **30.78 ms** client / **8.52 ms** server |
| Security alerts & metrics P95 | 15.67 ms | **17.48 ms** client / **8.58 ms** server |
| Operational telemetry snapshot P95 | 31.72 ms | **31.15 ms** client / **22.27 ms** server |
| `bcrypt` hashing / verification | 358.53 / 402.80 ms | **347.90 / 340.92 ms** |

### E. Remaining Bottlenecks & Discrepancies Identified for Repair/Optimization
1. **Telemetry / Alerts / Cameras SQL Aggregation Overhead:** `get_operational_snapshot()`, `get_alert_metrics()`, and `get_camera_telemetry()` execute full `.all()` ORM hydration loops in Python rather than SQL `COUNT` / `CASE` / `AVG` aggregates, inflating snapshot latency (`22.27 ms` server P95) and GC variance (`30.78 ms` client P95 on camera telemetry).
2. **EasyOCR CRAFT Input Canvas Size (`413.32 ms` CPU bottleneck):** `OCREngine.read_plate_text()` calls `reader.readtext()` with default `canvas_size=2560` on already cropped plate ROIs (`~160x60`–`440x140`). Testing bounded `canvas_size` (e.g. `640` while preserving cropped accuracy) must be benchmarked against clear, blurred, and noisy plates.
3. **Missing Concurrent & Edge Security Verification Tests:** Concurrent entry/parking-slot locking collision tests, expired/tampered JWT tests, and live `20`/`10`/`60` rate-limit boundary verification tests are not yet covered in `test_phase12_hardening.py`.
4. **Interactive Frontend Verification:** Chrome DevTools MCP (`browser` subagent) was `BLOCKED` by environment tooling; an automated Node/Vite or Playwright/HTTP API+DOM check or explicit documentation of GUI status is required without claiming unverified browser interactions.
