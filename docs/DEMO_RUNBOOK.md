# PlateGuard AI — Live Judging Demonstration Runbook

**Demo Sandbox Tenant:** `org_demo_judging` (`[DEMO] Vardhaman Judging Sandbox`)  
**Genuine Tenant Preserved:** `06fdbec3-9a3c-48b9-88f3-4e62f0c2e173` (`Vardhaman College of engineering` — kept completely isolated from demo rows)

---

## 1. Pre-Demo Preparation

1. Start Backend (`Terminal 1`):
   ```powershell
   cd E:\Projects\PlateGuard-AI-Recovery
   .\.venv\Scripts\Activate.ps1
   cd server
   python start_server.py
   ```
2. Start Frontend (`Terminal 2`):
   ```powershell
   cd E:\Projects\PlateGuard-AI-Recovery\client
   npm run dev
   ```
3. *(Already seeded — only re-run if resetting demo state)*:
   ```powershell
   .\.venv\Scripts\python.exe server\scripts\seed_judging_demo.py
   ```
4. Verify API docs open cleanly at `http://127.0.0.1:8000/docs` and `/health` reports `HEALTHY` (`PostgreSQL`, `YOLOv8`, `EasyOCR`).

---

## 2. Demo Credentials (Isolated `[DEMO]` Sandbox Only)

- **URL:** `http://localhost:5173/login`
- **Demo Admin:** `demo.admin@plateguard.local` / `DemoJudge_2026!`
- **Demo Operator:** `demo.operator@plateguard.local` / `DemoOperator_2026!`

*(All entities in this organization carry explicit `[DEMO]` labels and must not be represented as real-world campus operations.)*

---

## 3. Step-by-Step Judging Presentation Sequence (7 Minutes)

1. **System Health & Architecture Overview (`/app/dashboard`):**
   - Point out the topbar health badge (`HEALTHY · PostgreSQL`) and real operational metrics (`5` `[DEMO]` vehicles registered, `1` active vehicle inside, `5` open security alerts, `1/8` parking slot occupied, `2/2` software-mode cameras online).
2. **Vehicle-Centric Registry & Unified Identity (`/app/vehicles`):**
   - Show all 5 registered `[DEMO]` vehicles (`AP 28 TX 1122` Active EV, `TS 09 VIP 0007` Exited VIP, `KA 05 SP 4001` Suspended, `DL 01 WL 9999` Watchlist, `MH 12 VS 2026` Visitor).
3. **Real AI ANPR Pipeline Upload & Access Execution (`/app/scanner`):**
   - Upload a clean synthetic or real license plate image (or a blank/noise image to demonstrate genuine `no_plate_found` refusal with zero fabricated plates).
   - Point out the live breakdown: YOLOv8/OpenCV localization confidence, EasyOCR normalized string, inference latency (ms), registry match, and Access Decision Engine outcome.
4. **Algorithm 1 Access Control Policy & Denials (`/app/access-control`):**
   - Show the active Zero-Trust policy (`allow_visitors=False`, `repeated_denial_threshold=3`).
   - Evaluate `MH 12 VS 2026` (Policy denial: Visitors not permitted), `KA 05 SP 4001` (`SUSPENDED_VEHICLE`), `DL 01 WL 9999` (`WATCHLIST_VEHICLE`), and `XX 00 UK 7777` (`UNKNOWN_VEHICLE` / `REPEATED_ACCESS_DENIAL`).
5. **Priority Smart Parking & Restrictions (`/app/parking`):**
   - Show all 8 bays (`D-EMG-01` → `D-ACC-01` → `D-EV-01` **Occupied by `AP 28 TX 1122`** → `D-VIP-01` **Released after exit** → `D-STF-01` → `D-STD-01`, plus `D-RES-01` Reserved and `D-OOS-01` Out-of-Service).
6. **Entry–Exit Lifecycle & Unified Timeline (`/app/entry-exit`):**
   - Inspect active presence (`AP 28 TX 1122` inside) and search `TS09VIP0007` in Vehicle Timeline to show the complete linked sequence: Access Allow → Entry (`t_in`) → Parking Allocation (`D-VIP-01`) → Exit (`t_out`, 25 min dwell) → Slot Release.
   - *(Live interaction optional)* Click Exit on `AP 28 TX 1122` to demonstrate real-time slot release.
7. **Security Alerts, Honest Notifications & Multi-Camera Bounded Queues (`/app/alerts`, `/app/cameras`):**
   - Inspect merged open alert occurrence counts (`XX 00 UK 7777`), acknowledge/resolve an alert, note notification status (`IN_APP: DELIVERED`, `EMAIL: LOGGED`, `WEBHOOK: NOT_CONFIGURED`), and run a bounded-queue burst test in `/app/cameras` (`simulate-burst`) clearly labeled **Software Test Mode**.
8. **Reproducible IEEE Research Evaluation (`/app/evaluation`):**
   - Inspect saved evaluation run `eval_20261209_092640_f33ee7`, showing live CPU inference + PostgreSQL P95 timings (including separated Client vs Server P95 and `bcrypt` timing), `99/99` IEEE pytest suite pass status, `8/8` E2E steps, JSON/CSV/MD downloads, and preserved Paper Sec. VI-D limitations.

---

## 4. Safe Post-Demo Cleanup

```powershell
cd E:\Projects\PlateGuard-AI-Recovery
.\.venv\Scripts\Activate.ps1
python server\scripts\cleanup_demo_data.py --execute
```
This removes `org_demo_judging` and demo users while creating a PostgreSQL backup first and preserving `Vardhaman College of engineering`, `Lakka Sriteja`, `superadmin@plateguard.ai`, and saved `docs/evaluation_runs/` reports.
