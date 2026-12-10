# PlateGuard AI — Setup & Execution Guide (Windows 11 + `.venv`)

**Repository:** `E:\Projects\PlateGuard-AI-Recovery`  
**Python Environment:** `E:\Projects\PlateGuard-AI-Recovery\.venv` (Python `3.12.16`)  
**Database:** PostgreSQL (`localhost:5432/plateguard_db`)  
**Frontend:** React 19 + Vite 8 + Tailwind CSS v4 (`client/`)

---

## 1. Environment Configuration

1. **Backend (`server/.env`):** Copy `server/.env.example` to `server/.env` and verify PostgreSQL credentials (no secrets committed):
   ```env
   SERVER_HOST=127.0.0.1
   SERVER_PORT=8000
   CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   DATABASE_URL=postgresql://postgres:<password>@localhost:5432/plateguard_db
   AUTO_SEED_DEMO_DATA=False
   ALLOW_SQLITE_FALLBACK=False
   JWT_SECRET_KEY=<change-this-secret-in-production>
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=1440
   YOLO_MODEL_PATH=../yolov8n.pt
   ANPR_CONFIDENCE_THRESHOLD=80.0
   ANPR_DEVICE=auto
   ```
2. **Frontend (`client/.env` optional):** Defaults cleanly to `http://127.0.0.1:8000/api/v1` via [api.js](file:///E:/Projects/PlateGuard-AI-Recovery/client/src/services/api.js). Copy `client/.env.example` if overriding `VITE_API_URL`.
3. **AI Model Weights:** Ensure `yolov8n.pt` exists at the repository root (downloaded/present); EasyOCR weights cache locally under the user profile on first initialization.

---

## 2. Launching the Application

### Terminal 1 — FastAPI Backend (`.venv`)
```powershell
cd E:\Projects\PlateGuard-AI-Recovery
.\.venv\Scripts\Activate.ps1
cd server
python start_server.py
```
- **API Root:** `http://127.0.0.1:8000/`
- **Swagger Docs:** `http://127.0.0.1:8000/docs`
- **Health Probe:** `http://127.0.0.1:8000/health`
- **API Base URL:** `http://127.0.0.1:8000/api/v1`

*(Note: `start_server.py` checks PostgreSQL connectivity and Windows TCP port availability before launching single-process Uvicorn cleanly, preventing Windows `--reload` `[WinError 10013]` socket-lock conflicts and 10s startup races.)*

### Terminal 2 — React Frontend (Dev or Production Preview)
```powershell
cd E:\Projects\PlateGuard-AI-Recovery\client
npm run dev
```
- **Frontend UI URL:** `http://localhost:5173` (or `npx vite preview --host 127.0.0.1 --port 3000` for production `dist/` preview at `http://127.0.0.1:3000`).

---

## 3. Automated Tests, IEEE Evaluation & Demo Management

```powershell
# Activate root virtual environment
cd E:\Projects\PlateGuard-AI-Recovery
.\.venv\Scripts\Activate.ps1

# 1. Run full automated suite (99 core IEEE tests + 20 hardening/CV/E2E = 119 tests)
python -m pytest server\tests -v

# 2. Run reproducible Standard or Stress IEEE benchmark (auto-cleans its own eval_* org)
python server\scripts\run_evaluation.py --profile standard
python server\scripts\run_evaluation.py --profile stress

# 3. Seed clearly labeled [DEMO] judging sandbox (backs up PostgreSQL first)
python server\scripts\seed_judging_demo.py

# 4. Preview or safely remove confirmed [DEMO] records while preserving genuine orgs
python server\scripts\cleanup_demo_data.py --dry-run
python server\scripts\cleanup_demo_data.py --execute
```

### Frontend Build & Lint
```powershell
cd E:\Projects\PlateGuard-AI-Recovery\client
npm run lint
npm run build
```

---

## 4. Troubleshooting (Windows 11)

- **`[WinError 10013]` on `0.0.0.0:8000`:** Check lingering Python processes (`Get-NetTCPConnection -LocalPort 8000`) or use `127.0.0.1` via `python start_server.py` (which verifies exclusive bindability and falls back to `8001`+ if needed).
- **`/docs` unreachable right after `uvicorn --reload`:** Do not use `--reload` for demonstrations on Windows; `python start_server.py` prints the ready URL only after FastAPI completes startup.
- **PostgreSQL Connection Refused:** Confirm the Windows `postgresql` service is running on port `5432` and `server/.env` has the valid password for `plateguard_db`.
