"""
PlateGuard AI — Reproducible Performance & Latency Benchmark Script
Measures real ANPR inference latency (mean, min, max) and P95 backend API
latencies against the active PostgreSQL database using a temporary isolated
benchmark organization (cleaned up automatically on completion).
"""

import json
import math
import platform
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parents[2]
SERVER_DIR = REPO_ROOT / "server"
sys.path.insert(0, str(SERVER_DIR))

from database import SessionLocal, check_db_health, init_db  # noqa: E402
from main import app  # noqa: E402
from models import Organization, User  # noqa: E402
from routes.anpr import detector, ocr_engine  # noqa: E402
from sqlalchemy import text  # noqa: E402


def percentile_95(samples: list[float]) -> float:
    if not samples:
        return 0.0
    ordered = sorted(samples)
    idx = min(len(ordered) - 1, math.ceil(0.95 * len(ordered)) - 1)
    return round(ordered[idx], 2)


def make_synthetic_plate(text_str: str = "TS09AB4821") -> bytes:
    img = np.ones((120, 420, 3), dtype=np.uint8) * 255
    cv2.rectangle(img, (4, 4), (416, 116), (0, 0, 0), 3)
    cv2.putText(img, text_str, (30, 82), cv2.FONT_HERSHEY_SIMPLEX, 1.5, (0, 0, 0), 4)
    _, encoded = cv2.imencode(".jpg", img)
    return encoded.tobytes()


def run_benchmarks(anpr_samples: int = 20, api_samples: int = 30) -> dict:
    init_db()
    detector.wait_until_ready(timeout=10.0)
    ocr_engine.wait_until_ready(timeout=15.0)
    db_info = check_db_health()

    client = TestClient(app)
    bench_email = f"bench_{uuid.uuid4().hex[:8]}@benchmark.local"
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Benchmark Runner",
            "email": bench_email,
            "password": "bench_password_123",
            "organization_name": f"Benchmark Org {uuid.uuid4().hex[:6]}",
        },
    )
    assert reg.status_code == 200, f"Benchmark org setup failed: {reg.text}"
    token = reg.json()["token"]
    org_id = reg.json()["organization"]["id"]
    headers = {"Authorization": f"Bearer {token}", "X-Organization-ID": org_id}

    try:
        # Seed minimal realistic entities for the benchmark org
        client.post(
            "/api/v1/vehicles",
            json={
                "plate_number": "TS 09 AB 4821",
                "vehicle_type": "CAR",
                "category": "EMPLOYEE",
                "classification": "WHITELIST",
                "owner_name": "Benchmark Vehicle",
            },
            headers=headers,
        )
        area = client.post(
            "/api/v1/parking/areas",
            json={"name": "Bench Lot", "location": "Gate A", "total_slots": 4},
            headers=headers,
        ).json()
        client.post(
            "/api/v1/parking/slots",
            json={"parking_area_id": area["id"], "slot_number": "A-01", "slot_type": "STAFF"},
            headers=headers,
        )
        client.post(
            "/api/v1/cameras",
            json={"name": "Bench Cam", "gate_id": "MAIN_GATE"},
            headers=headers,
        )
        client.post(
            "/api/v1/entry-exit/entry",
            json={"plate_number": "TS 09 AB 4821"},
            headers=headers,
        )

        # Warmup ANPR
        plate_bytes = make_synthetic_plate("TS09AB4821")
        client.post(
            "/api/v1/anpr/scan-image",
            files={"file": ("warmup.jpg", plate_bytes, "image/jpeg")},
        )

        anpr_latencies: list[float] = []
        for _ in range(anpr_samples):
            t0 = time.perf_counter()
            r = client.post(
                "/api/v1/anpr/scan-image",
                files={"file": ("plate.jpg", plate_bytes, "image/jpeg")},
            )
            assert r.status_code == 200
            anpr_latencies.append((time.perf_counter() - t0) * 1000.0)

        endpoints = [
            ("Plate lookup P95", "/api/v1/vehicles/lookup/TS09AB4821"),
            ("Parking inventory P95", "/api/v1/parking/stats"),
            ("Active vehicle roster P95", "/api/v1/entry-exit/active"),
            ("Camera fleet telemetry P95", "/api/v1/cameras/telemetry/summary"),
            ("Security alerts P95", "/api/v1/alerts/metrics/summary"),
            ("Operational telemetry snapshot P95", "/api/v1/telemetry/snapshot"),
        ]
        api_results = {}
        for label, ep in endpoints:
            samples = []
            # 1 warmup
            client.get(ep, headers=headers)
            for _ in range(api_samples):
                t0 = time.perf_counter()
                r = client.get(ep, headers=headers)
                assert r.status_code == 200
                samples.append((time.perf_counter() - t0) * 1000.0)
            api_results[label] = {
                "samples": api_samples,
                "p95_ms": percentile_95(samples),
                "mean_ms": round(sum(samples) / len(samples), 2),
                "min_ms": round(min(samples), 2),
                "max_ms": round(max(samples), 2),
            }

        report = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "environment": {
                "os": platform.platform(),
                "processor": platform.processor(),
                "python": platform.python_version(),
                "database": db_info.get("engine"),
                "device": detector.get_device(),
                "yolo_ready": detector.yolo_ready,
                "easyocr_ready": ocr_engine.is_ready,
            },
            "anpr_pipeline": {
                "samples": anpr_samples,
                "mean_ms": round(sum(anpr_latencies) / len(anpr_latencies), 2),
                "min_ms": round(min(anpr_latencies), 2),
                "max_ms": round(max(anpr_latencies), 2),
                "p95_ms": percentile_95(anpr_latencies),
            },
            "backend_endpoints": api_results,
        }
        return report
    finally:
        # Clean up temporary benchmark organization cleanly
        db = SessionLocal()
        try:
            for tbl in (
                "notifications",
                "audit_events",
                "alerts",
                "parking_events",
                "parking_slots",
                "parking_areas",
                "parking_tariffs",
                "entry_exit_events",
                "vehicle_presence",
                "access_events",
                "access_policies",
                "recognition_events",
                "cameras",
                "vehicles",
            ):
                db.execute(text(f'DELETE FROM "{tbl}" WHERE organization_id = :oid'), {"oid": org_id})
            db.execute(text("DELETE FROM users WHERE organization_id = :oid"), {"oid": org_id})
            db.execute(text("DELETE FROM organizations WHERE id = :oid"), {"oid": org_id})
            db.commit()
        finally:
            db.close()


if __name__ == "__main__":
    result = run_benchmarks()
    out_path = REPO_ROOT / "docs" / "benchmark_results.json"
    out_path.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=2))
