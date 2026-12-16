# PlateGuard AI — Final Known Limitations & Production Hardening Disclosure

All limitations below are directly observed from code inspection, test execution, and benchmark evaluation on `2026-12-16` and must be disclosed honestly during technical reviews and viva defense.

---

## 1. Research Paper & Evaluation Scope Limitations (Preserved from Paper Sec. VI-D)

1. **No External Labeled ANPR Accuracy Benchmark:** Recognition accuracy (character/plate accuracy rate on real-world benchmark datasets like SSIG or UFPR-ALPR) was not measured. Evaluation ANPR tests verify pipeline execution, latency, malformed/empty rejection, and blank/blur non-fabrication (`no_plate_found=True`) using synthetic and controlled test frames.
2. **Physical RTSP Cameras Not Validated:** Multi-camera ingestion, FPS sampling, bounded queues, stale-frame dropping, overflow handling, and fault isolation (`25/25` tests) were validated in **Software Test Mode** (`SIMULATED` / `ingest-frame` / `simulate-burst`). Live RTSP IP streams and hardware barrier relays remain future field deployment work.
3. **Daylight / Synthetic Preprocessing Only for Low-Light:** Night-time and adverse-weather OCR relies solely on OpenCV bilateral filtering and CLAHE without physical infrared (IR) camera illumination validation.
4. **Hardware & Methodology Differences vs. Original Paper Table II:**
   - Original IEEE paper measurements (`30.54 ms` AI mean, `14.19 ms` min, `62.11 ms` max, `14.52–65.62 ms` P95 backend) were captured on the authors' original development environment and test set.
   - Rebuilt CPU + PostgreSQL evaluation (`eval_20261216_095115_551112`) achieves **`27.15 ms` server ANPR mean** (`14.11 ms` min, `66.45 ms` max) and **`3.01–12.96 ms` server P95s** across all 6 backend endpoints (with live TCP Uvicorn means `3.09–7.10 ms`). However, full HTTP multipart `TestClient` client wall-clock ANPR latency (`36.61 ms` mean, `94.79 ms` max outlier) and `TestClient` AnyIO portal tail latencies on Plate lookup (`27.39 ms`), Camera telemetry (`36.53 ms`), and Security alerts (`39.36 ms`) remain above the paper reference values.
5. **Synthetic Font Character Ambiguity:** In CPU EasyOCR testing with `cv2.FONT_HERSHEY_SIMPLEX`, visually similar glyph pairs (`0`/`O`, `2`/`Z`, `9`/`Q`) can interchange occasionally on synthetic rendered plates (`AUD99EV2026` read as `AUD9QEV2026` during audit). Real license plate fonts and pre-demo test images should be inspected directly during manual verification.

---

## 2. Environment & Deployment Limitations

6. **Interactive Browser GUI Automation Blocked in Agent Runtime:** Frontend `oxlint` (`0` errors), Vite production build (`935 ms`), and HTTP `200` preview serving (`/`, `/login`, `/app/dashboard`) passed, but interactive Chrome DOM click-through and browser console inspection were blocked because `chrome_devtools` MCP was unavailable in the agent environment. Run [FINAL_MANUAL_TEST_CHECKLIST.md](file:///E:/Projects/PlateGuard-AI-Recovery/docs/FINAL_MANUAL_TEST_CHECKLIST.md) manually before final stage demo.
7. **Notification Channels (`EMAIL` & `WEBHOOK`) Run in Logged Mode:** Without configured SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`) or webhook endpoints, `IN_APP` notifications are marked `DELIVERED`, while `EMAIL` and `WEBHOOK` are transparently recorded as `LOGGED` or `NOT_CONFIGURED`.

---

## 3. Pre-Production Security Hardening Items (Required Before Public Exposure)

8. **Unauthenticated Demo Login Endpoint (`server/routes/auth.py`):** `POST /api/v1/auth/demo-login` issues JWT tokens by role/org without password verification (`test_backend_api.py::test_auth_demo_login_impersonation` exercises it). Gate or disable this route behind an explicit `ENABLE_DEMO_LOGIN=False` environment toggle before public deployment.
9. **Development `JWT_SECRET_KEY` Fallback & Permissive `CORS_ORIGINS` (`server/config.py`):** Replace the development default `JWT_SECRET_KEY` via `server/.env` with a cryptographically random secret, and remove wildcard `"*"` from `CORS_ORIGINS` (using exact allowed origins with `allow_credentials=True`).
10. **Minor Stale Text in `docs/SETUP_AND_EXECUTION.md`:** Line 64 references `119 tests` from an earlier milestone while the actual suite contains **122 tests** (`99` IEEE + `23` hardening/E2E).
