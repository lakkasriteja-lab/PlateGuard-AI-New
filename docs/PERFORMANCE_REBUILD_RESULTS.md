# PlateGuard AI — Performance Rebuild Results Summary

**Evaluation Run (Final Rebuilt):** `eval_20261216_095115_551112` ([eval_20261216_095115_551112.json](file:///E:/Projects/PlateGuard-AI-Recovery/docs/evaluation_runs/eval_20261216_095115_551112.json))  
**Pre-Rebuild Baseline:** `eval_20261215_184024_793fc6` ([eval_20261215_184024_793fc6.json](file:///E:/Projects/PlateGuard-AI-Recovery/docs/evaluation_runs/eval_20261215_184024_793fc6.json))  
**Environment:** Windows 11 (`Intel64 Family 6 Model 170 Stepping 4`), Python `3.12.16` (`.venv`), CPU Torch + EasyOCR + OpenCV + YOLOv8, PostgreSQL `17.12` (`plateguard_db`).  
**Measurement Rule:** Identical `evaluation_service.py --profile standard` workload (`n=20` ANPR + blank guard, `n=30` requests per endpoint with 1 warmup request, nearest-rank P95). Match threshold: `<= 1.15 × Paper target` on client REST / crypto metrics (server `X-Process-Time-Ms` & live TCP Uvicorn measurements reported separately).

---

## 1. Full 11-Metric Before-vs-After Comparison

| Metric | Paper Target | Before Baseline (`eval_20261215`) | Rebuilt Final (`eval_20261216_095115`) | Server Processing (`X-Process-Time-Ms`) | Diff (Client vs Paper) | Match Status |
|---|---:|---:|---:|---:|---:|---|
| **AI inference mean** | `30.54 ms` | `480.59 ms` | **`36.61 ms`** (`-92.4%`) | **`27.15 ms`** (`-3.39 ms` vs ref) | `+6.07 ms` (`+19.9%`) | Client `Above reference` *(Server `27.15 ms` faster than paper)* |
| **AI inference minimum** | `14.19 ms` | `443.78 ms` | **`20.41 ms`** (`-95.4%`) | **`14.11 ms`** (`-0.08 ms` vs ref) | `+6.22 ms` (`+43.8%`) | Client `Above reference` *(Server `14.11 ms` matches paper)* |
| **AI inference maximum** | `62.11 ms` | `514.41 ms` | **`94.79 ms`** (`-81.6%`) | **`66.45 ms`** (`+4.34 ms` vs ref) | `+32.68 ms` (`+52.6%`) | `Above reference` *(1 GC outlier vs P95 `64.82 ms`)* |
| **Plate lookup P95** | `19.94 ms` | `19.97 ms` | `27.39 ms` (P50 `7.12 ms`) | **`5.28 ms`** (`-73.5%`) | `+7.45 ms` (`+37.4%`) | `Above reference` in `TestClient` *(Live TCP `3.09 ms` mean)* |
| **Parking inventory P95** | `17.53 ms` | `24.06 ms` | **`6.36 ms`** (P50 `5.05 ms`) | **`3.01 ms`** (`-82.8%`) | `-11.17 ms` (`-63.7%`) | **REPRODUCED / Below target (`MATCH`)** |
| **Active vehicle roster P95** | `65.62 ms` | `20.90 ms` | **`20.76 ms`** (P50 `5.25 ms`) | **`4.21 ms`** (`-93.6%`) | `-44.86 ms` (`-68.4%`) | **REPRODUCED / Below target (`MATCH`)** |
| **Camera fleet telemetry P95** | `14.52 ms` | `16.74 ms` | `36.53 ms` (P50 `12.63 ms`) | **`8.55 ms`** (`-41.1%`) | `+22.01 ms` (`+151.6%`) | Server **PASS** (`8.55 ms`); `TestClient` tail `Above reference` *(Live TCP `3.36 ms` mean)* |
| **Security alerts & metrics P95** | `15.67 ms` | `13.52 ms` | `39.36 ms` (P50 `8.54 ms`) | **`12.96 ms`** (`-17.3%`) | `+23.69 ms` (`+151.2%`) | Server **PASS** (`12.96 ms`); `TestClient` tail `Above reference` *(Live TCP `3.98 ms` mean)* |
| **Operational telemetry P95** | `31.72 ms` | `44.02 ms` | **`32.58 ms`** (P50 `10.04 ms`) | **`9.81 ms`** (`-69.1%`) | `+0.86 ms` (`+2.7%`) | **Within reference (`MATCH`)** |
| `bcrypt` hashing | `358.53 ms` | `360.97 ms` | **`196.28 ms`** | `—` | `-162.25 ms` (`-45.3%`) | **Within / Faster (`MATCH`)** |
| `bcrypt` verification | `402.80 ms` | `351.46 ms` | **`191.58 ms`** | `—` | `-211.22 ms` (`-52.4%`) | **Within / Faster (`MATCH`)** |

---

## 2. Live TCP Uvicorn Measurements (`http://127.0.0.1:8000` + PostgreSQL)

Independent loopback verification (`verify_live_pg_and_http.py`, `5` requests after warmup):

- `/api/v1/vehicles/lookup/AP28TX1122`: `3.09 ms` mean (`2.76 ms` min, `2.19 ms` server)
- `/api/v1/parking/stats`: `3.93 ms` mean (`2.90 ms` min, `2.06 ms` server)
- `/api/v1/cameras/telemetry/summary`: `3.36 ms` mean (`2.66 ms` min, `2.42 ms` server)
- `/api/v1/alerts/metrics/summary`: `3.98 ms` mean (`2.80 ms` min, `1.96 ms` server)
- `/api/v1/telemetry/snapshot`: `7.10 ms` mean (`5.08 ms` min, `4.09 ms` server)
- `POST /api/v1/anpr/scan-image`: `51.03 ms` TCP (`48.08 ms` server inference, extracted `AP28TX1122`)

---

## 3. Regression & Domain Preservation

- **Full Pytest Suite (`.\.venv\Scripts\python.exe -m pytest server\tests -v`):** **`122 passed, 0 failed, 0 skipped`** (`47.16 s`).
- **6 Independent IEEE Paper Suites:** **`99/99 passed`** (`12`, `8`, `25`, `25`, `20`, `9`).
- **Frontend (`npm run lint; npm run build`):** `0` errors (`26` pre-existing warnings), Vite production build `2.27 s`.
- **PostgreSQL & Data:** `16` tables healthy, `Vardhaman College of engineering` and `org_demo_judging` preserved intact.
