# PlateGuard AI — Backend Startup Diagnosis, Fix & Verification

**Date:** 2026-12-09  
**Host Environment:** Windows 11 · Python 3.12.16 · Virtual Environment `E:\Projects\PlateGuard-AI-Recovery\.venv` · PostgreSQL (`localhost:5432/plateguard_db`)  
**Verified API URL:** `http://127.0.0.1:8000` (Swagger UI: `http://127.0.0.1:8000/docs`, OpenAPI JSON: `http://127.0.0.1:8000/openapi.json`, Health: `http://127.0.0.1:8000/health`)

---

## 1. Root Cause Diagnosis

Systematic process, socket, import-timing, and HTTP probing on Windows 11 isolated two compounding root causes behind `[WinError 10013]` and `/docs` browser unreachability:

1. **Reloader Banner-Before-Ready Race & Synchronous Heavy ML Imports (~10–13 s block):**
   - When started with `uvicorn main:app --host 127.0.0.1 --port 8000 --reload`, Uvicorn's `WatchFiles` supervisor opened the socket and printed `INFO: Uvicorn running on http://127.0.0.1:8000` immediately (~`0.3 s`) *before* spawning the `SpawnProcess` worker (`multiprocessing`).
   - Meanwhile, importing `main.py` -> `routes.anpr` -> `detector.py` / `ocr_engine.py` / `evaluation_service.py` executed synchronous top-level imports of `torch`, `ultralytics`, `easyocr`, and `fastapi.testclient`, delaying `Application startup complete` and `accept()` by **`10.4 s` – `13.0 s`**.
   - Direct timing probes proved that HTTP requests to `/docs` during that `0.3 s – 9.5 s` window hung/timed out (`The operation has timed out` / `Unable to connect to the remote server`), causing Chrome to report that the site could not be reached even though Uvicorn had already printed `Uvicorn running on http://127.0.0.1:8000`.
2. **Windows Wildcard Binding (`0.0.0.0`) & Reloader Process-Tree Socket Conflicts (`[WinError 10013]`):**
   - Under `.venv` + `--reload` on Windows, `venvlauncher` spawns a 3-process hierarchy (`.venv` shim -> `WatchFiles` parent -> `multiprocessing.spawn` worker). Interrupting `--reload` can leave child/parent processes holding `127.0.0.1:8000` (observed active prior process tree `24372 -> 15856 -> 10744` listening on `127.0.0.1:8000`).
   - Subsequent `--host 0.0.0.0 --port 8000` launches collide with existing socket ownership / Windows Defender wildcard restrictions, raising `[WinError 10013]`. (`netsh int ipv4 show excludedportrange protocol=tcp` showed only ports `80` and `50000–50059` excluded, confirming port `8000` itself is free once `127.0.0.1` is unbound.)

---

## 2. Changes Applied

1. **Non-Blocking AI Initialization ([detector.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/services/detector.py), [ocr_engine.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/services/ocr_engine.py)):**
   - Moved `import torch`, `from ultralytics import YOLO`, and `import easyocr` out of module import scope into their existing background daemon threads (`_init_yolo` and `_init_easyocr`), preserving `wait_until_ready()` synchronization while allowing FastAPI and `/docs` to bind in `<3 s`.
2. **Deferred TestClient Import ([evaluation_service.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/services/evaluation_service.py)):**
   - Moved `from fastapi.testclient import TestClient` inside `execute_evaluation()`, removing unnecessary runtime startup imports and the `StarletteDeprecationWarning`.
3. **Windows-Safe Default Host & Startup Alignment ([config.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/config.py), [main.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/main.py), `server/.env`, [server/.env.example](file:///E:/Projects/PlateGuard-AI-Recovery/server/.env.example)):**
   - Updated default `SERVER_HOST` from `0.0.0.0` to `127.0.0.1` (`SERVER_PORT=8000`).
   - Updated `main.py` `__main__` entrypoint to run single-process (`reload=False`) and updated `/health` readiness wait timeouts (`15.0 s` / `20.0 s`) so background YOLO/EasyOCR warm-up resolves cleanly.
4. **Preflight Windows Launcher ([start_server.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/start_server.py)):**
   - Added `start_server.py`, which checks `SO_EXCLUSIVEADDRUSE` TCP bindability (auto-selecting an open fallback port if `8000` is unavailable), checks PostgreSQL connectivity before boot, and runs single-process Uvicorn so `Uvicorn running on http://127.0.0.1:8000` prints only after `Application startup complete.`

---

## 3. Verification Results

All runtime checks below were executed against `.venv` (`E:\Projects\PlateGuard-AI-Recovery\.venv\Scripts\python.exe`):

| Check | Status | Actual Observed Result |
|---|---|---|
| `.venv` Activation (`Activate.ps1`) | **PASS** | Activates `E:\Projects\PlateGuard-AI-Recovery\.venv\Scripts\python.exe` (`Python 3.12.16`, `ExecutionPolicy: RemoteSigned`) |
| Backend Startup (`python start_server.py`) | **PASS** | PostgreSQL schema sync completed, `Application startup complete.` logged in `<3 s`, process remained running on `127.0.0.1:8000` (PID `12940`) |
| `GET http://127.0.0.1:8000/` | **PASS** | HTTP `200` (`{"platform":"PlateGuard AI Enterprise Platform",...,"status":"OPERATIONAL"}`) |
| `GET http://127.0.0.1:8000/docs` | **PASS** | HTTP `200` (`1062` bytes Swagger UI HTML) |
| `GET http://127.0.0.1:8000/openapi.json` | **PASS** | HTTP `200`, valid OpenAPI `3.1.0` schema containing `67` paths |
| `GET http://127.0.0.1:8000/health` | **PASS** | HTTP `200`, `status: "HEALTHY"`, PostgreSQL `connected: true` (`2.54 ms`), `yolo_ready: true`, `opencv_ready: true`, `easyocr_ready: true` (`device: "CPU"`) |
| `GET http://127.0.0.1:8000/api/v1/anpr/status` | **PASS** | HTTP `200`, `status: "ONLINE"` |
| Full `.venv` Pytest Suite (`pytest server\tests -v`) | **PASS** | `117 passed, 0 failed, 0 skipped` in `42.90 s` |
| Automated Chrome GUI Check of `/docs` | **BLOCKED** | `chrome_devtools` MCP browser automation is unavailable in this agent environment; HTTP/HTML delivery of `/docs` was verified directly via PowerShell `Invoke-WebRequest`. |

*(Temporary verification server PID `12940` was stopped cleanly after completing checks so port `8000` is free when you run the startup command.)*

---

## 4. Exact PowerShell Startup Command Sequence

```powershell
cd E:\Projects\PlateGuard-AI-Recovery
.\.venv\Scripts\Activate.ps1
cd server
python start_server.py
```

Once `INFO: Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)` appears:
- Swagger UI: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/health`
- API Base URL: `http://127.0.0.1:8000/api/v1`
