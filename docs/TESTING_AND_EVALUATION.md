# PlateGuard AI — Testing, Evaluation & Frontend Quality Report

**Evaluation Timestamp:** 2026-12-15T18:41:31Z  
**Hardware / Runtime:** Windows-11-10.0.26300-SP0 · Intel64 Family 6 Model 170 Stepping 4 · Python 3.12.16 (`.venv`) · PostgreSQL (`psycopg2`) · CPU Inference (`yolo_ready=True`, `opencv_ready=True`, `easyocr_ready=True`)

---

## 1. Automated Test Suite Results (99 Core IEEE Tests + 23 Hardening/CV/Concurrency/E2E)

All tests executed in isolated temporary databases via `server/tests/conftest.py` (zero skipped tests):

| Suite | Module | Expected | Passed | Failed | Skipped |
|---|---|---:|---:|---:|---:|
| Backend API | `server/tests/test_backend_api.py` | 12 | 12 | 0 | 0 |
| ANPR service | `server/tests/test_anpr.py` | 8 | 8 | 0 | 0 |
| Camera domain | `server/tests/test_camera_domain.py` | 25 | 25 | 0 | 0 |
| Entry-exit domain | `server/tests/test_entry_exit_domain.py` | 25 | 25 | 0 | 0 |
| Parking domain | `server/tests/test_parking_domain.py` | 20 | 20 | 0 | 0 |
| Access-control domain | `server/tests/test_access_control_domain.py` | 9 | 9 | 0 | 0 |
| **IEEE 6-Suite Total** | **6 core suites** | **99** | **99** | **0** | **0** |
| Hardening, CV, JWT/Concurrency & E2E | `test_phase12_hardening.py` + `test_e2e_integration.py` | 23 | 23 | 0 | 0 |
| **Full Backend Total** | **`pytest server/tests -v`** | **122** | **122** | **0** | **0** |

### End-to-End Lifecycle Verification
Verified in `test_entry_exit_domain.py::test_25_complete_ieee_end_to_end_lifecycle_scenario` and `test_e2e_integration.py`:
`Login/Register -> Vehicle Registration -> ANPR Recognition -> Authorization -> Entry -> Priority Parking Allocation -> Telemetry -> Exit -> Slot Release -> Alert Handling (NEW -> ACKNOWLEDGED -> RESOLVED) -> Unified Timeline Retrieval`.

---

## 2. Reproducible Benchmark Results vs. Historical Paper Values

Executed via [run_evaluation.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/scripts/run_evaluation.py) (also callable from the **Research & Evaluation** UI page `/app/evaluation`) against live PostgreSQL (`localhost:5432/plateguard_db`) using isolated `eval_*` tenants (cleaned up automatically):
- **Final Standard Profile (`eval_20261215_184024_793fc6`):** `anpr_trials=20`, `api_trials=30` per endpoint, `99/99` IEEE pytest PASS, `8/8` E2E PASS (`mean AI 480.59 ms`, `Camera client P95 16.74 ms`, `Alerts client P95 13.52 ms`, `bcrypt 360.97 / 351.46 ms`).
- **Pre-Optimization Standard Profile (`eval_20261209_092640_f33ee7`):** `anpr_trials=20`, `api_trials=30` per endpoint, `99/99` IEEE pytest PASS.
- **Stress Profile (`eval_20261209_065042_a216c0`):** `anpr_trials=40`, `api_trials=60` per endpoint, `99/99` IEEE pytest PASS, `8/8` E2E PASS.

See [IEEE_RESULTS_COMPARISON.md](file:///E:/Projects/PlateGuard-AI-Recovery/docs/IEEE_RESULTS_COMPARISON.md) for the full Standard + Stress metric tables separating client end-to-end P95 from server processing P95 (`X-Process-Time-Ms`), and `docs/evaluation_runs/latest.json` for raw machine-readable output.

---

## 3. Research Limitations Preserved

In strict accordance with IEEE research integrity:
1. **Optical Accuracy Not Benchmarked on Labeled Dataset:** Recognition accuracy percentages are not claimed because no labeled external ANPR benchmark dataset was evaluated.
2. **Night-Time & Adverse Lighting:** Low-light and glare performance require physical IR illumination and field evaluation.
3. **Physical RTSP & Barrier Hardware:** Multi-camera bounded queues and frame sampling were validated in software test mode; physical RTSP IP camera deployment and relay hardware remain future validation.
4. **Hardware-Dependent Latency:** Historical paper latencies (30.54 ms) came from a separate original environment; CPU execution of full YOLOv8n + EasyOCR in the recovered PostgreSQL environment measured 317.57 ms mean.
5. **Notification Channels:** Development mode logs `EMAIL` and `WEBHOOK` dispatches as `LOGGED` or `NOT_CONFIGURED` unless real SMTP/webhook endpoints are configured; logged events are never reported as `DELIVERED`.

---

## 4. Frontend Quality Report

### Design System Decisions
- **Palette:** Warm Porcelain canvas (`#F6F7F9`), crisp White panels (`#FFFFFF`) with `1px solid #E2E6EC` borders, Deep Graphite navigation rail (`#14171D`), and Deep Pine-Teal accent (`#0F766E`).
- **Semantic Consistency:** Forest Green (`ALLOW`, `ONLINE`, `INSIDE`, `AVAILABLE`), Crimson (`DENY`, `BLACKLIST`, `WATCHLIST`, `CRITICAL`, `OFFLINE`, `OCCUPIED`), Amber (`DEGRADED`, `SUSPENDED`, `RESERVED`, `NEW`/`ACKNOWLEDGED`), Neutral Slate (`OUTSIDE`, `STOPPED`, `OUT_OF_SERVICE`, `DISMISSED`).
- **Typography:** `Inter` for UI labels/body, `JetBrains Mono` with `tabular-nums` for plates, latencies, and numeric metrics.
- **Anti-Cliché Elimination:** Removed all dark neon cyan glows, blue-purple gradient text, pervasive backdrop-blur glassmorphism, oversized shadows, and decorative animations; added `prefers-reduced-motion` media query support.

### Pages Redesigned & Components Standardized
- **Shared Components:** `Button`, `Panel`/`GlassCard`, `Badge`, `StatusBadge`, `Input`, `Select`, `Table` (sortable + `PaginationBar`), `Modal`, `ConfirmDialog`, `PageHeader`, `MetricCard`, `EmptyState`, `LoadingState` (skeleton rows), `TimelineList`, `ToastContext`.
- **Console Pages (14 PostgreSQL-connected views):** `DashboardView`, `ScannerView`, `VehiclesView`, `AccessControl`, `EntryExitView`, `ParkingView`, `CamerasView`, `Alerts`, `AnalyticsView`, `ReportsView`, `EvaluationView` (`/app/evaluation`), `BillingView`, `Settings`, `OrganizationsView`.
- **Public & Auth Pages:** `Home`, `Login`, `Register`, `Features`, `Solutions`, `HowItWorks`, `About`, `Contact`, `Privacy`, `Terms`, `Navbar`, `Footer`, `PageLayout`.

### Build, Lint, Responsive & Accessibility Checks
- `npm run lint` (`oxlint`): **0 errors** (26 warnings across 94 files; zero errors in app views).
- `npm run build` (`vite build`): **Passed** in `2.23s` (`dist/assets/index-*.js`).
- **Live E2E & Bundle Verification:** `14/14` live HTTP/E2E checks passed against `127.0.0.1:8000` + PostgreSQL + `localhost:3000`; interactive Chrome DevTools automation was blocked by missing `chrome_devtools` MCP connectivity in the agent environment.
- **Accessibility & Responsive:** Semantic `<nav>`, `<main>`, `<header>`, `role="dialog"`, `aria-modal="true"`, `aria-label` on icon buttons, keyboard `ESC` modal dismissal, visible `focus-visible:ring-[#0F766E]` outlines, mobile slide-over sidebar drawer (`lg:hidden`), and responsive table wrappers (`overflow-x-auto`).
