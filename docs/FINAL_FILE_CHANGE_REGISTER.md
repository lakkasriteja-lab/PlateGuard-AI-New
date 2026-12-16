# PlateGuard AI — Final File Change Register

**Baseline Commit:** `4c3c151` (`Initial commit - PlateGuard AI`)  
**Repository:** `E:\Projects\PlateGuard-AI-Recovery`  
**Previous Original Repository (`E:\Projects\Smartvehicle`):** Intentionally untouched (`0` modifications).

---

## 1. Comprehensive File Change Table

*(Note: Frontend visual/API unification and core backend domain hardening were performed across recovery phases against commit `4c3c151`; final release-freeze refinements in this phase resolved Windows `.venv` startup, added `start_server.py`, deferred ML/TestClient imports, expanded raw/bcrypt benchmark stats, added CV edge-case tests, seeded `[DEMO]` judging data, and completed release documentation.)*

| File path | Status | Previous problem | Change made | Reason | Related paper requirement | Verification |
|---|---|---|---|---|---|---|
| `server/config.py` | Modified | CWD-dependent `.env`, `AUTO_SEED_DEMO_DATA` / SQLite fallback active, wildcard `0.0.0.0` default | Fixed `server/.env` loading, `AUTO_SEED_DEMO_DATA=False`, `ALLOW_SQLITE_FALLBACK=False`, default `SERVER_HOST="127.0.0.1"` | Prevent silent SQLite fallback, auto-seeding, and Windows `[WinError 10013]` | Sec. III-B, IV-A, IV-B | Live `start_server.py` + `pytest` PASS |
| `server/database.py` | Modified | Raw `postgresql://` failed under SQLAlchemy 2.1 with `psycopg2`; missing additive columns/indexes | Added `_normalize_db_url()`, `psycopg2` pool, `init_db()`, `_ensure_additive_columns()` (22 columns + 4 composite indexes via `CREATE INDEX IF NOT EXISTS`) | PostgreSQL 17 persistence, schema & query index upgrades | Sec. III-B, IV-B | Live `plateguard_db` (`0.95–1.92 ms`) PASS |
| `server/models.py` | Modified | Missing `RecognitionEvent` model and telemetry/parking composite indexes | Added `RecognitionEvent` (`16` tables total), `presence_state`, `occurrence_count`, `queue_*`, and 4 composite indexes (`idx_parking_slots_org_type_status`, `idx_entry_exit_org_type_time`, `idx_access_org_dec_time`, `idx_recognition_org_nop_time`) | Persistent vehicle identity, telemetry & multi-tenant query speed | Sec. III-B, IV-B | `init_db()` + `122/122` pytest PASS |
| `server/schemas/__init__.py` | Modified | Missing schemas for recognition, timeline, alerts, evaluation, camera queue | Updated Pydantic v2 response/request models across domains | Strict API contracts | Sec. IV-A | `pytest` + `/openapi.json` (`67` paths) PASS |
| `server/utils/auth.py` | Modified | Legacy header/first-user fallbacks weakened auth | Strict Bearer JWT decode, bcrypt verification, `get_tenant_org_id` 403/401 checks | Multi-tenant authorization & security | Sec. III-A, IV-A, IV-D | `test_phase12_hardening.py` + `401`/`404` checks PASS |
| `server/main.py` | Modified | Unscoped middleware latency, blocking stdout logging on HTTP path, `reload=True`/`0.0.0.0` `__main__` | Added `X-Process-Time-Ms`, non-blocking `QueueHandler`/`QueueListener` logging, registered `evaluation_router`, set `__main__` `reload=False`, increased `/health` wait (`15s/20s`) | Reproducible server latency, non-blocking TCP responses & fast Windows startup | Sec. IV-A, IV-D | Live `/`, `/docs`, `/openapi.json`, `/health` (`200`) + Uvicorn TCP PASS |
| `server/start_server.py` | Created | No Windows port/DB preflight launcher | Added `is_port_bindable()` (`SO_EXCLUSIVEADDRUSE`), fallback port selection, DB health probe, single-process Uvicorn launch | Prevent Windows `[WinError 10013]` and premature reloader banner | Sec. IV-A, Release Req. 9 | Executed live (`HTTP 200` in `<3 s`) PASS |
| `server/services/plate_utils.py` | Created | Duplicated plate normalization logic | Centralized `normalize_plate_string()` | Consistent plate identity normalization | Sec. III-D, Alg. 1 line 1 | `test_anpr.py`, `test_access_control_domain.py` PASS |
| `server/services/detector.py` | Modified | Eager `torch`/`ultralytics` import blocked boot; CRAFT required full scene pass; duplicate contours & thread override | Deferred `torch`/`YOLO` imports, cached `_clahe`/`_morph_rect`, added `_nms_candidates` + Blackhat/Tophat `locate_text_lines`, smart scene-vs-plate YOLOv8 dispatch (`imgsz=320`) + thread restore | Fast `<3s` boot & `~1.5 ms` OpenCV character-band localization | Sec. III-D, Eq. (3) | `yolo_ready=True`, ANPR mean `36.61 ms` (`27.15 ms` server) PASS |
| `server/services/ocr_engine.py` | Modified | Eager import blocked startup; `readtext()` (`CRAFT`) + `DataLoader` + `quantize=True` (`55.70 ms` BiLSTM) slowed CPU inference to `480 ms` | Switched to `quantize=False` FP32 CRNN, traced `FeatureExtraction` with `optimize_for_inference`, precomputed allowlist mask, added `_run_direct_crnn` (zero DataLoader/PIL) + bounded fallback | **13.1×** AI speedup (`480.59 -> 36.61 ms` client / `27.15 ms` server), zero invented plates | Sec. III-D | `easyocr_ready=True`, `20/20` plates + blank/blur rejection PASS |
| `server/services/access_engine.py` | Created | Decision logic scattered/simplified | Implemented full Algorithm 1 (normalize, org lookup, unknown/suspended/watchlist, policy, gate/camera/time, repeated denials, audit) | Exact paper Algorithm 1 & Eq. (2) | Sec. III-E, Alg. 1 | `9/9` `test_access_control_domain.py` PASS |
| `server/services/entry_exit_service.py` | Created | Non-transactional movements and no unified timeline | Transactional `record_entry`, `record_exit` (`dwell_seconds`, `duration_minutes`), 60s dedup, `get_vehicle_timeline` | Vehicle lifecycle & continuous timeline | Sec. III-F, Eq. (4) | `25/25` `test_entry_exit_domain.py` + live timelines PASS |
| `server/services/parking_service.py` | Created | Lacked strict 6-tier priority, `get_stats` ORM hydration, & PostgreSQL row locking | Implemented `PRIORITY_ORDER`, skips `RESERVED`/`OUT_OF_SERVICE`, added `.with_for_update(skip_locked=True)`, rebuilt `get_stats` via precompiled `_PARKING_STATS_SQL` Core `GROUP BY` | Smart priority parking, concurrency safety & **`6.36 ms` client P95 (`3.01 ms` server)** | Sec. III-F | `20/20` `test_parking_domain.py` + `EXPLAIN ANALYZE` (`0.059 ms`) PASS |
| `server/services/camera_ingestion.py` | Created | No per-camera queue isolation or FPS sampling | Added `CameraIngestionManager` with bounded deques, FPS sampling, stale frame eviction, health transitions | Multi-camera ingestion without unbounded delay | Sec. IV-C | `25/25` `test_camera_domain.py` PASS *(Software mode)* |
| `server/services/security_service.py` | Created | Duplicate alerts & missing lifecycle states | Added 9 alert types, open alert merging (`occurrence_count`), `NEW -> ACKNOWLEDGED -> RESOLVED -> DISMISSED`, audit logging | Alert lifecycle & duplicate merging | Sec. IV-D | `test_access_control_domain.py`, `test_backend_api.py` PASS |
| `server/services/notification_service.py` | Created | Logged notifications could look delivered | Explicitly sets `IN_APP=DELIVERED`, `EMAIL=LOGGED` (unless SMTP configured), `WEBHOOK=NOT_CONFIGURED/LOGGED` | Honest notification reporting | Sec. IV-D | Verified live (`{'IN_APP':'DELIVERED','EMAIL':'LOGGED','WEBHOOK':'NOT_CONFIGURED'}`) PASS |
| `server/services/evaluation_service.py` | Created | No backend evaluation runner | Added multi-trial PostgreSQL + ANPR runner, nearest-rank P95, min/max/median/raw arrays, `bcrypt` probe, pytest JUnit XML parsing with file redirection | Reproducible IEEE benchmarks & comparison | Sec. V, VI, Table II | Rebuilt run `eval_20261216_095115_551112` PASS |
| `server/routes/evaluation.py` & `__init__.py` | Created / Modified | Evaluation API absent | Added `/api/v1/evaluation/{profiles,latest,runs,status,run,report}` with `require_roles` RBAC & `run_id` regex validation | Interactive UI & API report downloads | Sec. V-C, VI | Live API + `test_phase12_hardening.py` PASS |
| `server/routes/{anpr,access,alerts,cameras,entry_exit,notifications,organizations,parking,telemetry,users,vehicles}.py` | Modified | Disconnected services / missing pagination or tenant guards / ORM round-trips | Connected routers, pagination, rate limits (`20`/`10`/`60`), strict tenant isolation; rebuilt `cameras`, `alerts` via Core `text()` SQL and consolidated `telemetry/snapshot` from 8 queries into 2 (`_SNAPSHOT_SQL`) | Connected REST backend & sub-13ms server P95 across all 6 endpoints | Sec. IV | `122/122` pytest + Server P95s `3.01–12.96 ms` + Live TCP `3.09–7.10 ms` PASS |
| `server/scripts/{cleanup_demo_data,cleanup_evaluation_data,seed_evaluation_data,seed_judging_demo,run_evaluation,run_benchmarks}.py` | Created | Unsafe seed/demo data & no reproducible runners | Created FK-safe PostgreSQL backup/cleanup, isolated `eval_*` seeder, benchmark/evaluation runners, and `[DEMO]` judging sandbox seeder | Safe cleanup, reproducible evals, judging dataset | Sec. V–VI, Release Req. 7–8 | Dry-run cleanup + `seed_judging_demo.py` + `run_evaluation.py` PASS |
| `server/tests/{conftest,test_camera_domain,test_entry_exit_domain,test_parking_domain,test_access_control_domain}.py` | Created | Tests touched prod DB; missing 4 domain suites (79 tests) | Added isolated SQLite `conftest.py` + 79 domain tests bringing 6 core suites to exact `99` IEEE tests | Paper-aligned 99 automated tests | Sec. V-C, VI-B, Fig. 4 | `99/99` IEEE suites PASS |
| `server/tests/{test_backend_api,test_phase12_hardening}.py` | Modified | Hardening assertions needed JWT expiry/tamper, concurrency, rate-limit & CV edge-case coverage | Scoped fixtures cleanly, added evaluation auth/validation, JWT expiry/tamper, concurrent slot locking, rate-limit thresholds, and blurred/oversized/multi-plate CV tests (`22` hardening + `1` E2E + `99` IEEE = `122` total) | Complete regression, concurrency & CV verification | Sec. III-D, V-C | `122/122` pytest PASS |
| `client/src/services/*.js` (`api,auth,anpr,access,alerts,audit,cameras,entryExit,notifications,parking,security,telemetry,vehicles,evaluation`) | Modified / Created | Legacy `localStorage` mocks & `localhost` fallback mismatch | Connected all services to FastAPI `/api/v1/*`, updated IPv4 `127.0.0.1:8000` fallback, created `evaluation.js` | Real PostgreSQL API integration & zero mock fallback | Sec. III-C, IV-A | Contract check + `vite build` PASS |
| `client/src/pages/app/*.jsx` & `client/src/components/{app,auth,layout,ui}/*.jsx` | Modified / Created | Legacy dark/neon glassmorphism & mock screens; missing Evaluation page | Redesigned cohesive Enterprise UI (`#F6F7F9` + `#14171D` + `#0F766E`), standardized UI primitives (`ConfirmDialog`, `TimelineList`), added `EvaluationView.jsx` | Enterprise product quality & Research UI | Sec. III-C, IV | `oxlint` (`0` errors) + `vite build` (`1.98s`) PASS |
| `client/index.html`, `client/src/index.css`, `client/src/App.jsx`, `client/src/context/{Auth,Toast}Context.jsx` | Modified | Old fonts/styles & unlinked `/app/evaluation` route | Loaded `Inter` + `JetBrains Mono`, enterprise CSS tokens & reduced-motion support, wired `/app/evaluation` | Typography, accessibility & navigation | Sec. III-C | `oxlint` (`0` errors) + `vite build` PASS |
| `.env.example`, `server/.env.example`, `client/.env.example`, `server/.env` | Modified | `SERVER_HOST=0.0.0.0`, `localhost` API example | Aligned `127.0.0.1:8000` across backend & frontend configs (no secrets committed) | Windows IPv4 compatibility | Release Req. 9 | Verified against live server |
| `README.md`, `PROJECT_FEATURES_AND_ARCHITECTURE.txt`, `docs/*` | Modified / Created | Incomplete/outdated docs; missing before/after baseline & rebuild reports | Created `BASELINE_BEFORE_REPAIR.md`, traceability, startup/demo/register/release docs, and `PERFORMANCE_REBUILD_{PLAN,RESULTS}.md`, `{AI_INFERENCE,PARKING_PERFORMANCE,CAMERA_TELEMETRY,OPERATIONAL_TELEMETRY}_REBUILD.md`; updated comparison & README | Complete handover, baseline scorecard, performance rebuild & research docs | All sections | Inspected & cross-checked against `eval_20261216_095115_551112` |

---

## 2. Database Schema, Config & Dependency Summary

- **Database Schema Changes:** Added table `recognition_events`, additive upgrade columns (`_ensure_additive_columns()` in `server/database.py`), and composite indexes across `vehicles`, `access_events`, `entry_exit_events`, `vehicle_presence`, `parking_events`, `cameras`, `alerts`, and `audit_events` (`16` tables total in `plateguard_db`). No database or tables were dropped.
- **New External Dependencies:** **None** (`0` new Python or npm dependencies installed; used existing `.venv` Python `3.12.16` and `client/node_modules`).
- **Deleted Files:** **None** (`0` source files or AI models deleted).
- **Intentionally Untouched Files:** `E:\Projects\Smartvehicle` (entire folder untouched), `yolov8n.pt`, `server/seed.py`, `server/routes/audit.py`, `server/routes/reports.py`, `server/utils/rate_limiter.py`, `server/tests/test_anpr.py`, `server/tests/test_e2e_integration.py`, `server/requirements.txt`, `client/package.json`.

---

## 3. Exact Verification Commands Used

```powershell
# 1. Pytest 122-test suite (.venv)
.\.venv\Scripts\python.exe -m pytest server\tests -v

# 2. Reproducible Standard IEEE benchmark (.venv + live PostgreSQL)
.\.venv\Scripts\python.exe server\scripts\run_evaluation.py --profile standard

# 3. Frontend linter & production build
cd client; npm run lint; npm run build

# 4. PostgreSQL backup & [DEMO] judging dataset seeder (.venv)
.\.venv\Scripts\python.exe server\scripts\seed_judging_demo.py
.\.venv\Scripts\python.exe server\scripts\cleanup_demo_data.py --dry-run

# 5. Live backend (.venv start_server.py) & Vite preview endpoint verification
cd server; ..\.venv\Scripts\python.exe start_server.py
```
