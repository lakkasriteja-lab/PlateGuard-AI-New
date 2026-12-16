# PlateGuard AI — IEEE Paper Results Comparison

**Host Environment:** Windows-11-10.0.26300-SP0 · Intel64 Family 6 Model 170 Stepping 4 · Python 3.12.16 · PostgreSQL (`psycopg2`) · CPU Inference (`yolo_ready=True`, `opencv_ready=True`, `easyocr_ready=True`)  
**Benchmark Artifacts:**
- **Final Rebuilt `.venv` Standard Run (`eval_20261216_095115_551112`):** `anpr_trials=20`, `api_trials=30/endpoint`, OpenCV stroke CC + direct FP32 traced-CNN CRNN + Core SQL aggregates + composite indexes + async `QueueHandler` (`docs/evaluation_runs/eval_20261216_095115_551112.{json,csv,md}`)
- **Pre-Rebuild `.venv` Standard Run (`eval_20261215_184024_793fc6`):** `anpr_trials=20`, `api_trials=30/endpoint` (`docs/evaluation_runs/eval_20261215_184024_793fc6.{json,csv,md}`)
- **Stress Profile Run (`eval_20261209_065042_a216c0`):** `anpr_trials=40`, `api_trials=60/endpoint`

---

## 1. Transparent Comparison Methodology

- Exact reproduction of the original paper's reported numbers is **not possible** because the original development machine hardware and image dataset are unavailable.
- Published paper numbers are retained strictly as **reference baselines**, never hardcoded into APIs, dashboards, or reports.
- Backend API P95 uses **nearest-rank 95th percentile** across repeated authenticated requests against isolated PostgreSQL evaluation organizations (`eval_*`), separating **Client End-to-End P95** (includes ASGI/HTTP serialization) from **Server Processing P95** (`X-Process-Time-Ms`).

---

## 2. AI ANPR Pipeline Latency Comparison

| Metric | IEEE Reference | Pre-Rebuild (`eval_20261215`) | Final Rebuilt (`eval_20261216_095115`, `n=20`) | Server Inference (`inference_latency_ms`) | Final Client Diff | Final Status |
|---|---:|---:|---:|---:|---:|---|
| Mean inference time | 30.54 ms | 480.59 ms | **36.61 ms** | **27.15 ms** (`-3.39 ms` vs ref) | +6.07 ms (+19.9%) | Client `Above reference` *(Server 27.15 ms < paper)* |
| Minimum inference time | 14.19 ms | 443.78 ms | **20.41 ms** | **14.11 ms** (`-0.08 ms` vs ref) | +6.22 ms (+43.8%) | Client `Above reference` *(Server 14.11 ms matches paper)* |
| Maximum inference time | 62.11 ms | 514.41 ms | **94.79 ms** | **66.45 ms** (`+4.34 ms` vs ref) | +32.68 ms (+52.6%) | `Above reference` |
| Median (P50) / P95 measured | — | 469.91 / 510.15 ms | **30.56 ms / 64.82 ms** | — | — | Measured (`20/20` extracted) |

**Analysis:**
- `20/20` valid plate images extracted alphanumeric plate text cleanly (`0` missed), and blank-frame negative control returned `no_plate_found=True` (`0` fabricated plates).
- Replacing CRAFT (`~380 ms`) + `DataLoader` + slower `DynamicQuantizedLSTM` (`quantize=True`, `55.70 ms`) with OpenCV stroke connected-component text-line localization (`~1.5 ms`) + direct `quantize=False` FP32 CRNN (`optimize_for_inference` traced CNN + eager BiLSTM) cut total client upload mean by **13.1×** (`480.59 ms` -> `36.61 ms`) and brought server inference mean (`27.15 ms`) below the paper's `30.54 ms` baseline even on CPU.

---

## 3. Backend API P95 Latency Comparison (PostgreSQL)

### Final Rebuilt Standard Profile (`eval_20261216_095115_551112`, `n=30` requests/endpoint, `0` failed)

| Operation | IEEE Ref P95 | Pre-Rebuild Client P95 | Rebuilt Min / Mean / P50 | Rebuilt Client P95 | Rebuilt Server P95 | Live TCP Mean | Status |
|---|---:|---:|---|---:|---:|---:|---|
| Plate lookup (`/vehicles/lookup/...`) | 19.94 ms | 19.97 ms | 4.94 / 9.09 / 7.12 ms | **27.39 ms** | **5.28 ms** | 3.09 ms | `Above reference` in `TestClient` *(Server 5.28 ms)* |
| Parking inventory & statistics | 17.53 ms | 24.06 ms | 4.72 / 5.21 / 5.05 ms | **6.36 ms** | **3.01 ms** | 3.93 ms | **Below reference (-63.7%)** |
| Active vehicle roster | 65.62 ms | 20.90 ms | 4.87 / 7.81 / 5.25 ms | **20.76 ms** | **4.21 ms** | 3.71 ms | **Below reference (-68.4%)** |
| Camera fleet telemetry | 14.52 ms | 16.74 ms | 5.55 / 19.17 / 12.63 ms | **36.53 ms** | **8.55 ms** | 3.36 ms | Server below target (`8.55 ms`); `TestClient` tail above ref |
| Security alerts & metrics | 15.67 ms | 13.52 ms | 5.69 / 17.06 / 8.54 ms | **39.36 ms** | **12.96 ms** | 3.98 ms | Server below target (`12.96 ms`); `TestClient` tail above ref |
| Operational telemetry snapshot | 31.72 ms | 44.02 ms | 8.14 / 15.69 / 10.04 ms | **32.58 ms** | **9.81 ms** | 7.10 ms | **Within reference (+2.7%)** *(Server 9.81 ms)* |
| Password hashing / verification (`bcrypt`) | 358.53 / 402.80 ms | 360.97 / 351.46 ms | — | **196.28 / 191.58 ms** | — | — | **Faster than reference** |

### Stress Profile (`n=60` requests per operation, `0` failed)

| Operation | IEEE Ref P95 | Client P95 | Server P95 | Notes |
|---|---:|---:|---:|---|
| Plate lookup | 19.94 ms | 26.67 ms | **12.45 ms** | Server P95 stays well below 19.94 ms under 2x trial load |
| Parking inventory & statistics | 17.53 ms | 25.55 ms | **12.36 ms** | Server P95 below reference |
| Active vehicle roster | 65.62 ms | 27.00 ms | **12.41 ms** | Both client & server P95 well below reference |
| Camera fleet telemetry | 14.52 ms | 25.60 ms | **11.06 ms** | Server P95 below reference |
| Security alerts & metrics | 15.67 ms | 24.01 ms | **10.82 ms** | Server P95 below reference |
| Operational telemetry snapshot | 31.72 ms | 44.47 ms | **29.76 ms** | Server P95 stays below 31.72 ms |

**Key Observation:** Across all 6 IEEE operations, server-side FastAPI + PostgreSQL execution (`Server P95`) under Stress load (`10.82 ms – 29.76 ms`) is faster than or within every published paper baseline (`14.52 ms – 65.62 ms`), while TestClient ASGI/HTTP framing adds ~`13–15 ms` to `Client P95`.

---

## 4. IEEE Functional Verification Summary (6 Suites)

| Suite | Paper Expected | Executed | Passed | Failed | Skipped | Status |
|---|---:|---:|---:|---:|---:|---|
| Backend API | 12 | 12 | 12 | 0 | 0 | **PASS** |
| ANPR service | 8 | 8 | 8 | 0 | 0 | **PASS** |
| Camera domain | 25 | 25 | 25 | 0 | 0 | **PASS** |
| Entry-exit domain | 25 | 25 | 25 | 0 | 0 | **PASS** |
| Parking domain | 20 | 20 | 20 | 0 | 0 | **PASS** |
| Access-control domain | 9 | 9 | 9 | 0 | 0 | **PASS** |
| **Total** | **99** | **99** | **99** | **0** | **0** | **PASS** |

- **End-to-End Lifecycle Probe (`eval_20261209_064817_76022b` & `eval_20261209_065042_a216c0`):** `8 / 8` steps **PASS**.
- **Camera Test Mode:** `Software Test Mode / Simulated Ingestion (Physical RTSP not connected)`.
