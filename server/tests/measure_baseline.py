"""
PlateGuard AI — Baseline Performance Measurement Script
Measures actual latency for ANPR inference, database queries, authentication,
and FastAPI endpoint responses.
"""

import time
import sys
import os
import cv2
import numpy as np
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from database import Base, engine, SessionLocal
from seed import seed_database
from services.detector import PlateDetector
from services.ocr_engine import OCREngine
from utils.auth import hash_password, verify_password, create_access_token

client = TestClient(app)

def run_benchmarks():
    print("=======================================================")
    print("PLATEGUARD AI — PHASE 12 PERFORMANCE BASELINE AUDIT")
    print("=======================================================")
    
    # 1. Measure Auth Cryptography
    t0 = time.perf_counter()
    hashed = hash_password("benchmark_test_password_123")
    t_hash_ms = (time.perf_counter() - t0) * 1000
    
    t0 = time.perf_counter()
    verified = verify_password("benchmark_test_password_123", hashed)
    t_verify_ms = (time.perf_counter() - t0) * 1000
    
    t0 = time.perf_counter()
    token = create_access_token({"sub": "usr_test", "role": "admin", "org_id": "org_nexus_01"})
    t_token_ms = (time.perf_counter() - t0) * 1000
    
    print(f"[AUTH CRYPTO] Bcrypt Hash: {t_hash_ms:.2f}ms | Bcrypt Verify: {t_verify_ms:.2f}ms | JWT Encode: {t_token_ms:.2f}ms")
    
    # 2. Measure Database Queries
    headers = {"Authorization": f"Bearer {token}", "X-Organization-ID": "org_nexus_01"}
    
    latencies = {}
    for ep, name in [
        ("/health", "Health Check"),
        ("/api/v1/vehicles", "List Vehicles"),
        ("/api/v1/vehicles/lookup/TS09AB4821", "Plate Lookup"),
        ("/api/v1/parking/stats", "Parking Stats"),
        ("/api/v1/entry-exit/active", "Active Inside Roster"),
        ("/api/v1/cameras/telemetry/summary", "Camera Telemetry"),
        ("/api/v1/alerts/metrics/summary", "Alerts Metrics"),
        ("/api/v1/telemetry/snapshot", "Operational Telemetry"),
    ]:
        times = []
        for _ in range(5):
            t0 = time.perf_counter()
            res = client.get(ep, headers=headers)
            assert res.status_code == 200
            times.append((time.perf_counter() - t0) * 1000)
        avg_ms = sum(times) / len(times)
        min_ms = min(times)
        max_ms = max(times)
        latencies[name] = {"avg_ms": avg_ms, "min_ms": min_ms, "max_ms": max_ms}
        print(f"[API LATENCY] {name:<22}: Avg {avg_ms:.2f}ms (Min {min_ms:.2f}ms, Max {max_ms:.2f}ms)")
        
    # 3. Measure Real AI ANPR Inference
    dummy_img = np.zeros((480, 640, 3), dtype=np.uint8)
    cv2.putText(dummy_img, "TS 09 AB 4821", (80, 240), cv2.FONT_HERSHEY_SIMPLEX, 1.8, (255, 255, 255), 4)
    _, encoded = cv2.imencode(".jpg", dummy_img)
    
    anpr_times = []
    for _ in range(3):
        t0 = time.perf_counter()
        res = client.post(
            "/api/v1/anpr/scan-image",
            files={"file": ("test_plate.jpg", encoded.tobytes(), "image/jpeg")},
        )
        assert res.status_code == 200
        anpr_times.append((time.perf_counter() - t0) * 1000)
    
    avg_anpr_ms = sum(anpr_times) / len(anpr_times)
    print(f"[AI ANPR LATENCY] Total Scan Request: Avg {avg_anpr_ms:.2f}ms (Min {min(anpr_times):.2f}ms, Max {max(anpr_times):.2f}ms)")
    print("=======================================================\n")

if __name__ == "__main__":
    run_benchmarks()
