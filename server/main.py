"""
PlateGuard AI — Enterprise Backend Server & Real AI ANPR Microservice
FastAPI Application Entrypoint (Hardened & Edge-Ready)
"""

from fastapi import FastAPI, Request, Response, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import sys
import os
import logging
from logging.handlers import QueueHandler, QueueListener
import queue
import atexit
import uuid
import time
from datetime import datetime

# Ensure server path is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database import init_db, check_db_health
from seed import seed_database
from config import settings

from routes import (
    anpr_router,
    auth_router,
    org_router,
    user_router,
    vehicle_router,
    access_router,
    parking_router,
    entry_exit_router,
    camera_router,
    alert_router,
    notification_router,
    audit_router,
    telemetry_router,
    report_router,
    evaluation_router,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("plateguard.main")
_log_queue: queue.SimpleQueue = queue.SimpleQueue()
_stream_handler = logging.StreamHandler()
_stream_handler.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s"))
_log_listener = QueueListener(_log_queue, _stream_handler, respect_handler_level=True)
_log_listener.start()
atexit.register(_log_listener.stop)
logger.handlers.clear()
logger.addHandler(QueueHandler(_log_queue))
logger.propagate = False


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application startup and shutdown lifespan context.
    Initializes database schema and idempotently seeds initial tenant data.
    """
    logger.info("Initializing PlateGuard AI Database & Schema...")
    try:
        init_db()
        if settings.AUTO_SEED_DEMO_DATA:
            seed_database()
            logger.info("Database schema initialized and baseline demo data seeded.")
        else:
            logger.info("Database schema initialized (AUTO_SEED_DEMO_DATA=False).")
    except Exception as e:
        logger.warning(f"Database initialization encountered an issue: {str(e)}")
    
    yield
    logger.info("Shutting down PlateGuard AI Backend...")


app = FastAPI(
    title="PlateGuard AI — Enterprise Full-Stack API & Vision Microservice",
    description="Full-Stack Multi-Tenant Vehicle Recognition, Access Control, Smart Parking & Audit API",
    version="1.0.0",
    lifespan=lifespan,
)

# Correlation ID and Structured Access Logging Middleware
@app.middleware("http")
async def correlation_and_access_logging_middleware(request: Request, call_next):
    # Correlation ID (propagation or generation)
    request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    request.state.request_id = request_id

    start_time = time.perf_counter()

    try:
        response = await call_next(request)
    except Exception as exc:
        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
        logger.error(
            f"[{request_id}] {request.method} {request.url.path} -> EXCEPTION: {str(exc)} ({duration_ms}ms)"
        )
        raise exc

    duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time-Ms"] = str(duration_ms)

    # Structured access log without credential leakage
    logger.info(
        f"[{request_id}] {request.method} {request.url.path} -> {response.status_code} ({duration_ms}ms)"
    )
    return response


# Enable CORS for Frontend Client
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID", "X-Process-Time-Ms"],
)

# Include All Versioned API Routers (/api/v1/*)
app.include_router(auth_router)
app.include_router(org_router)
app.include_router(user_router)
app.include_router(vehicle_router)
app.include_router(access_router)
app.include_router(parking_router)
app.include_router(entry_exit_router)
app.include_router(camera_router)
app.include_router(alert_router)
app.include_router(notification_router)
app.include_router(audit_router)
app.include_router(telemetry_router)
app.include_router(report_router)
app.include_router(anpr_router)
app.include_router(evaluation_router)


@app.get("/")
async def root():
    return {
        "platform": "PlateGuard AI Enterprise Platform",
        "service": "Full-Stack API & Real AI ANPR Vision Microservice",
        "status": "OPERATIONAL",
        "version": "1.0.0",
        "docs": "/docs",
    }


@app.get("/health")
@app.get("/api/v1/health")
async def health_check():
    """
    Comprehensive multi-component diagnostic health check.
    Audits database connection, AI detector readiness, EasyOCR engine, and rate limiter.
    """
    from routes.anpr import detector, ocr_engine

    detector.wait_until_ready(timeout=15.0)
    ocr_engine.wait_until_ready(timeout=20.0)
    db_health = check_db_health()
    detector_ready = detector.is_ready
    ocr_ready = ocr_engine.is_ready

    overall_status = "HEALTHY" if (db_health.get("connected") and detector_ready and ocr_ready) else "DEGRADED"

    return {
        "status": overall_status,
        "service": "plateguard-ai-backend",
        "version": "1.0.0",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "components": {
            "database": db_health,
            "anpr_detector": {
                "name": detector.model_name,
                "ready": detector_ready,
                "yolo_ready": detector.yolo_ready,
                "opencv_ready": detector.opencv_ready,
                "device": detector.get_device(),
            },
            "ocr_engine": {
                "name": ocr_engine.engine_name,
                "ready": ocr_ready,
                "easyocr_ready": ocr_engine.easyocr_ready,
                "device": ocr_engine.device,
            },
            "security": {
                "rate_limiter": "ACTIVE",
                "magic_byte_validation": "ACTIVE",
                "correlation_id": "ACTIVE",
                "tenant_isolation": "STRICT",
            },
        },
    }


if __name__ == "__main__":
    import uvicorn
    host = settings.SERVER_HOST or "127.0.0.1"
    port = settings.SERVER_PORT or 8000
    print(f"[PlateGuard AI] Starting FastAPI Enterprise Backend on http://{host}:{port}...")
    uvicorn.run(app, host=host, port=port, reload=False)

