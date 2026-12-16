# PlateGuard AI — Performance Rebuild Plan

**Baseline Commit:** `794f9dc96692ef503bd140410fc661cf2c25c638` (`Final release: Complete PlateGuard AI implementation`)  
**Pre-Rebuild Backup:** Scratch patch `pre_rebuild_diff.patch` preserving all local working-tree modifications + existing `eval_20261215_184024_793fc6` & PostgreSQL backups under `database-backups/`.  
**Hardware / Runtime:** Windows 11 x64 (`22` logical cores), Python `3.12.16` (`.venv`), PyTorch `2.15.0+cpu`, OpenCV `5.1.0`, EasyOCR, YOLOv8 (`yolov8n.pt`), PostgreSQL `17.12` (`plateguard_db`).  
**Baseline Regression Command:** `.\.venv\Scripts\python.exe -m pytest server\tests -v` -> `122 passed, 0 failed, 0 skipped`.

---

## 1. Six Unmatched Target Metrics & Empirical Root Causes

| Metric | Paper Target | Current (`eval_20261215_184024_793fc6`) | Verified Bottleneck from Profiling |
|---|---:|---:|---|
| **AI inference mean** | `30.54 ms` | `480.59 ms` | (1) `EasyOCR.readtext()` runs full CRAFT neural detector (~`350–400 ms` on CPU) even on already-cropped plate ROIs; (2) `EasyOCR` instantiates PIL + `torch.utils.data.DataLoader(pin_memory=True)` per call + optional 2nd contrast pass; (3) `YOLOv8` COCO `yolov8n.pt` runs at `imgsz=640` (`25–42 ms`) on compact plate-only inputs where COCO detects 0 vehicles; (4) `Ultralytics` resets `torch.set_num_threads(8)` while default `16` threads cause heavy CPU synchronization overhead vs `4` threads (`79 ms` vs `17–19 ms` CRNN). |
| **AI inference minimum** | `14.19 ms` | `443.78 ms` | CRAFT floor latency + DataLoader allocation prevents fast-path execution under `400 ms`. |
| **AI inference maximum** | `62.11 ms` | `514.41 ms` | Duplicate OpenCV contours + multi-thread contention + CRAFT scaling jitter. |
| **Parking inventory P95** | `17.53 ms` | `24.06 ms` client (`8.62 ms` srv) | `ParkingService.get_stats()` materializes ALL `ParkingSlot` ORM objects (`db.query(ParkingSlot).filter(...).all()`) and runs 35 Python comprehensions; missing `(organization_id, slot_type, status)` composite index; per-request `pool_pre_ping` / synchronous HTTP console logging adds client ASGI variance. |
| **Camera telemetry P95** | `14.52 ms` | `16.74 ms` client (`9.80 ms` srv) | ORM query compilation + full `User` ORM lookup per request + synchronous middleware logging spikes push client P95 `2.22 ms` above target despite `9.80 ms` server P95. |
| **Operational telemetry P95** | `31.72 ms` | `44.02 ms` client (`32.65 ms` srv) | `get_operational_snapshot()` executes **8 sequential PostgreSQL queries** (total `~35–58 ms` uncached SQLAlchemy round-trips + `.count()` subqueries on full tables + calling unaggregated `ParkingService.get_stats`). |

---

## 2. Architecture Rebuild Strategy (Preserving 100% Functionality)

1. **AI Inference Pipeline (`server/services/detector.py`, `ocr_engine.py`, `routes/anpr.py`):**
   - **Pre-cached CLAHE & morphological kernels** + `bilateralFilter(d=5, 50, 50)` (`~0.9 ms` preprocessing).
   - **Scene vs. Plate-ROI Smart Dispatch:** Execute YOLOv8 (`imgsz=320`) for full scene/camera images (`h > 240` or `w > 640` or non-plate aspect) while restoring `torch.set_num_threads(4)` immediately after YOLO; use fast OpenCV Sobel/morphology/contour validation directly on compact plate crops where COCO vehicle detection cannot trigger.
   - **IoU Contour Deduplication:** Merge overlapping contours (`IoU >= 0.45`) while preserving distinct multi-plate detections.
   - **OpenCV Stroke Text-Line Localization + Direct PyTorch EasyOCR CRNN (`reader.recognizer`):** Replace heavy neural CRAFT text detection on cropped plates with OpenCV morphological Blackhat/Tophat + Connected-Component character alignment (`~1.2 ms`), convert ROI directly with OpenCV/NumPy -> `torch.Tensor` (eliminating PIL + `DataLoader` + double-pass overhead), pre-compute allowlist ignore mask once at load time, cap recognition tensor width (`max_w=264`, height `64`), run inside `torch.inference_mode()` on tuned CPU threads (`4`), and retain negative blank/blur rejection with zero fabricated plates.
2. **Parking Inventory Rebuild (`server/services/parking_service.py`, `server/models.py`):**
   - Replace ORM `.all()` row hydration in `ParkingService.get_stats` with a single Core PostgreSQL `GROUP BY slot_type, status` aggregate query (`db.execute(text(...))` / portable SQLAlchemy Core) returning exact totals and 6-tier breakdown.
   - Preserve 6-tier priority (`EMERGENCY > ACCESSIBLE > EV > VIP > STAFF > STANDARD`), `RESERVED` / `OUT_OF_SERVICE` skipping, and `with_for_update(skip_locked=True)` concurrency locking.
3. **Camera Fleet Telemetry Rebuild (`server/routes/cameras.py`):**
   - Replace ORM `db.query(...)` statement compilation overhead in `get_camera_telemetry` with precompiled SQLAlchemy Core SQL aggregation, preserving exact JSON schema and bounded queue telemetry.
4. **Operational Telemetry Snapshot Rebuild (`server/routes/telemetry.py`):**
   - Consolidate the **8 sequential database queries** in `get_operational_snapshot` into **1 single PostgreSQL multi-scalar/CTE Core SQL query** (plus portable SQLAlchemy fallback for SQLite unit tests) returning vehicle counts, presence, movements, access events, recognition stats, camera fleet metrics, active/critical alerts, and parking occupancy by class in minimal DB round-trips.
5. **Composite Indexes & Lightweight Session Handling (`server/models.py`, `server/database.py`):**
   - Add composite indexes (`idx_parking_slots_org_type_status`, `idx_entry_exit_org_type_time`, `idx_access_org_dec_time`, `idx_rec_org_nop_time`) idempotently via `init_db()` / `_ensure_additive_columns()`.
