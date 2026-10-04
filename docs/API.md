# PlateGuard AI — REST API Reference Documentation

This document describes all production REST endpoints exposed by the PlateGuard AI FastAPI backend (`/api/v1`).

---

## 1. Authentication & Tenant Routing

All protected endpoints require a valid JWT Bearer Token in the `Authorization` header and scope queries to the tenant's `organization_id`.

```http
Authorization: Bearer <jwt_access_token>
X-Organization-ID: org_nexus_01
```

Standard Error Responses:
- `400 Bad Request`: Validation failure or malformed payload.
- `401 Unauthorized`: Missing, expired, or cryptographically invalid token.
- `403 Forbidden`: Insufficient role permissions or cross-tenant boundary access attempt.
- `404 Not Found`: Entity not found for specified organization.
- `413 Content Too Large`: Inbound file exceeds 10MB upload limit.
- `415 Unsupported Media Type`: Binary magic byte signature mismatch.
- `429 Too Many Requests`: Sliding-window rate limit exceeded.

---

## 2. API Endpoints Reference

### 2.1 Authentication (`/api/v1/auth`)

| Method | Path | Auth | Rate Limit | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Public | 20 req/min | Authenticate with email/password; returns JWT access token and user profile. |
| `POST` | `/api/v1/auth/demo-login` | Public | 20 req/min | Impersonate role (`admin`, `operator`, `security_officer`, `viewer`) for testing. |
| `POST` | `/api/v1/auth/register` | Public | 10 req/min | Register a new user and tenant organization profile. |
| `GET` | `/api/v1/auth/me` | Bearer | Standard | Retrieve current user profile, assigned roles, and organization tenancy. |

---

### 2.2 Organizations (`/api/v1/organizations`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/organizations` | Bearer | List registered organizations (admin-scoped). |
| `GET` | `/api/v1/organizations/{org_id}` | Bearer | Retrieve organization metadata, branding, and facility metrics. |

---

### 2.3 Vehicles & Registry (`/api/v1/vehicles`)

| Method | Path | Auth | Parameters | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/vehicles` | Bearer | `limit` (default: 50), `offset` (default: 0), `search`, `category`, `status` | Paginated list of registered vehicles. |
| `POST` | `/api/v1/vehicles` | Bearer | JSON Body (`plate_number`, `owner_name`, `category`, `access_status`) | Register a new vehicle to the organization. |
| `GET` | `/api/v1/vehicles/{vehicle_id}` | Bearer | Path: `vehicle_id` | Retrieve single vehicle dossier by unique ID. |
| `PUT` | `/api/v1/vehicles/{vehicle_id}` | Bearer | Path: `vehicle_id`, JSON Body | Update vehicle attributes, owner, or status. |
| `DELETE` | `/api/v1/vehicles/{vehicle_id}` | Bearer | Path: `vehicle_id` | Soft-delete or archive vehicle registry entry. |
| `GET` | `/api/v1/vehicles/lookup/{plate}` | Bearer | Path: `plate` | Fast normalized plate lookup (`ix_vehicles_org_plate`). |

---

### 2.4 Real AI ANPR Pipeline (`/api/v1/anpr`)

| Method | Path | Auth | Rate Limit | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/anpr/status` | Public | Standard | Reports neural pipeline status: YOLOv8 model loaded, EasyOCR engine ready, device (`cpu`/`cuda`). |
| `POST` | `/api/v1/anpr/scan-image` | Public/Bearer | 60 req/min | Ingests image multipart file; verifies magic bytes; executes YOLO localization + CLAHE + EasyOCR character extraction. Returns detected text, confidence score, bounding boxes, and execution latency. |

---

### 2.5 Access Control & Policy (`/api/v1/access`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/access/policies` | Bearer | List active access policies and security clearance levels. |
| `POST` | `/api/v1/access/evaluate` | Bearer | Evaluates access clearance for plate at specified gate; returns `ALLOW` or `DENY` decision with audit reason. |
| `GET` | `/api/v1/access/events` | Bearer | Paginated history of access barrier decisions. |

---

### 2.6 Smart Parking Management (`/api/v1/parking`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/parking/areas` | Bearer | List parking areas, zones, and building floor configurations. |
| `GET` | `/api/v1/parking/slots` | Bearer | Real-time bay occupancy status with zone and floor filters. |
| `POST` | `/api/v1/parking/allocate` | Bearer | Auto-allocates optimal available bay for vehicle upon verified entry. |
| `POST` | `/api/v1/parking/release` | Bearer | Releases occupied bay and calculates duration upon vehicle departure. |
| `GET` | `/api/v1/parking/stats` | Bearer | Summary metrics: total bays, occupied, available, occupancy percentage. |
| `GET` | `/api/v1/parking/events` | Bearer | Paginated ledger of parking allocation and release events. |

---

### 2.7 Entry / Exit & Vehicle Presence (`/api/v1/entry-exit`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/entry-exit/entry` | Bearer | Logs inbound movement and marks vehicle presence as `INSIDE`. |
| `POST` | `/api/v1/entry-exit/exit` | Bearer | Logs outbound movement and marks presence as `OUTSIDE`. |
| `GET` | `/api/v1/entry-exit/active` | Bearer | Paginated list of vehicles currently inside the premises. |
| `GET` | `/api/v1/entry-exit/events` | Bearer | Paginated history of gate movements. |
| `GET` | `/api/v1/entry-exit/timeline/{plate}` | Bearer | Unified chronological timeline across optical scans, access decisions, parking allocations, and security events. |

---

### 2.8 Camera Fleet Management (`/api/v1/cameras`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/cameras` | Bearer | List all registered ANPR and security cameras. |
| `POST` | `/api/v1/cameras` | Bearer | Register a new camera node with stream source URL and gate binding. |
| `GET` | `/api/v1/cameras/{camera_id}` | Bearer | Retrieve camera health, FPS, and dropped frame metrics. |
| `PUT` | `/api/v1/cameras/{camera_id}/status` | Bearer | Update camera state (`ONLINE`, `DEGRADED`, `STOPPED`). |
| `GET` | `/api/v1/cameras/telemetry/summary` | Bearer | Aggregated fleet status: total nodes, online count, average latency. |

---

### 2.9 Security Alerts (`/api/v1/alerts`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/alerts` | Bearer | List security incidents with severity, status, and gate filters. |
| `POST` | `/api/v1/alerts` | Bearer | Record security anomaly or manual incident report. |
| `GET` | `/api/v1/alerts/{alert_id}` | Bearer | Detailed security dossier with optical evidence and vehicle timeline. |
| `PUT` | `/api/v1/alerts/{alert_id}/status` | Bearer | Transition alert lifecycle (`OPEN` -> `ACKNOWLEDGED` -> `RESOLVED` / `DISMISSED`). |
| `GET` | `/api/v1/alerts/metrics/summary` | Bearer | Security metric rollups (open alerts, critical count, incidents today). |

---

### 2.10 Notifications (`/api/v1/notifications`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications` | Bearer | Retrieve in-app security and operational notifications. |
| `GET` | `/api/v1/notifications/unread-count` | Bearer | Real-time count of unacknowledged high-priority notifications. |
| `PUT` | `/api/v1/notifications/{notif_id}/read` | Bearer | Mark individual notification as read. |
| `PUT` | `/api/v1/notifications/read-all` | Bearer | Mark all notifications as read for current operator. |

---

### 2.11 Compliance Audit Trail (`/api/v1/audit`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/audit` | Bearer | Immutable compliance audit log of operator actions. |
| `GET` | `/api/v1/audit/summary` | Bearer | Aggregated action breakdown by user and event type. |

---

### 2.12 Operational Telemetry (`/api/v1/telemetry`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/telemetry/snapshot` | Bearer | Real-time facility snapshot (vehicles inside, parking occupancy %, active cameras, scan count). |
| `GET` | `/api/v1/telemetry/throughput` | Bearer | Hourly gate ingress and egress distribution. |

---

### 2.13 Reports & Export (`/api/v1/reports`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/reports/export-csv` | Bearer | RFC-4180 compliant CSV export of access, parking, or audit logs. |
| `GET` | `/api/v1/reports/telemetry-summary` | Bearer | Executive summary report across operational KPIs. |

---

### 2.14 Health & Diagnostics (`/health`, `/api/v1/health`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Multi-component health check: DB latency, YOLO status, EasyOCR readiness, security features. |
| `GET` | `/api/v1/health` | Public | Standard readiness and liveness diagnostic probe. |
