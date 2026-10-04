# PlateGuard AI — Comprehensive Testing & Quality Assurance Manual

This manual documents the automated testing framework, test suites, execution commands, and verification criteria for the PlateGuard AI platform.

---

## 1. Test Architecture Overview

PlateGuard AI employs a multi-tiered test suite ensuring full-stack correctness from deep optical perception up to frontend UI services and multi-tenant persistence:

```
+-----------------------------------------------------------------------------------------------+
|                                      TESTING SUITE HIERARCHY                                   |
+-----------------------------------+-----------------------------------+-----------------------+
| 1. Backend Integration & Unit     | 2. Neural Perception & Optical    | 3. Frontend Domain    |
| Pytest (36 Tests)                 | YOLOv8 + OpenCV + EasyOCR (8)     | Node / Client (7)     |
+-----------------------------------+-----------------------------------+-----------------------+
```

---

## 2. Backend Automated Test Suites (36 Tests)

### Execution Command
```bash
python -m pytest server/tests -v
```

### Test Modules Breakdown

| Test File | Count | Scope & Coverage |
| :--- | :---: | :--- |
| `server/tests/test_phase12_hardening.py` | 15 | Correlation ID propagation, `/health` multi-component diagnostics, magic byte validation (JPEG, PNG, BMP, WEBP), 10MB entity limit, rate limiting logic, multi-tenant isolation, database pagination, camera fault isolation. |
| `server/tests/test_backend_api.py` | 12 | User authentication, password hashing, JWT verification, tenant scoping, vehicle CRUD, policy evaluation, smart parking workflow, movement tracking, security alerts, telemetry CSV reports. |
| `server/tests/test_e2e_integration.py` | 1 | 17-step full operational vehicle lifecycle from optical ingestion through parking release and audit aggregation. |
| `server/tests/test_anpr.py` | 8 | Neural model loading, EasyOCR engine readiness, blank image rejection, synthetic plate recognition, threshold scoring. |

---

## 3. Frontend Client Service Test Suites (7 Suites, 100+ Assertions)

### Execution Command
```bash
cd client
node src/services/__tests__/vehicles.test.js
node src/services/__tests__/access.test.js
node src/services/__tests__/parking.test.js
node src/services/__tests__/entryExit.test.js
node src/services/__tests__/cameras.test.js
node src/services/__tests__/security.test.js
node src/services/__tests__/telemetry.test.js
```

### Coverage Scope
1. **Vehicles**: Plate normalization, multi-tenant duplicate handling, categorization, status filtering.
2. **Access**: Blacklist/Whitelist evaluation, emergency override, expired registration lockout.
3. **Parking**: Zone/floor occupancy math, slot allocation, release duration calculation.
4. **Entry/Exit**: Movement logging, active roster calculation, unified timeline reconstruction.
5. **Cameras**: Stream status management, FPS/frame loss simulation, fault isolation.
6. **Security & Audit**: Alert generation rules (watchlist, restricted, suspended, repeated denials), alert lifecycle state machine, CSV export formatting.
7. **Telemetry**: Real-time snapshot aggregation, gate throughput distribution, zero-fabrication assertion check.

---

## 4. Code Quality & Production Build

### Static Analysis (`oxlint`)
```bash
cd client
npm run lint
```
*Expected Result: 0 errors.*

### Production Asset Compilation (`vite build`)
```bash
cd client
npm run build
```
*Expected Result: Clean build generating minified production artifacts in `client/dist/` in <3 seconds.*
