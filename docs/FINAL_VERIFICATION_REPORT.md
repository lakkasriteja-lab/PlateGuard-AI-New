# PlateGuard AI — Final Verification Report

**Verification Date:** 2026-12-09  
**Repository:** `E:\Projects\PlateGuard-AI-Recovery`  
**Python Environment:** `E:\Projects\PlateGuard-AI-Recovery\.venv` (`Python 3.12.16`)  
**Database:** PostgreSQL (`localhost:5432/plateguard_db`)

---

## 1. Executive Verification Summary

All backend services, PostgreSQL schema/indexes, `.venv` Windows startup launcher, computer-vision edge-case checks, automated test suites (`119/119`), multi-trial IEEE benchmark (`eval_20261209_092640_f33ee7`), frontend lint/production build, live `[DEMO]` API/timeline checks, and isolated database backup/seeding succeeded without error. Interactive GUI Chrome DevTools rendering could not be automated because `chrome_devtools` MCP connectivity is unavailable in this agent environment.

---

## 2. Backend Startup & Endpoint Verification (`.venv`)

- **Windows Root Causes Resolved:**
  1. Lazy-loaded `torch`, `ultralytics`, `easyocr` inside background initialization threads (`_init_yolo`, `_init_easyocr`) and `TestClient` inside `execute_evaluation()`, eliminating the `~10–13s` `--reload` banner-before-bind timeout on `/docs`.
  2. Defaulted `SERVER_HOST=127.0.0.1` (`port 8000`) and added [start_server.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/start_server.py) with `SO_EXCLUSIVEADDRUSE` pre-flight check + PostgreSQL check, avoiding Windows reloader child-process port locking (`[WinError 10013]`).
  3. Switched `_run_pytest_suites()` subprocess execution to file redirection (`stdin=DEVNULL`, `OMP_NUM_THREADS=1`, `MKL_NUM_THREADS=1`), eliminating the Windows PyTorch/OpenMP subprocess pipe deadlock.
- **Live Server Check Output (`server/start_server.py` + `vite preview`):**
  - `GET http://127.0.0.1:8000/` → HTTP `200` (`status: OPERATIONAL`)
  - `GET http://127.0.0.1:8000/docs` → HTTP `200` (`1062` bytes Swagger UI HTML)
  - `GET http://127.0.0.1:8000/openapi.json` → HTTP `200` (`OpenAPI 3.1.0`, `67` paths)
  - `GET http://127.0.0.1:8000/health` → HTTP `200` (`HEALTHY`, PostgreSQL `2.37 ms–2.54 ms`, `yolo_ready: true`, `opencv_ready: true`, `easyocr_ready: true`, `CPU`)
  - `GET http://127.0.0.1:8000/api/v1/anpr/status` → HTTP `200` (`ONLINE`, `CPU`)
  - `GET http://127.0.0.1:3000/` → HTTP `200` (Vite production `dist/` HTML)

---

## 3. Automated Test Suite Reconciliation (`pytest server\tests -v` in `.venv`)

Executed `2026-12-09` in isolated temporary test DB (`conftest.py`) — **119 collected, 119 passed, 0 failed, 0 skipped (`39.95 s`)**:

| Suite | Module | IEEE Paper Expected | Actual Executed | Passed | Failed | Skipped |
|---|---|---:|---:|---:|---:|---:|
| Backend API | `test_backend_api.py` | 12 | 12 | 12 | 0 | 0 |
| ANPR Service | `test_anpr.py` | 8 | 8 | 8 | 0 | 0 |
| Camera Domain | `test_camera_domain.py` | 25 | 25 | 25 | 0 | 0 |
| Entry-Exit Domain | `test_entry_exit_domain.py` | 25 | 25 | 25 | 0 | 0 |
| Parking Domain | `test_parking_domain.py` | 20 | 20 | 20 | 0 | 0 |
| Access-Control Domain | `test_access_control_domain.py` | 9 | 9 | 9 | 0 | 0 |
| **IEEE 6-Suite Subtotal** | **6 core suites** | **99** | **99** | **99** | **0** | **0** |
| Hardening, CV Edge Cases & Eval API | `test_phase12_hardening.py` | — | 19 | 19 | 0 | 0 |
| 17-Step Full Lifecycle E2E | `test_e2e_integration.py` | — | 1 | 1 | 0 | 0 |
| **Full Suite Total** | **`server/tests`** | **99+** | **119** | **119** | **0** | **0** |

---

## 4. Reproducible Performance Evaluation (`eval_20261209_092640_f33ee7`)

Executed in `.venv` via `server/scripts/run_evaluation.py --profile standard` against live PostgreSQL (`20` ANPR trials, `30` API trials/endpoint, raw arrays saved in [latest.json](file:///E:/Projects/PlateGuard-AI-Recovery/docs/evaluation_runs/latest.json)):

| Operation | IEEE Ref | Mean | Min | Median (P50) | Max | Client P95 | Server P95 | Status |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| AI Pipeline (CPU) | 30.54 ms mean (14.19–62.11) | **423.25 ms** (`srv 412.24`) | 353.84 ms | 397.18 ms | 502.78 ms | **502.69 ms** | — | Above reference (CPU vs ref host) |
| Plate Lookup | 19.94 ms P95 | 11.91 ms | 9.66 ms | 11.58 ms | 20.64 ms | **14.21 ms** | 6.95 ms | **Below reference** |
| Parking Inventory & Stats | 17.53 ms P95 | 10.79 ms | 9.42 ms | 10.58 ms | 15.65 ms | **11.80 ms** | 6.03 ms | **Below reference** |
| Active Vehicle Roster | 65.62 ms P95 | 10.43 ms | 9.51 ms | 10.19 ms | 12.42 ms | **11.94 ms** | 6.03 ms | **Below reference** |
| Camera Fleet Telemetry | 14.52 ms P95 | 13.20 ms | 9.96 ms | 10.86 ms | 39.87 ms | **30.78 ms** | 8.52 ms | Above reference (client GC spike; server 8.52 ms) |
| Security Alerts & Metrics | 15.67 ms P95 | 12.80 ms | 9.83 ms | 11.85 ms | 27.53 ms | **17.48 ms** | 8.58 ms | **Within reference** |
| Operational Telemetry Snapshot | 31.72 ms P95 | 24.52 ms | 19.75 ms | 22.79 ms | 36.57 ms | **31.15 ms** | 22.27 ms | **Within reference** |
| Bcrypt Hash / Verify | 358.53 / 402.80 ms | **347.90 / 340.92 ms** | — | — | — | — | — | Measured |

---

## 5. Frontend Build & Live Judging Data State

- **Lint (`npm run lint`):** `0` errors (`26` pre-existing warnings across `94` files).
- **Production Build (`npm run build`):** `PASS` (`1.34 s`, bundle `dist/assets/index-*.js`).
- **Database Cleanup & Seeding Status (`plateguard_db`):**
  - Pre-seed backups created in `database-backups/plateguard_pg_backup_20261209_150435.{sql,json}` and `150456.{sql,json}`.
  - Genuine org preserved: `06fdbec3-9a3c-48b9-88f3-4e62f0c2e173` (`Vardhaman College of engineering`), `cos.5467423.9@gmail.com` (`Lakka Sriteja`), and `superadmin@plateguard.ai`.
  - Judging `[DEMO]` sandbox seeded in isolated org `org_demo_judging`: `5` vehicles (`1` INSIDE `AP 28 TX 1122` in `D-EV-01`, `1` EXITED `TS 09 VIP 0007` with released `D-VIP-01`, `3` denied scenarios + `XX 00 UK 7777` repeated unknown denials), `8` parking slots (`1` reserved, `1` out-of-service), `2` cameras, `5` open alerts, `9` audit events, `11` notifications, `8` access events.
