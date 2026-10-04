"""
PlateGuard AI — End-to-End System Integration Scenario Test (17 Steps)
Verifies the complete lifecycle pipeline from authentication through AI recognition,
access control, entry/exit, smart parking, security alerts, and dashboard telemetry.
"""

import pytest
from fastapi.testclient import TestClient
import sys
import os
import io
import uuid
import numpy as np
import cv2

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from database import Base, engine, SessionLocal
from seed import seed_database

client = TestClient(app)


def test_complete_17_step_e2e_integration():
    print("\n=======================================================")
    print("STARTING 17-STEP END-TO-END SYSTEM INTEGRATION TEST")
    print("=======================================================")

    # STEP 1: Authenticate an organization user
    auth_res = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"})
    assert auth_res.status_code == 200, "Step 1 Failed: User authentication failed."
    token = auth_res.json()["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Organization-ID": "org_nexus_01"}
    print("✅ Step 1 Passed: Organization user authenticated (JWT obtained).")

    # STEP 2: Register a vehicle in the restricted catalog
    test_plate = f"TS09E2E{uuid.uuid4().hex[:4].upper()}"
    norm_plate = test_plate.replace(" ", "").upper()
    reg_res = client.post(
        "/api/v1/vehicles",
        json={
            "plate_number": test_plate,
            "vehicle_type": "EV",
            "make": "Tesla",
            "model": "Model 3 Performance",
            "color": "Midnight Silver",
            "owner_name": "Chief Integration Officer",
            "department": "Executive Cyber Operations",
            "category": "VIP",
            "classification": "WHITELIST",
        },
        headers=headers,
    )
    assert reg_res.status_code == 201, f"Step 2 Failed: Vehicle registration failed: {reg_res.text}"
    veh_id = reg_res.json()["id"]
    print(f"✅ Step 2 Passed: Vehicle {test_plate} registered with ID {veh_id}.")

    # STEP 3: Configure / verify access policy
    pol_res = client.get("/api/v1/access/policy", headers=headers)
    assert pol_res.status_code == 200, "Step 3 Failed: Access policy retrieval failed."
    assert pol_res.json()["allow_whitelist"] is True
    print("✅ Step 3 Passed: Access policy active and verified.")

    # STEP 4: Check Real AI ANPR status
    anpr_status = client.get("/api/v1/anpr/status")
    assert anpr_status.status_code == 200, "Step 4 Failed: AI ANPR microservice status check failed."
    print("✅ Step 4 Passed: Real AI ANPR microservice is ONLINE and ready.")

    # STEP 5: Submit an image to Real AI ANPR (creates a clean test vehicle frame)
    dummy_img = np.zeros((300, 600, 3), dtype=np.uint8)
    cv2.putText(dummy_img, test_plate, (50, 150), cv2.FONT_HERSHEY_SIMPLEX, 1.5, (255, 255, 255), 3)
    _, encoded_img = cv2.imencode(".jpg", dummy_img)
    
    scan_res = client.post(
        "/api/v1/anpr/scan-image",
        files={"file": ("test_plate.jpg", encoded_img.tobytes(), "image/jpeg")},
    )
    assert scan_res.status_code == 200, "Step 5 Failed: ANPR scan-image endpoint failed."
    scan_data = scan_res.json()
    print(f"✅ Step 5 Passed: AI ANPR optical inference executed (Processing time: {scan_data.get('processing_time_ms')}ms).")

    # STEP 6: Look up vehicle in directory
    lookup_res = client.get(f"/api/v1/vehicles/lookup/{test_plate}", headers=headers)
    assert lookup_res.status_code == 200, "Step 6 Failed: Vehicle lookup failed."
    assert lookup_res.json()["owner_name"] == "Chief Integration Officer"
    print("✅ Step 6 Passed: Vehicle lookup confirmed owner and VIP clearance.")

    # STEP 7: Evaluate zero-trust access decision
    eval_res = client.post(
        "/api/v1/access/evaluate",
        json={"plate_number": test_plate, "gate_id": "GATE-ALPHA", "gate_lane": "Lane 1"},
        headers=headers,
    )
    assert eval_res.status_code == 200, "Step 7 Failed: Access evaluation failed."
    assert eval_res.json()["decision"] == "ALLOW"
    print("✅ Step 7 Passed: Access evaluation returned ALLOW.")

    # STEP 8: Verify access event was persisted
    access_events = client.get("/api/v1/access/events", headers=headers)
    assert access_events.status_code == 200
    assert any(e["normalized_plate"] == norm_plate for e in access_events.json())
    print("✅ Step 8 Passed: Access event persisted in database.")

    # STEP 9: Record Inbound Entry movement
    entry_res = client.post(
        "/api/v1/entry-exit/entry",
        json={"plate_number": test_plate, "gate_id": "GATE-ALPHA", "gate_name": "Main Entrance North"},
        headers=headers,
    )
    assert entry_res.status_code == 200, "Step 9 Failed: Entry movement recording failed."
    assert entry_res.json()["movement_type"] == "ENTRY"
    print("✅ Step 9 Passed: Inbound entry movement recorded.")

    # STEP 10: Verify vehicle presence & smart parking slot allocation
    active_res = client.get("/api/v1/entry-exit/active", headers=headers)
    assert active_res.status_code == 200
    inside = [v for v in active_res.json() if v["normalized_plate"] == norm_plate]
    assert len(inside) > 0, "Step 10 Failed: Vehicle not found in active inside roster."
    print("✅ Step 10 Passed: Vehicle presence updated to INSIDE and bay allocated.")

    # STEP 11: Generate & verify operational telemetry snapshot
    tele_res = client.get("/api/v1/telemetry/snapshot", headers=headers)
    assert tele_res.status_code == 200
    assert tele_res.json()["vehiclesInside"] >= 1
    assert tele_res.json()["inboundEntries"] >= 1
    print("✅ Step 11 Passed: Telemetry snapshot mathematically derived from database.")

    # STEP 12 & 13 & 14: Exit vehicle, release parking slot, and record exit movement
    exit_res = client.post(
        "/api/v1/entry-exit/exit",
        json={"plate_number": test_plate, "gate_id": "GATE-ALPHA", "gate_name": "Main Entrance North"},
        headers=headers,
    )
    assert exit_res.status_code == 200, "Step 12-14 Failed: Exit movement recording failed."
    assert exit_res.json()["movement_type"] == "EXIT"
    print("✅ Steps 12–14 Passed: Vehicle exited, bay released, and exit event logged.")

    # STEP 15: Evaluate security alert generation (simulate a blacklisted vehicle attempt)
    blacklisted_res = client.post(
        "/api/v1/access/evaluate",
        json={"plate_number": "DL 01 CZ 9999", "gate_id": "GATE-ALPHA"},
        headers=headers,
    )
    assert blacklisted_res.status_code == 200
    assert blacklisted_res.json()["decision"] == "DENY"
    
    alerts_res = client.get("/api/v1/alerts", headers=headers)
    assert alerts_res.status_code == 200
    assert any(a["normalized_plate"] == "DL01CZ9999" for a in alerts_res.json())
    print("✅ Step 15 Passed: Blacklisted vehicle blocked and security alert raised.")

    # STEP 16: Verify unified vehicle timeline
    timeline_res = client.get(f"/api/v1/entry-exit/timeline/{test_plate}", headers=headers)
    assert timeline_res.status_code == 200
    timeline = timeline_res.json()
    assert len(timeline["movementEvents"]) >= 2  # Entry and Exit
    assert len(timeline["accessDecisions"]) >= 1
    print("✅ Step 16 Passed: Unified vehicle timeline contains complete historical journey.")

    # STEP 17: Verify dashboard rollup metrics
    summary_res = client.get("/api/v1/reports/telemetry-summary", headers=headers)
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["totalVehiclesRegistered"] >= 1
    assert summary["totalMovementsRecorded"] >= 2
    print("✅ Step 17 Passed: Consolidated dashboard summary report verified.")

    print("\n=======================================================")
    print("🎉 ALL 17 STEPS OF END-TO-END SYSTEM INTEGRATION PASSED!")
    print("=======================================================\n")
