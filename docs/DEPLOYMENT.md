# PlateGuard AI — Production Deployment & Operations Guide

## 1. System Requirements & Prerequisites

### Minimum Hardware
- **CPU**: 4 Cores (x86_64 or ARM64)
- **RAM**: 8 GB minimum (16 GB recommended for concurrent neural inference)
- **Storage**: 10 GB available SSD space (for PyTorch, YOLO weights, EasyOCR models, and OS dependencies)
- **GPU (Optional)**: NVIDIA GPU with CUDA 11.8+ for accelerated batch optical inference

### Software Prerequisites
- **Python**: 3.11.x
- **Node.js**: 18.x or 20.x (with npm)
- **PostgreSQL**: 16.x (or built-in SQLite engine for development fallback)

---

## 2. Environment Configuration

### Backend Environment (`.env` or `server/.env`)
Create `.env` in the root or `server/` directory:

```ini
# Server & Network Configuration
SERVER_HOST=0.0.0.0
SERVER_PORT=8000
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

# Database Connection (PostgreSQL 16+)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/plateguard_db

# Security & Authentication (Generate secure 256-bit random keys in production)
JWT_SECRET_KEY=change_this_to_a_cryptographically_secure_random_secret_in_production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# AI ANPR Inference Configuration
YOLO_MODEL_PATH=yolov8n.pt
ANPR_CONFIDENCE_THRESHOLD=80.0
ANPR_DEVICE=auto
```

### Frontend Environment (`client/.env`)
Create `.env` in the `client/` directory:

```ini
VITE_API_URL=http://localhost:8000/api/v1
```

---

## 3. Database Initialization & Seeding

### 1. Create PostgreSQL Database
```sql
CREATE DATABASE plateguard_db;
```

### 2. Initialize Schema & Seed Data
Execute the seed script to create all relational tables, 17 composite indexes, and demo tenant organizations:
```bash
python -m server.seed
```
*Note: If PostgreSQL is unreachable, PlateGuard AI automatically falls back to a local SQLite database (`plateguard_dev.db`) with sub-2s socket timeout.*

---

## 4. Local Development Execution

### Running the Backend Service
```bash
# Install dependencies
pip install -r requirements.txt

# Start FastAPI development server
python -m uvicorn server.main:app --reload --host 0.0.0.0 --port 8000
```
API Documentation will be accessible at: `http://localhost:8000/docs`

### Running the Frontend Client
```bash
cd client

# Install frontend dependencies
npm install

# Start Vite development server
npm run dev
```
Client UI will be accessible at: `http://localhost:5173`

---

## 5. Production Deployment Configuration

### 1. Production Backend Startup (Without Reload)
In production, start the FastAPI application using production Uvicorn workers:

```bash
uvicorn server.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### 2. Frontend Production Build
Compile optimized static assets:
```bash
cd client
npm run build
```
The resulting production bundle is generated in `client/dist/` and can be served via Nginx, Caddy, or an S3/CloudFront bucket.

### 3. Production Architecture Reference
```
[ Browser / Mobile Client ]
           | (HTTPS:443)
           v
[ Nginx / Reverse Proxy / TLS Termination ]
     |                                 |
     | /                               | /api/v1
     v                                 v
[ Static Frontend (client/dist) ]    [ FastAPI Uvicorn Cluster (:8000) ]
                                                |
                                                v
                                     [ PostgreSQL 16+ Database ]
```

---

## 6. Health & Diagnostic Probing

PlateGuard AI provides a production multi-component diagnostic endpoint:

```bash
curl -X GET http://localhost:8000/health
```

Example JSON Response:
```json
{
  "status": "HEALTHY",
  "service": "plateguard-ai-backend",
  "version": "1.0.0",
  "components": {
    "database": {
      "connected": true,
      "engine": "PostgreSQL",
      "latency_ms": 1.27
    },
    "anpr_detector": {
      "ready": true,
      "yolo_ready": true,
      "opencv_ready": true,
      "device": "CPU"
    },
    "ocr_engine": {
      "ready": true,
      "easyocr_ready": true,
      "device": "CPU"
    },
    "security": {
      "rate_limiter": "ACTIVE",
      "magic_byte_validation": "ACTIVE",
      "correlation_id": "ACTIVE",
      "tenant_isolation": "STRICT"
    }
  }
}
```
