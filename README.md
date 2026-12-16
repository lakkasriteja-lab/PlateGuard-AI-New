# PlateGuard AI

### *AI-Based Vehicle-Centric Intelligent Access and Parking Management*

[![FastAPI](https://img.shields.io/badge/FastAPI-0.165-009688.svg?style=flat)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-0F766E.svg?style=flat)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16+-336791.svg?style=flat)](https://www.postgresql.org)
[![YOLOv8](https://img.shields.io/badge/YOLOv8-Ultralytics-14171D.svg?style=flat)](https://ultralytics.com)
[![EasyOCR](https://img.shields.io/badge/EasyOCR-PyTorch-14171D.svg?style=flat)](https://github.com/JaidedAI/EasyOCR)
[![Tests](https://img.shields.io/badge/IEEE%20Tests-99%2F99%20Passed%20(115%20Total)-15803D.svg?style=flat)](#9-testing--verification)

---

## 1. Overview

**PlateGuard AI** is a full-stack, multi-tenant enterprise software implementation of the IEEE research architecture **“AI-Based Vehicle-Centric Intelligent Access and Parking Management.”**

Rather than treating Automatic Number Plate Recognition (ANPR) as an isolated camera trigger, PlateGuard AI resolves every recognized license plate into a persistent, organization-scoped **vehicle identity** in PostgreSQL and synchronizes optical perception, 12-step access authorization, transactional entry/exit movement tracking, priority-based smart parking allocation, multi-camera bounded ingestion, security alerts, multi-channel notifications, and audit trails in one unified platform.

---

## 2. Core Contributions Implemented

1. **Vehicle-Centric Persistent Identity (`server/services/plate_utils.py`, `server/models.py`)**
   - Alphanumeric plate normalization, organization-scoped vehicle registry lookup, vehicle class/category, authorization status (`ACTIVE`, `SUSPENDED`, `RESTRICTED`, `WATCHLIST`), presence state (`INSIDE`, `OUTSIDE`), recognition confidence/metadata, `RecognitionEvent` ledger, and unified chronological vehicle timelines.
2. **Real AI ANPR Perception Pipeline (`server/services/detector.py`, `server/services/ocr_engine.py`, `server/routes/anpr.py`)**
   - Binary magic-byte validation (`JPEG`, `PNG`, `WEBP`, `BMP`), 10 MB payload ceiling (`HTTP 413`), proportional downscaling (`>1920px`), **YOLOv8** vehicle/plate detection, **OpenCV** preprocessing (grayscale, cubic resize, bilateral filtering, CLAHE contrast enhancement, Sobel edge & contour aspect validation), **EasyOCR** character extraction, confidence filtering, inference latency measurement, and CPU/GPU support.
   - Returns genuine `no_plate_found: true` when no valid plate is detected without fabricating plates.
3. **12-Step Access Decision Engine (`server/services/access_engine.py`)**
   - Evaluates: (1) plate normalization, (2) org-scoped lookup, (3) unknown vehicle denial + alert, (4) suspended vehicle denial + alert, (5) watchlist/blacklist denial + alert, (6) organization policy flags, (7) gate & camera context checks, (8) after-hours time restrictions, (9) recent denial counting, (10) repeated-denial threshold alert escalation, (11) mandatory `AuditEvent` logging for every decision, and (12) presence untouched on `DENY`.
4. **Transactional Entry/Exit Lifecycle (`server/services/entry_exit_service.py`)**
   - Prevents duplicate active entries (`INSIDE` guard + 60-second scan deduplication), rejects invalid exits when no active entry exists, computes dwell duration (`dwell_seconds`, `duration_minutes`), allocates/releases parking slots transactionally, and synthesizes unified vehicle timelines across recognitions, access decisions, movements, parking, and alerts.
5. **Priority-Based Smart Parking (`server/services/parking_service.py`)**
   - Allocates available bays using the exact IEEE priority hierarchy:
     `1. EMERGENCY` → `2. ACCESSIBLE` → `3. EV` → `4. VIP` → `5. STAFF` → `6. STANDARD`
   - Strictly skips `OCCUPIED`, `RESERVED`, and `OUT_OF_SERVICE` slots, computes duration-based tariffs on release, and reports per-class occupancy breakdowns (`byClass`).
6. **Multi-Camera Bounded Ingestion (`server/services/camera_ingestion.py`)**
   - Per-camera isolated bounded queues (`queue_capacity`), target inference FPS frame sampling, stale-frame dropping, overflow monitoring, health state derivation (`ONLINE`, `DEGRADED`, `OFFLINE`, `STOPPED`), automatic camera alerts (`CAMERA_OFFLINE`, `CAMERA_DEGRADED`, `QUEUE_OVERFLOW`), and software test mode endpoints (`/ingest-frame`, `/simulate-burst`).
7. **Security Alerts, Notifications & Audit Trails (`server/services/security_service.py`, `server/services/notification_service.py`)**
   - Supports 9 alert types with duplicate open alert merging (`occurrence_count` tracking) and lifecycle transitions (`NEW` → `ACKNOWLEDGED` → `RESOLVED` / `DISMISSED`).
   - Dispatches `IN_APP`, `EMAIL`, and `WEBHOOK` notifications while honestly distinguishing `DELIVERED`, `LOGGED` (development mode), `NOT_CONFIGURED`, and `FAILED`.
8. **PostgreSQL Multi-Tenant Isolation & Hardened Auth (`server/database.py`, `server/utils/auth.py`)**
   - Enforces strict JWT Bearer authentication (`HTTP 401` when missing/invalid) and strict `organization_id` isolation (`HTTP 403` on cross-tenant spoofing) across all 16 PostgreSQL tables (`psycopg2`) with composite indexes and pagination.
9. **Enterprise Operations Console (`client/src/`)**
   - Redesigned React 19 + Tailwind CSS v4 interface using a Porcelain (`#F6F7F9`), Graphite (`#14171D`), and Deep Pine-Teal (`#0F766E`) design system with `Inter` + `JetBrains Mono` (`tabular-nums`), standardized accessible UI components, and 100% live FastAPI/PostgreSQL data across all 13 console pages.

---

## 3. System Architecture

```text
[ Vehicle Image / Camera Frame ]
               │
               ▼
[ Input Hardening: Magic Bytes, 10MB Limit, >1920px Downscale ]
               │
               ▼
[ ANPR Pipeline: YOLOv8 + OpenCV (Bilateral, CLAHE, Sobel) + EasyOCR ]
               │
               ▼
[ Vehicle-Centric Identity (Normalized Plate + Organization Scope) ]
               │
               ▼
[ 12-Step Access Decision Engine (Policy, Gate, Time, Denials, Audit) ]
       │                                         │
  [ ALLOW ]                                  [ DENY ]
       │                                         │
       ├─► Entry Event & Presence = INSIDE       ├─► Security Alert (Merged Open)
       ├─► Priority Parking Allocation           ├─► Notifications (IN_APP/EMAIL/WEBHOOK)
       ├─► Exit Dwell & Bay Auto-Release         └─► Immutable Audit Event
       └─► Unified Vehicle Timeline & Telemetry
```

---

## 4. Repository Structure

```text
PlateGuard-AI-Recovery/
├── client/                              # React 19 + Vite 8 + Tailwind CSS v4 Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── app/AppLayout.jsx        # Graphite sidebar shell, top header, notifications
│   │   │   ├── auth/ProtectedRoute.jsx  # JWT & role-based route protection
│   │   │   └── ui/                      # Standardized enterprise design system components
│   │   ├── context/                     # AuthContext, ToastContext
│   │   ├── pages/                       # Public pages, Login, Register
│   │   │   └── app/                     # 14 PostgreSQL-connected console views (incl. /app/evaluation)
│   │   └── services/                    # Axios/REST clients wired to FastAPI /api/v1/*
│   └── package.json
├── server/                              # FastAPI + SQLAlchemy + AI Backend
│   ├── routes/                          # 15 versioned REST API routers (/api/v1/*)
│   ├── services/                        # detector, ocr_engine, access_engine, parking_service,
│   │                                    # entry_exit_service, camera_ingestion, security_service,
│   │                                    # notification_service, evaluation_service, plate_utils
│   ├── schemas/                         # Pydantic v2 schemas
│   ├── utils/                           # JWT/bcrypt auth, sliding-window rate limiter
│   ├── scripts/
│   │   ├── cleanup_demo_data.py         # Safe FK-aware PostgreSQL backup & trial cleanup CLI
│   │   ├── cleanup_evaluation_data.py   # Isolated eval_* dataset cleanup CLI
│   │   ├── seed_evaluation_data.py      # Tagged multi-org evaluation seeder
│   │   ├── seed_judging_demo.py         # Clearly labeled [DEMO] judging sandbox seeder
│   │   ├── run_evaluation.py            # Reproducible Standard/Stress IEEE evaluation CLI
│   │   └── run_benchmarks.py            # Legacy micro-benchmark runner
│   ├── start_server.py                  # Windows-safe port/DB preflight Uvicorn launcher
│   ├── tests/                           # 119 Pytest tests (99 across 6 core IEEE suites)
│   ├── models.py                        # 16 SQLAlchemy models + composite indexes
│   ├── database.py                      # PostgreSQL (psycopg2) engine + additive schema check
│   ├── config.py                        # CWD-independent settings loader
│   └── main.py                          # FastAPI app entrypoint & /health diagnostics
├── docs/                                # Audit, Architecture, Traceability, Evaluation & Cleanup docs
└── yolov8n.pt                           # YOLOv8 Nano weights
```

---

## 5. Prerequisites & Installation

### Prerequisites
- **Python 3.12+** (with `ultralytics`, `easyocr`, `opencv-python`, `fastapi`, `sqlalchemy`, `psycopg2-binary`, `bcrypt`, `pyjwt`, `pytest`)
- **Node.js 20+** and **npm**
- **PostgreSQL 16+** running locally (configured in `server/.env`)

### Setup
1. **Configure Backend Environment (`server/.env`):**
   ```env
   SERVER_HOST=0.0.0.0
   SERVER_PORT=8000
   CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]
   DATABASE_URL=postgresql://postgres:<password>@localhost:5432/plateguard_db
   JWT_SECRET_KEY=<your-secret-key>
   AUTO_SEED_DEMO_DATA=False
   ```
2. **Install Dependencies (if setting up a fresh environment):**
   ```powershell
   pip install -r server/requirements.txt
   cd client
   npm install
   ```

---

## 6. Running the Complete Application

### 1. Start the FastAPI Backend
```powershell
cd E:\Projects\PlateGuard-AI-Recovery
.\.venv\Scripts\Activate.ps1
cd server
python start_server.py
```
- API Docs (Swagger UI): `http://127.0.0.1:8000/docs`
- Health Diagnostics: `http://127.0.0.1:8000/health`

### 2. Start the React Frontend
```powershell
cd E:\Projects\PlateGuard-AI-Recovery\client
npm run dev
```
- Web Console: `http://localhost:5173`

### 3. Production Frontend Build & Lint
```powershell
cd E:\Projects\PlateGuard-AI-Recovery\client
npm run lint
npm run build
```

---

## 7. Database Cleanup Utility

To inspect, back up, and safely remove demo/trial records while preserving real organizations and administrator accounts:
```powershell
# Preview backup and trial classification (dry run)
C:\Users\lakka\miniconda3\envs\plateguard\python.exe server/scripts/cleanup_demo_data.py --dry-run

# Create SQL + JSON backups and remove confirmed demo rows
C:\Users\lakka\miniconda3\envs\plateguard\python.exe server/scripts/cleanup_demo_data.py --execute
```
See [docs/DATABASE_CLEANUP.md](docs/DATABASE_CLEANUP.md) for backup and foreign-key deletion details.

---

## 8. Key API Endpoints

| Domain | Endpoints |
|---|---|
| **Auth & Users** | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `GET/POST /api/v1/users` |
| **Organizations** | `GET/POST /api/v1/organizations`, `GET/PUT /api/v1/organizations/current`, `PATCH /api/v1/organizations/{id}/status` |
| **Vehicles** | `GET/POST /api/v1/vehicles`, `GET/PUT/DELETE /api/v1/vehicles/{id}`, `GET /api/v1/vehicles/lookup/{plate}` |
| **ANPR** | `GET /api/v1/anpr/status`, `POST /api/v1/anpr/scan-image`, `POST /api/v1/anpr/scan-and-process`, `GET /api/v1/anpr/history` |
| **Access Control** | `GET/PUT /api/v1/access/policy`, `POST /api/v1/access/evaluate`, `GET /api/v1/access/events` |
| **Entry & Exit** | `POST /api/v1/entry-exit/entry`, `POST /api/v1/entry-exit/exit`, `GET /api/v1/entry-exit/active`, `GET /api/v1/entry-exit/events`, `GET /api/v1/entry-exit/timeline/{plate}` |
| **Smart Parking** | `GET/POST /api/v1/parking/areas`, `GET/POST /api/v1/parking/slots`, `PATCH /api/v1/parking/slots/{id}`, `GET /api/v1/parking/stats`, `POST /api/v1/parking/allocate`, `POST /api/v1/parking/release`, `GET/PUT /api/v1/parking/tariffs` |
| **Cameras** | `GET/POST /api/v1/cameras`, `PUT/DELETE /api/v1/cameras/{id}`, `POST /api/v1/cameras/{id}/ingest-frame`, `POST /api/v1/cameras/{id}/simulate-burst`, `GET /api/v1/cameras/telemetry/summary` |
| **Alerts & Notifications** | `GET/POST /api/v1/alerts`, `PATCH /api/v1/alerts/{id}/status`, `GET /api/v1/notifications`, `POST /api/v1/notifications/test-dispatch` |
| **Telemetry & Reports** | `GET /health`, `GET /api/v1/telemetry/snapshot`, `/throughput`, `/feed`, `/analytics`, `GET /api/v1/reports/audit-logs`, `GET /api/v1/reports/export/csv` |
| **IEEE Evaluation** | `GET /api/v1/evaluation/profiles`, `/latest`, `/runs`, `/status/{run_id}`, `POST /api/v1/evaluation/run`, `GET /api/v1/evaluation/report/{run_id}?format=json\|csv\|md` |

---

## 9. Testing & Verification

Tests run in isolated temporary databases via `server/tests/conftest.py` so the active PostgreSQL database is never modified during test runs.

```powershell
cd E:\Projects\PlateGuard-AI-Recovery
.\.venv\Scripts\python.exe -m pytest server\tests -v
```

| Suite | File | Result |
|---|---|---:|
| Backend API | `server/tests/test_backend_api.py` | 12 / 12 passed |
| ANPR Service | `server/tests/test_anpr.py` | 8 / 8 passed |
| Camera Domain | `server/tests/test_camera_domain.py` | 25 / 25 passed |
| Entry-Exit Domain | `server/tests/test_entry_exit_domain.py` | 25 / 25 passed |
| Parking Domain | `server/tests/test_parking_domain.py` | 20 / 20 passed |
| Access-Control Domain | `server/tests/test_access_control_domain.py` | 9 / 9 passed |
| **IEEE 6-Suite Total** | — | **99 / 99 passed (0 skipped)** |
| Security Hardening, CV, Concurrency & E2E | `test_phase12_hardening.py` + `test_e2e_integration.py` | 23 / 23 passed |
| **Full Backend Suite Total** | — | **122 / 122 passed** |

---

## 10. Performance Benchmarks (Reproducible)

Run reproducible multi-trial evaluations against live PostgreSQL (`localhost:5432/plateguard_db`) or trigger them directly from the **Research & Evaluation** page (`/app/evaluation`):
```powershell
.\.venv\Scripts\python.exe server\scripts\run_evaluation.py --profile standard
.\.venv\Scripts\python.exe server\scripts\run_evaluation.py --profile stress
```

Measured on `Windows-11-10.0.26300-SP0` (Intel64 CPU, Python 3.12.16 `.venv`, PostgreSQL, CPU inference) in `eval_20261215_184024_793fc6` (**Standard**, `20` ANPR / `30` API trials per endpoint) vs. historical values reported in the IEEE paper:

| Metric | Historical Paper Value | Standard Measured (Client / Server P95) | Samples |
|---|---:|---|---:|
| AI pipeline mean latency | 30.54 ms | **480.59 ms** (`server mean 466.67 ms`) | 20 |
| AI pipeline min / max | 14.19 / 62.11 ms | **443.78 / 514.41 ms** (`P95: 510.15 ms`) | 20 |
| Plate lookup P95 | 19.94 ms | **19.97 ms** client / **8.21 ms** server | 30 |
| Parking inventory P95 | 17.53 ms | **24.06 ms** client / **8.62 ms** server | 30 |
| Active vehicle roster P95 | 65.62 ms | **20.90 ms** client / **12.50 ms** server | 30 |
| Camera fleet telemetry P95 | 14.52 ms | **16.74 ms** client / **9.80 ms** server | 30 |
| Security alerts P95 | 15.67 ms | **13.52 ms** client / **6.42 ms** server | 30 |
| Operational telemetry snapshot P95 | 31.72 ms | **44.02 ms** client / **32.65 ms** server | 30 |
| `bcrypt` hash / verify | 358.53 / 402.80 ms | **360.97 / 351.46 ms** | 1 |

See [Baseline Before Repair](docs/BASELINE_BEFORE_REPAIR.md), [IEEE Results Comparison](docs/IEEE_RESULTS_COMPARISON.md), and [Final Verification Report](docs/FINAL_VERIFICATION_REPORT.md) for the complete Before-and-After Scorecard.

---

## 11. Research Scope & Limitations

- **Recognition Accuracy:** Optical recognition accuracy was not measured on a labeled benchmark dataset; only pipeline execution and latency were benchmarked.
- **Night-Time Illumination:** Low-light and glare conditions require physical IR illumination and field evaluation.
- **Physical RTSP & Gate Hardware:** Multi-camera bounded queues and sampling were validated in software test mode; physical RTSP IP camera feeds and relay barriers remain future deployment validation.
- **External Notifications:** Email and webhook channels log locally (`LOGGED` / `NOT_CONFIGURED`) in development unless SMTP/webhook endpoints are configured, and are never falsely reported as `DELIVERED`.

---

## 12. Technical Documentation

- [Implementation Audit](docs/IMPLEMENTATION_AUDIT.md)
- [IEEE Requirement Traceability](docs/IEEE_REQUIREMENT_TRACEABILITY.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Testing, Benchmarks & Frontend Quality Report](docs/TESTING_AND_EVALUATION.md)
- [Baseline Before Repair](docs/BASELINE_BEFORE_REPAIR.md)
- [Setup & Execution Guide](docs/SETUP_AND_EXECUTION.md)
- [Judging Demo Runbook](docs/DEMO_RUNBOOK.md)
- [Backend Startup & Verification](docs/BACKEND_STARTUP_AND_VERIFICATION.md)
- [IEEE Paper Implementation Traceability](docs/IEEE_PAPER_IMPLEMENTATION_TRACEABILITY.md)
- [IEEE Results Comparison](docs/IEEE_RESULTS_COMPARISON.md)
- [Final File Change Register](docs/FINAL_FILE_CHANGE_REGISTER.md)
- [Final Release Checklist](docs/FINAL_RELEASE_CHECKLIST.md)
- [Final Verification Report](docs/FINAL_VERIFICATION_REPORT.md)
- [Database Cleanup Guide](docs/DATABASE_CLEANUP.md)
- [Research Methodology](docs/METHODOLOGY.md)
- [API Reference](docs/API.md)
- [System Limitations](docs/LIMITATIONS.md)
