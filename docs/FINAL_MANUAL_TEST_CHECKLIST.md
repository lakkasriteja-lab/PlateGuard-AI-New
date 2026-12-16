# PlateGuard AI — Final Manual Test Checklist (Pre-Demo Browser Walkthrough)

Because automated interactive browser control (`chrome_devtools` MCP) was unavailable in this environment, execute this 5-minute Chrome checklist manually once before live presentation.

---

## 1. Startup Sequence

1. **Terminal 1 — Backend (`.venv`):**
   ```powershell
   cd E:\Projects\PlateGuard-AI-Recovery
   .\.venv\Scripts\Activate.ps1
   cd server
   python start_server.py
   ```
   Confirm `http://127.0.0.1:8000/health` displays `"status": "HEALTHY"` (`PostgreSQL`, `yolo_ready: true`, `easyocr_ready: true`).
2. **Terminal 2 — Frontend:**
   ```powershell
   cd E:\Projects\PlateGuard-AI-Recovery\client
   npm run dev
   ```
3. Open **Google Chrome** (`DevTools -> Console` open to verify zero runtime JS errors) at `http://localhost:5173/login`.

---

## 2. Step-by-Step Interactive Browser Checks

- [ ] **1. Login & Auth Context:** Sign in with `[DEMO]` Admin (`demo.admin@plateguard.local` / `DemoJudge_2026!`). Verify redirect to `/app/dashboard`, topbar shows `[DEMO] Vardhaman Judging Sandbox`, and browser `localStorage` holds a valid JWT (refresh `F5` keeps session active).
- [ ] **2. Dashboard Metrics:** Verify non-hardcoded DB counts load (`5` registered vehicles, `1` active inside, `1/8` parking bay occupied, `2/2` software cameras online, `5` open security alerts) with clean console.
- [ ] **3. Vehicle Registry (`/app/vehicles`):** Test search/filter; register a fresh demo vehicle (e.g., `TS 08 AB 1234`, class `EV`, category `VIP`) and confirm it persists across page refresh (`F5`).
- [ ] **4. ANPR Scanner (`/app/scanner`):**
  - Upload a clear license plate image (use a clean real-plate photo or sharp high-contrast image) -> verify detected plate text, confidence %, inference latency (`ms`), registry lookup, and decision panel.
  - Upload a blank/non-plate image -> verify honest `no_plate_found` state with zero fabricated plates.
- [ ] **5. Access Control (`/app/access-control`):** Evaluate `MH 12 VS 2026` (`VISITORS_NOT_PERMITTED`), `KA 05 SP 4001` (`SUSPENDED_VEHICLE`), `DL 01 WL 9999` (`WATCHLIST_VEHICLE`), and an unknown plate -> confirm `DENY` decisions and reasons render cleanly.
- [ ] **6. Entry–Exit & Parking Allocation (`/app/entry-exit`, `/app/parking`):**
  - Trigger an **Entry** for the allowed vehicle registered in Step 3 -> confirm `ALLOW`, bay allocation (respecting `EMERGENCY > ACCESSIBLE > EV > VIP > STAFF > STANDARD` and skipping `D-RES-01` Reserved / `D-OOS-01` Out-of-Service), and `Present`/`INSIDE` status.
  - Trigger **Exit** -> verify dwell duration calculation, parking slot release back to `AVAILABLE`, and unified vehicle timeline continuity (`/app/entry-exit` timeline drawer/panel).
- [ ] **7. Cameras & Security Alerts (`/app/cameras`, `/app/alerts`, `/app/notifications`):**
  - On `/app/cameras`, verify software test-mode badge and run `simulate-burst` -> confirm `queueDepth <= queueCapacity`, stale-frame drops, and `DEGRADED`/overflow alert generation without affecting peer cameras.
  - On `/app/alerts` & `/app/notifications`, acknowledge/resolve a test alert and confirm notification status distinguishes `IN_APP: DELIVERED` from `EMAIL: LOGGED` / `WEBHOOK: NOT_CONFIGURED`.
- [ ] **8. Research & Evaluation (`/app/evaluation`):** Confirm `eval_20261216_095115_551112` loads cleanly (`99/99` IEEE suites, `8/8` E2E steps, ANPR & backend P95 tables, Paper Sec. VI-D limitations) and test downloading the JSON/CSV/MD report artifacts.
- [ ] **9. Organization Isolation & Logout:** Log out; verify protected routes (`/app/dashboard`) redirect to `/login`.
- [ ] **10. Pre-Stage Reset (Optional):** Delete the temporary vehicle registered in Step 3 (or re-run `.\.venv\Scripts\python.exe server\scripts\seed_judging_demo.py`) so `[DEMO]` sandbox starts crisp for judges.
