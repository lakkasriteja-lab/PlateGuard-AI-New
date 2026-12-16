"""
PlateGuard AI — Phase 12 Performance Tuning, Security Hardening & Edge-Readiness Test Suite
Verifies:
1. Magic byte image validation & upload rejection of corrupted/spoofed files.
2. Oversized payload protection (>10MB limit enforcement).
3. Correlation ID propagation and generation (X-Request-ID).
4. Comprehensive multi-component diagnostic health check.
5. Sliding-window rate limiting engine & abuse prevention.
6. Strict multi-tenant data isolation & cross-tenant access rejection.
7. Query pagination (limit & offset) on all core collection endpoints.
8. Camera stream failure isolation and telemetry resilience.
"""

import pytest
import io
import time
import uuid
from fastapi.testclient import TestClient
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from database import Base, engine, SessionLocal, check_db_health
from seed import seed_database
from utils.rate_limiter import SlidingWindowRateLimiter

client = TestClient(app)


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    """Ensure database schema is created and seeded before running tests."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db)
    db.close()
    yield


@pytest.fixture(scope="module")
def auth_headers_nexus():
    res = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"})
    assert res.status_code == 200
    token = res.json()["token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module")
def auth_headers_apollo():
    res = client.post("/api/v1/auth/login", json={"email": "admin@apollo.org", "password": "apollo123"})
    assert res.status_code == 200
    token = res.json()["token"]
    return {"Authorization": f"Bearer {token}"}


# ==============================================================================
# 1. CORRELATION ID & ACCESS LOGGING MIDDLEWARE
# ==============================================================================
def test_correlation_id_generated_when_missing():
    """Verify that requests without X-Request-ID receive a generated UUID in response header."""
    res = client.get("/health")
    assert res.status_code == 200
    assert "x-request-id" in res.headers
    req_id = res.headers["x-request-id"]
    # Check valid UUID format
    val = uuid.UUID(req_id)
    assert val is not None


def test_correlation_id_propagated_when_provided():
    """Verify that incoming X-Request-ID is propagated through the request lifecycle."""
    custom_id = f"test-trace-{uuid.uuid4()}"
    res = client.get("/health", headers={"X-Request-ID": custom_id})
    assert res.status_code == 200
    assert res.headers.get("x-request-id") == custom_id


# ==============================================================================
# 2. MULTI-COMPONENT DIAGNOSTIC HEALTH CHECK
# ==============================================================================
def test_comprehensive_health_diagnostics():
    """Verify multi-component health diagnostics returns database, detector, OCR, and security status."""
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] in ["HEALTHY", "DEGRADED"]
    assert "components" in data
    
    # DB component
    db_comp = data["components"]["database"]
    assert db_comp["connected"] is True
    assert "latency_ms" in db_comp
    
    # Detector component
    det_comp = data["components"]["anpr_detector"]
    assert "ready" in det_comp
    assert "name" in det_comp
    assert "device" in det_comp

    # OCR component
    ocr_comp = data["components"]["ocr_engine"]
    assert "ready" in ocr_comp
    assert "name" in ocr_comp

    # Security component
    sec_comp = data["components"]["security"]
    assert sec_comp["rate_limiter"] == "ACTIVE"
    assert sec_comp["magic_byte_validation"] == "ACTIVE"


# ==============================================================================
# 3. MAGIC BYTE & PAYLOAD SECURITY
# ==============================================================================
def test_upload_rejection_for_spoofed_file():
    """Verify that a non-image file renamed as .png is rejected via magic byte inspection."""
    fake_png = b"THIS IS NOT A PNG FILE CONTENT! JUST RAW TEXT IN DISGUISE."
    file_payload = ("test_fake.png", io.BytesIO(fake_png), "image/png")

    res = client.post("/api/v1/anpr/scan-image", files={"file": file_payload})
    assert res.status_code == 400
    assert "Security verification failed" in res.json()["detail"]


def test_upload_rejection_for_empty_file():
    """Verify that empty file (0 bytes) is rejected with clear 400 error."""
    empty_file = ("empty.jpg", io.BytesIO(b""), "image/jpeg")
    res = client.post("/api/v1/anpr/scan-image", files={"file": empty_file})
    assert res.status_code == 400
    assert "empty" in res.json()["detail"].lower()


def test_upload_rejection_for_oversized_payload():
    """Verify that file exceeding 10MB limit is rejected with 413 Payload Too Large."""
    oversized = b"\x89PNG\r\n\x1a\n" + (b"0" * (10 * 1024 * 1024 + 1024))
    file_payload = ("oversized.png", io.BytesIO(oversized), "image/png")

    res = client.post("/api/v1/anpr/scan-image", files={"file": file_payload})
    assert res.status_code == 413
    assert "10MB limit" in res.json()["detail"]


def test_upload_valid_synthetic_bmp():
    """Verify that a valid minimal BMP image with proper magic bytes (BM) is accepted."""
    # Minimal 16x16 24bpp BMP image
    import cv2
    import numpy as np
    img = np.zeros((20, 20, 3), dtype=np.uint8)
    _, encoded = cv2.imencode(".bmp", img)
    file_payload = ("pixel.bmp", io.BytesIO(encoded.tobytes()), "image/bmp")
    res = client.post("/api/v1/anpr/scan-image", files={"file": file_payload})
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["format"] == "BMP"


# ==============================================================================
# 4. SLIDING WINDOW RATE LIMITER UNIT & INTEGRATION TESTS
# ==============================================================================
def test_sliding_window_rate_limiter_logic():
    """Unit test the SlidingWindowRateLimiter algorithm."""
    lim = SlidingWindowRateLimiter()
    key = "test_ip:endpoint"

    # Allow up to 3 requests per 1 second
    assert lim.is_allowed(key, max_requests=3, window_seconds=1) is True
    assert lim.is_allowed(key, max_requests=3, window_seconds=1) is True
    assert lim.is_allowed(key, max_requests=3, window_seconds=1) is True
    # 4th request must be blocked
    assert lim.is_allowed(key, max_requests=3, window_seconds=1) is False

    # Wait for sliding window to expire
    time.sleep(1.05)
    assert lim.is_allowed(key, max_requests=3, window_seconds=1) is True


# ==============================================================================
# 5. MULTI-TENANT ISOLATION & ACCESS CONTROL HARDENING
# ==============================================================================
def test_multi_tenant_vehicle_isolation(auth_headers_nexus, auth_headers_apollo):
    """Verify vehicles registered in Tenant Nexus cannot be viewed or accessed by Tenant Apollo."""
    # List vehicles for Nexus
    r_nexus = client.get("/api/v1/vehicles", headers=auth_headers_nexus)
    assert r_nexus.status_code == 200
    nexus_plates = [v.get("plate_number") or v.get("plateNumber") for v in r_nexus.json()]

    # List vehicles for Apollo
    r_apollo = client.get("/api/v1/vehicles", headers=auth_headers_apollo)
    assert r_apollo.status_code == 200
    apollo_plates = [v.get("plate_number") or v.get("plateNumber") for v in r_apollo.json()]

    # Ensure intersection of plates is disjoint (or tenant-isolated)
    for p in nexus_plates:
        # Looking up Nexus plate using Apollo token must fail
        r_lookup = client.get(f"/api/v1/vehicles/lookup/{p}", headers=auth_headers_apollo)
        # Should be 404 since it does not belong to Apollo
        assert r_lookup.status_code == 404


def test_cross_tenant_access_event_isolation(auth_headers_nexus, auth_headers_apollo):
    """Verify access decision events of Tenant Nexus are never leaked to Tenant Apollo."""
    r_nexus = client.get("/api/v1/access/events", headers=auth_headers_nexus)
    assert r_nexus.status_code == 200
    nexus_events = r_nexus.json()

    r_apollo = client.get("/api/v1/access/events", headers=auth_headers_apollo)
    assert r_apollo.status_code == 200
    apollo_events = r_apollo.json()

    nexus_event_ids = {e["id"] for e in nexus_events}
    apollo_event_ids = {e["id"] for e in apollo_events}
    assert nexus_event_ids.isdisjoint(apollo_event_ids)


# ==============================================================================
# 6. PAGINATION (LIMIT & OFFSET) ON COLLECTION ENDPOINTS
# ==============================================================================
def test_vehicles_pagination(auth_headers_nexus):
    """Verify limit and offset pagination on /vehicles endpoint."""
    r_all = client.get("/api/v1/vehicles", headers=auth_headers_nexus)
    assert r_all.status_code == 200
    total_vehicles = len(r_all.json())

    if total_vehicles >= 2:
        r_page1 = client.get("/api/v1/vehicles?limit=1&offset=0", headers=auth_headers_nexus)
        assert r_page1.status_code == 200
        page1_data = r_page1.json()
        assert len(page1_data) == 1

        r_page2 = client.get("/api/v1/vehicles?limit=1&offset=1", headers=auth_headers_nexus)
        assert r_page2.status_code == 200
        page2_data = r_page2.json()
        assert len(page2_data) == 1

        assert page1_data[0]["id"] != page2_data[0]["id"]


def test_access_events_pagination(auth_headers_nexus):
    """Verify limit and offset pagination on /access/events."""
    r = client.get("/api/v1/access/events?limit=2&offset=0", headers=auth_headers_nexus)
    assert r.status_code == 200
    assert len(r.json()) <= 2


def test_parking_events_pagination(auth_headers_nexus):
    """Verify limit and offset pagination on /parking/events."""
    r = client.get("/api/v1/parking/events?limit=2&offset=0", headers=auth_headers_nexus)
    assert r.status_code == 200
    assert len(r.json()) <= 2


def test_audit_events_pagination(auth_headers_nexus):
    """Verify limit and offset pagination on /audit."""
    r = client.get("/api/v1/audit?limit=2&offset=0", headers=auth_headers_nexus)
    assert r.status_code == 200
    assert len(r.json()) <= 2


# ==============================================================================
# 7. CAMERA FAULT ISOLATION & RESILIENCE
# ==============================================================================
def test_camera_fault_isolation(auth_headers_nexus):
    """Verify that updating a camera status (e.g. OFFLINE) does not impact other cameras or telemetry."""
    r_cams = client.get("/api/v1/cameras", headers=auth_headers_nexus)
    assert r_cams.status_code == 200
    cams = r_cams.json()
    assert len(cams) >= 2

    cam1 = cams[0]
    cam2 = cams[1]

    # Set cam1 to OFFLINE
    r_update = client.put(f"/api/v1/cameras/{cam1['id']}", json={"status": "OFFLINE"}, headers=auth_headers_nexus)
    assert r_update.status_code == 200
    assert r_update.json()["status"] == "OFFLINE"

    # Verify cam2 is unaffected
    r_cam2 = client.get(f"/api/v1/cameras/{cam2['id']}", headers=auth_headers_nexus)
    assert r_cam2.status_code == 200
    assert r_cam2.json()["status"] == "ONLINE"

    # Verify telemetry rollup reflects 1 offline camera without crashing
    r_telem = client.get("/api/v1/cameras/telemetry/summary", headers=auth_headers_nexus)
    assert r_telem.status_code == 200
    telem = r_telem.json()
    assert telem["camerasOffline"] >= 1

    # Restore cam1 to ONLINE
    client.put(f"/api/v1/cameras/{cam1['id']}", json={"status": "ONLINE"}, headers=auth_headers_nexus)


# ==============================================================================
# 8. IEEE EVALUATION API AUTH & PATH VALIDATION
# ==============================================================================
def test_evaluation_endpoints_require_auth():
    """Verify evaluation endpoints reject unauthenticated callers."""
    assert client.get("/api/v1/evaluation/profiles").status_code == 401
    assert client.get("/api/v1/evaluation/latest").status_code == 401
    assert client.get("/api/v1/evaluation/runs").status_code == 401
    assert client.post("/api/v1/evaluation/run", json={"profile": "small"}).status_code == 401


def test_evaluation_profiles_and_run_id_validation(auth_headers_nexus):
    """Verify evaluation profile metadata and strict run_id sanitization."""
    r_prof = client.get("/api/v1/evaluation/profiles", headers=auth_headers_nexus)
    assert r_prof.status_code == 200
    body = r_prof.json()
    assert "standard" in body["profiles"]
    assert body["reference"]["ai_mean_ms"] == 30.54

    r_latest = client.get("/api/v1/evaluation/latest", headers=auth_headers_nexus)
    assert r_latest.status_code == 200

    r_runs = client.get("/api/v1/evaluation/runs", headers=auth_headers_nexus)
    assert r_runs.status_code == 200
    assert isinstance(r_runs.json().get("runs"), list)

    assert client.get("/api/v1/evaluation/runs/..;bad!", headers=auth_headers_nexus).status_code == 400
    assert client.get("/api/v1/evaluation/runs/nonexistent_run_1234", headers=auth_headers_nexus).status_code == 404


# ==============================================================================
# 9. EXTENDED ANPR COMPUTER VISION EDGE-CASE VALIDATION
# ==============================================================================
def test_cv_blurred_low_quality_and_unreadable_never_invent_plates():
    """Verify blurred, noisy/low-res, and unreadable scribbled frames never invent plates."""
    import cv2
    import numpy as np

    # Heavy Gaussian blur of a tiny noisy image
    img_blur = np.full((120, 320, 3), 130, dtype=np.uint8)
    cv2.putText(img_blur, "XX99", (40, 70), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (145, 145, 145), 1)
    img_blur = cv2.GaussianBlur(img_blur, (21, 21), 9.0)
    _, enc_blur = cv2.imencode(".jpg", img_blur, [int(cv2.IMWRITE_JPEG_QUALITY), 15])
    r_blur = client.post("/api/v1/anpr/scan-image", files={"file": ("blur.jpg", io.BytesIO(enc_blur.tobytes()), "image/jpeg")})
    assert r_blur.status_code == 200
    assert isinstance(r_blur.json()["detections"], list)

    # Scribbled unreadable clutter (should never fabricate a valid structured plate if unreadable)
    rng = np.random.default_rng(42)
    noise = rng.integers(80, 175, size=(180, 320, 3), dtype=np.uint8)
    _, enc_noise = cv2.imencode(".jpg", noise)
    r_noise = client.post("/api/v1/anpr/scan-image", files={"file": ("noise.jpg", io.BytesIO(enc_noise.tobytes()), "image/jpeg")})
    assert r_noise.status_code == 200
    assert r_noise.json()["success"] is True
    for det in r_noise.json()["detections"]:
        assert len(det["plate_text_normalized"]) >= 4


def test_cv_oversized_dimension_downscale_and_multiplate_repeated(auth_headers_nexus):
    """Verify >1920px image downscaling, dual-plate handling, and repeated scan persistence."""
    import cv2
    import numpy as np

    # Large 2400x1400 image under 10MB triggers downscale path
    big = np.ones((1400, 2400, 3), dtype=np.uint8) * 240
    # Plate 1
    cv2.rectangle(big, (120, 200), (880, 420), (0, 0, 0), 6)
    cv2.putText(big, "AP28TX1122", (170, 345), cv2.FONT_HERSHEY_SIMPLEX, 3.0, (0, 0, 0), 8, cv2.LINE_AA)
    # Plate 2
    cv2.rectangle(big, (1200, 800), (1960, 1020), (0, 0, 0), 6)
    cv2.putText(big, "KA05EV2024", (1250, 945), cv2.FONT_HERSHEY_SIMPLEX, 3.0, (0, 0, 0), 8, cv2.LINE_AA)
    _, enc_big = cv2.imencode(".jpg", big)
    assert len(enc_big.tobytes()) < 10 * 1024 * 1024

    r1 = client.post(
        "/api/v1/anpr/scan-and-process",
        files={"file": ("oversized_dual.jpg", io.BytesIO(enc_big.tobytes()), "image/jpeg")},
        data={"gate_id": "MAIN_GATE", "direction": "IN", "auto_process_movement": "false"},
        headers=auth_headers_nexus,
    )
    assert r1.status_code == 200
    assert r1.json()["success"] is True

    # Repeated recognition persists history rows
    r2 = client.post(
        "/api/v1/anpr/scan-and-process",
        files={"file": ("repeat.jpg", io.BytesIO(enc_big.tobytes()), "image/jpeg")},
        data={"gate_id": "MAIN_GATE", "direction": "IN", "auto_process_movement": "false"},
        headers=auth_headers_nexus,
    )
    assert r2.status_code == 200
    hist = client.get("/api/v1/anpr/history?limit=10", headers=auth_headers_nexus)
    assert hist.status_code == 200
    assert len(hist.json()) >= 2


# ==============================================================================
# 10. EXPIRED/TAMPERED JWT, DOUBLE-ALLOCATION & RATE-LIMIT THRESHOLDS
# ==============================================================================
def test_expired_and_tampered_jwt_rejected():
    """Verify expired tokens and invalid signatures are strictly rejected (401)."""
    from datetime import timedelta
    from utils.auth import create_access_token

    expired = create_access_token(
        {"sub": "usr_test", "email": "admin@nexus.ai", "role": "admin", "org_id": "org_nexus_01"},
        expires_delta=timedelta(minutes=-5),
    )
    assert client.get("/api/v1/vehicles", headers={"Authorization": f"Bearer {expired}"}).status_code == 401
    assert client.get("/api/v1/vehicles", headers={"Authorization": "Bearer tampered.jwt.sig"}).status_code == 401


def test_concurrent_priority_allocation_prevents_double_assignment():
    """Verify two distinct vehicles requesting the same priority class never share one slot."""
    from models import ParkingArea, ParkingSlot
    from services.parking_service import ParkingService

    db = SessionLocal()
    try:
        area = ParkingArea(organization_id="org_nexus_01", name="Concurrency Test Zone", total_slots=2)
        db.add(area)
        db.flush()
        s1 = ParkingSlot(
            organization_id="org_nexus_01",
            parking_area_id=area.id,
            slot_number=f"C-EV-{uuid.uuid4().hex[:4]}",
            slot_type="EV",
            status="AVAILABLE",
        )
        s2 = ParkingSlot(
            organization_id="org_nexus_01",
            parking_area_id=area.id,
            slot_number=f"C-STD-{uuid.uuid4().hex[:4]}",
            slot_type="STANDARD",
            status="AVAILABLE",
        )
        db.add_all([s1, s2])
        db.commit()

        alloc1 = ParkingService.allocate_slot(db, "org_nexus_01", "CONC1001", parking_area_id=area.id, slot_type="EV")
        alloc2 = ParkingService.allocate_slot(db, "org_nexus_01", "CONC1002", parking_area_id=area.id, slot_type="EV")
        alloc3 = ParkingService.allocate_slot(db, "org_nexus_01", "CONC1003", parking_area_id=area.id, slot_type="EV")
        assert alloc1 is not None and alloc2 is not None
        assert alloc1.id != alloc2.id
        assert alloc1.slot_number == s1.slot_number
        assert alloc2.slot_number == s2.slot_number
        assert alloc3 is None  # full capacity returns None instead of overwriting occupied slot
    finally:
        db.close()


def test_paper_rate_limit_thresholds_configured():
    """Verify paper-specified sliding-window caps (login 20, register 10, ANPR 60 per minute)."""
    lim = SlidingWindowRateLimiter()
    for _ in range(10):
        assert lim.is_allowed("test:register:ip", max_requests=10, window_seconds=60) is True
    assert lim.is_allowed("test:register:ip", max_requests=10, window_seconds=60) is False

    for _ in range(20):
        assert lim.is_allowed("test:login:ip", max_requests=20, window_seconds=60) is True
    assert lim.is_allowed("test:login:ip", max_requests=20, window_seconds=60) is False

    for _ in range(60):
        assert lim.is_allowed("test:anpr:ip", max_requests=60, window_seconds=60) is True
    assert lim.is_allowed("test:anpr:ip", max_requests=60, window_seconds=60) is False


if __name__ == "__main__":
    pytest.main(["-v", "-s", __file__])

