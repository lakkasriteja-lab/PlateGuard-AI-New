# PlateGuard AI — System Architecture & Technical Design

## 1. Executive Architectural Overview

**PlateGuard AI** (*Vehicle-Centric Intelligent Access and Parking Management Using AI-Based ANPR*) is an enterprise-grade access control, optical perception, and vehicle lifecycle management platform.

Unlike legacy parking systems where license plate recognition is treated as an isolated barrier trigger, PlateGuard AI establishes a **vehicle-centric operational workflow**. Each detected vehicle is resolved into a persistent organizational entity whose physical presence, security clearances, parking bay allocations, movement timelines, and telemetry are synchronized in real time.

```
+---------------------------------------------------------------------------------------+
|                                    PHYSICAL ENTRANCE                                  |
|                                                                                       |
|   Vehicle Inbound  --->  ANPR Camera Stream / Snapshot  --->  Bounding Detection      |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                                REAL AI PERCEPTION PIPELINE                            |
|                                                                                       |
|   1. YOLOv8 Nano         2. OpenCV Preprocessing          3. EasyOCR Neural Engine    |
|   (Plate Localization)   (CLAHE, Denoise, Morph)          (Character Recognition)     |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                               VEHICLE IDENTITY & GOVERNANCE                           |
|                                                                                       |
|   Normalized Plate String Lookup  <--->  Tenant-Isolated Organization Registry        |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                                 DECISION & WORKFLOW ENGINE                            |
|                                                                                       |
|                 +-----------------------+-----------------------+                     |
|                 |                                               |                     |
|                 v                                               v                     |
|           [ ALLOW PASS ]                                  [ DENY PASS ]               |
|                 |                                               |                     |
|                 +---> Entry Movement Recorded                   +---> Security Alert  |
|                 +---> Presence Marked "INSIDE"                  +---> Event Logged    |
|                 +---> Smart Parking Allocated                   +---> Notification    |
|                 +---> Timeline Appended                         +---> Barrier Locked  |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                           OBSERVABILITY & PERSISTENCE LAYER                           |
|                                                                                       |
|   PostgreSQL 16+ Database  |  Operational Telemetry Engine  |  Operator Dashboard UI  |
+---------------------------------------------------------------------------------------+
```

---

## 2. Multi-Tier Layered Architecture

The platform is structured into five distinct, decoupled operational tiers:

```mermaid
graph TD
    subgraph ClientTier ["1. Frontend Client Tier (React 19 + Vite)"]
        UI_Dash["Executive Dashboard"]
        UI_Veh["Vehicle Intelligence"]
        UI_Acc["Access Terminal"]
        UI_Prk["Smart Parking Visualizer"]
        UI_Cam["Camera Fleet Monitor"]
        UI_Sec["Security & Audit Station"]
        AxiosClient["Axios API Client (Tenant & Auth Interceptors)"]
    end

    subgraph APITier ["2. REST API & Gateway Tier (FastAPI)"]
        CorrMW["Correlation ID Middleware (X-Request-ID)"]
        RateLimiter["Sliding-Window In-Memory Rate Limiter"]
        MagicValidator["Binary Magic Byte & Size Validator"]
        AuthRouter["/api/v1/auth (JWT & Bcrypt)"]
        DomainRouters["/api/v1 (Vehicles, Access, Parking, Cameras, Alerts)"]
    end

    subgraph AITier ["3. Real AI Perception Tier"]
        YOLO["YOLOv8n Neural Vehicle & Plate Detector"]
        OpenCVPre["OpenCV CLAHE, Bilateral Denoising & Morphology"]
        EasyOCR["EasyOCR Deep Sequence Text Recognition Engine"]
        PostProc["Indian Standard Plate Syntax Normalizer"]
    end

    subgraph ServiceTier ["4. Domain Intelligence Tier"]
        VehService["Vehicle Identity & Plate Normalization (plate_utils.py)"]
        AccessEngine["12-Step Access Decision Engine (access_engine.py)"]
        MovementTracker["Transactional Entry/Exit & Timeline (entry_exit_service.py)"]
        ParkingEngine["Priority Parking Allocator (parking_service.py)"]
        CameraMgr["Multi-Camera Bounded Ingestion Manager (camera_ingestion.py)"]
        SecurityEngine["Alert Rule & Merge Engine (security_service.py)"]
        NotifEngine["Multi-Channel Notifier (notification_service.py)"]
    end

    subgraph DataTier ["5. Persistence Tier (PostgreSQL 16+ via psycopg2)"]
        PG[(PostgreSQL Database: plateguard_db)]
        Indexes["Composite B-Tree Indexes (16 Tables)"]
        DevFallback[(SQLite Fallback: Dev/Test Only)]
    end

    ClientTier -->|HTTPS / JSON / Multipart| APITier
    APITier --> ServiceTier
    APITier --> AITier
    ServiceTier --> DataTier
```

---

## 3. Real AI ANPR Perception Pipeline Mechanics

The optical pipeline avoids mock or deterministic heuristics. It executes real deep learning models optimized for sub-50ms latency:

```mermaid
sequenceDiagram
    participant Cam as Camera / Upload
    participant Val as Input Hardening
    participant YOLO as YOLOv8 Detector
    participant CV as OpenCV CLAHE/Morph
    participant OCR as EasyOCR Engine
    participant Post as Normalizer

    Cam->>Val: Submit Raw Image Buffer
    Val->>Val: Verify Magic Bytes (JPEG/PNG/WEBP/BMP) & Max 10MB
    Val->>Val: Downscale if Width/Height > 1920px
    Val->>YOLO: Pass Normalized Image Array
    YOLO->>YOLO: Infer Bounding BBoxes (Plate/Vehicle)
    YOLO->>CV: Extract High-Confidence Region of Interest (ROI)
    CV->>CV: Grayscale -> Bilateral Filter -> CLAHE -> Sobel Threshold
    CV->>OCR: Pass Preprocessed ROI
    OCR->>OCR: Deep CRAFT Text Detection + CRNN Recognition
    OCR->>Post: Raw Character Sequence
    Post->>Post: Regex Pattern Matching & Whitespace Normalization
    Post-->>Cam: Formatted Plate Result + Confidence Score + Latency Metrics
```

### Perception Pipeline Stages:
1. **Binary Magic Byte Inspection**: Enforces strict file validation (JPEG: `FF D8 FF`, PNG: `89 50 4E 47`, WEBP: `52 49 46 46`, BMP: `42 4D`).
2. **Dimension Guard & Proportional Downscaling**: High-resolution frames (>1920px) are downscaled proportionally to balance detection speed and feature fidelity.
3. **YOLOv8 Localization**: `yolov8n.pt` localizes the vehicle bounding box and extracts the precise license plate region of interest.
4. **Contrast-Limited Adaptive Histogram Equalization (CLAHE)**: Amplifies localized edge contrast without amplifying noise in unevenly lit environments.
5. **EasyOCR Character Extraction**: Deep sequence recognition converts character pixels to text candidates with individual character confidence values.
6. **Regex Pattern Normalization**: Transforms extracted characters into compliant standard plate formats (e.g., `TS 09 AB 4821`), discarding spurious optical noise.

---

## 4. End-to-End Operational Lifecycle Workflow

```mermaid
stateDiagram-v2
    [*] --> OpticalIngestion: Vehicle Enters Camera Field
    OpticalIngestion --> AIRecognition: YOLOv8 + OpenCV + EasyOCR
    AIRecognition --> VehicleLookup: Plate Normalized
    
    state VehicleLookup {
        [*] --> CheckOrganizationRegistry
        CheckOrganizationRegistry --> RegisteredFound: Known Vehicle
        CheckOrganizationRegistry --> UnregisteredCreated: Visitor / Unknown
    }

    VehicleLookup --> AccessDecision: Evaluate Policy & Status

    state AccessDecision {
        [*] --> CheckBlacklistWatchlist
        CheckBlacklistWatchlist --> DenyAccess: Suspended / Watchlist / Expired
        CheckBlacklistWatchlist --> AllowAccess: Active Clearance / Emergency
    }

    DenyAccess --> SecurityAlert: Trigger Rule Engine
    SecurityAlert --> OperatorNotification: Dispatch In-App & Audit Trail
    OperatorNotification --> [*]: Barrier Locked

    AllowAccess --> EntryExitRecording: Record Inbound Movement
    EntryExitRecording --> PresenceUpdate: Mark State = INSIDE
    PresenceUpdate --> ParkingAllocation: Auto-Assign Nearest Available Bay
    ParkingAllocation --> TimelineUpdate: Append Unified Activity Record
    TimelineUpdate --> TelemetryRefresh: Update Vehicles Inside & Metrics
    TelemetryRefresh --> [*]: Barrier Opened
```

---

## 5. Persistence Architecture & Indexing Topology

The persistence model is implemented using SQLAlchemy ORM backing PostgreSQL 16+. To sustain high-frequency queries during concurrent gate scans, 17 composite indexes are enforced:

| Model / Table | Composite Index Name | Indexed Columns | Operational Purpose |
| :--- | :--- | :--- | :--- |
| `vehicles` | `ix_vehicles_org_plate` | `(organization_id, normalized_plate)` | Sub-20ms plate lookup during gate scans |
| `access_events` | `ix_access_events_org_time` | `(organization_id, timestamp)` | Access history pagination & audit scoping |
| `parking_slots` | `ix_parking_slots_org_zone` | `(organization_id, zone, floor)` | Real-time zone inventory and bay allocation |
| `parking_slots` | `ix_parking_slots_org_status` | `(organization_id, status)` | Instant calculation of vacant vs occupied slots |
| `parking_events` | `ix_parking_events_org_time` | `(organization_id, timestamp)` | Parking turnover and billing reconciliation |
| `entry_exit_events` | `ix_entry_exit_org_time` | `(organization_id, timestamp)` | Daily entry/exit throughput & gate audits |
| `vehicle_presence` | `ix_vehicle_presence_org_inside` | `(organization_id, is_inside)` | Real-time roster of vehicles inside facility |
| `cameras` | `ix_cameras_org_status` | `(organization_id, status)` | Fleet health aggregation and camera monitoring |
| `alerts` | `ix_alerts_org_status_sev` | `(organization_id, status, severity)` | Security dashboard real-time alert triage |
| `audit_events` | `ix_audit_org_time` | `(organization_id, timestamp)` | Compliance auditing and action log review |

---

## 6. Multi-Tenant Isolation & Security Boundary Design

Every database query and mutation is scoped to an `organization_id`:

```
                    +--------------------------------+
                    | Inbound Request from User / UI |
                    +--------------------------------+
                                   |
                                   v
             +----------------------------------------------+
             | JWT Bearer Token / X-Organization-ID Header  |
             +----------------------------------------------+
                                   |
                                   v
             +----------------------------------------------+
             | FastAPI Security Dependency                  |
             | Verifies Token Signature & Resolves Tenant   |
             +----------------------------------------------+
                                   |
                                   v
             +----------------------------------------------+
             | Database ORM Query Filter                    |
             | SELECT * FROM table                          |
             | WHERE organization_id = :active_org_id       |
             +----------------------------------------------+
```

No vehicle, security incident, camera stream, or parking slot can be read or modified by a user lacking cryptographic authentication for that specific tenant organization.

---

## 7. Edge-Readiness & Fault Isolation

PlateGuard AI incorporates edge-ready architectural patterns:
- **Bounded Frame Queues**: Ingestion pipelines drop stale frames during peak loads to maintain zero frame accumulation.
- **Camera Fault Isolation**: The failure or disconnection of one camera does not block or degrade peer camera streams.
- **Thread-Safe Singletons**: Heavy neural models (YOLO and EasyOCR) are initialized once as thread-safe singletons to prevent memory leaks and thread contention.
- **Sub-2s Database Socket Timeout**: Ensures that network connectivity disruptions immediately surface diagnostic alerts rather than locking request workers.
