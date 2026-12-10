"""
PlateGuard AI — Comprehensive Full-Stack API Integration Test Suite
Tests: Auth, JWT, RBAC, Multi-Tenant Isolation, Vehicle CRUD, Access Control,
Smart Parking, Entry/Exit Timeline, Camera Fleet, Security Alerts, Notifications,
Audit Trail, Telemetry, and Reports.
"""

import pytest
from fastapi.testclient import TestClient
import sys
import os
import uuid

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from database import Base, engine, SessionLocal
from seed import seed_database

client = TestClient(app)


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    """Ensure database schema is created and seeded before running tests."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db)
    db.close()
    yield


# ==============================================================================
# 1. ROOT & HEALTH TESTS
# ==============================================================================
def test_root_and_health_endpoints():
    r1 = client.get("/")
    assert r1.status_code == 200
    assert r1.json()["status"] == "OPERATIONAL"

    r2 = client.get("/health")
    assert r2.status_code == 200
    assert r2.json()["status"] == "HEALTHY"


# ==============================================================================
# 2. AUTHENTICATION & RBAC TESTS
# ==============================================================================
def test_auth_login_success():
    res = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"})
    assert res.status_code == 200
    data = res.json()
    assert "token" in data
    assert data["user"]["email"] == "admin@nexus.ai"
    assert data["user"]["role"] == "admin"
    assert data["organization"]["id"] == "org_nexus_01"


def test_auth_login_invalid_password():
    res = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "wrongpassword"})
    assert res.status_code == 401
    assert "Invalid email or password" in res.json()["detail"]


def test_auth_demo_login_impersonation():
    # Test Super Admin
    res_sa = client.post("/api/v1/auth/demo-login", json={"role": "super_admin"})
    assert res_sa.status_code == 200
    assert res_sa.json()["user"]["role"] == "super_admin"

    # Test Operator
    res_op = client.post("/api/v1/auth/demo-login", json={"role": "operator", "org_id": "org_nexus_01"})
    assert res_op.status_code == 200
    assert res_op.json()["user"]["role"] == "operator"


def test_auth_registration():
    unique_email = f"dean_{uuid.uuid4().hex[:6]}@xavier-institute.edu"
    res = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Prof. Charles Xavier",
            "email": unique_email,
            "password": "mutant_security_2026",
            "organization_name": "Xavier Institute of Higher Learning",
            "category": "Campus",
            "subscription_plan": "Pro",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["user"]["email"] == unique_email
    assert data["organization"]["name"] == "Xavier Institute of Higher Learning"


# ==============================================================================
# 3. MULTI-TENANT ISOLATION TESTS
# ==============================================================================
def test_tenant_isolation_vehicle_scoping():
    # Login as Org 1 (Nexus)
    auth1 = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"}).json()
    token1 = auth1["token"]

    # Login as Org 2 (Apollo)
    auth2 = client.post("/api/v1/auth/login", json={"email": "admin@apollo.org", "password": "apollo123"}).json()
    token2 = auth2["token"]

    unique_plate = f"TS09NX{uuid.uuid4().hex[:4].upper()}"
    # Org 1 registers a vehicle
    res_create = client.post(
        "/api/v1/vehicles",
        json={
            "plate_number": unique_plate,
            "owner_name": "Nexus Secret Agent",
            "category": "EMPLOYEE",
            "classification": "WHITELIST",
        },
        headers={"Authorization": f"Bearer {token1}", "X-Organization-ID": "org_nexus_01"},
    )
    assert res_create.status_code == 201
    veh_id = res_create.json()["id"]

    # Org 2 attempts to query that vehicle -> Must receive 404 (strictly isolated)
    res_get_cross = client.get(
        f"/api/v1/vehicles/{veh_id}",
        headers={"Authorization": f"Bearer {token2}", "X-Organization-ID": "org_apollo_02"},
    )
    assert res_get_cross.status_code == 404


# ==============================================================================
# 4. VEHICLE CATALOG & LOOKUP TESTS
# ==============================================================================
def test_vehicle_crud_and_plate_lookup():
    auth = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"}).json()
    headers = {"Authorization": f"Bearer {auth['token']}", "X-Organization-ID": "org_nexus_01"}

    # List Vehicles
    res_list = client.get("/api/v1/vehicles", headers=headers)
    assert res_list.status_code == 200
    assert len(res_list.json()) > 0

    # Lookup by Plate (TS 09 AB 4821)
    res_lookup = client.get("/api/v1/vehicles/lookup/TS09AB4821", headers=headers)
    assert res_lookup.status_code == 200
    assert res_lookup.json()["owner_name"] == "Dr. Suresh Varma"

    # Lookup non-existent plate -> 404
    res_lookup_fake = client.get("/api/v1/vehicles/lookup/XX99ZZ0000", headers=headers)
    assert res_lookup_fake.status_code == 404


# ==============================================================================
# 5. ACCESS CONTROL ZERO-TRUST EVALUATION
# ==============================================================================
def test_access_evaluation_whitelist_vs_blacklist():
    auth = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"}).json()
    headers = {"Authorization": f"Bearer {auth['token']}", "X-Organization-ID": "org_nexus_01"}

    # Whitelisted vehicle -> ALLOW
    res_allow = client.post(
        "/api/v1/access/evaluate",
        json={"plate_number": "TS 09 AB 4821", "gate_id": "GATE-ALPHA"},
        headers=headers,
    )
    assert res_allow.status_code == 200
    assert res_allow.json()["decision"] == "ALLOW"

    # Blacklisted vehicle (DL 01 CZ 9999) -> DENY
    res_deny = client.post(
        "/api/v1/access/evaluate",
        json={"plate_number": "DL 01 CZ 9999", "gate_id": "GATE-ALPHA"},
        headers=headers,
    )
    assert res_deny.status_code == 200
    assert res_deny.json()["decision"] == "DENY"
    assert res_deny.json()["reason_code"] == "BLACKLISTED_VEHICLE"


# ==============================================================================
# 6. SMART PARKING ALLOCATION & RELEASE
# ==============================================================================
def test_smart_parking_workflow():
    auth = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"}).json()
    headers = {"Authorization": f"Bearer {auth['token']}", "X-Organization-ID": "org_nexus_01"}

    # 1. Allocate VIP EV vehicle (KA 05 EV 2024) -> Should get EV slot
    res_alloc = client.post(
        "/api/v1/parking/allocate",
        json={"plate_number": "KA 05 EV 2024", "notes": "VIP EV test reservation"},
        headers=headers,
    )
    assert res_alloc.status_code == 200
    slot = res_alloc.json()
    assert slot["status"] == "OCCUPIED"
    slot_id = slot["id"]

    # 2. Check Parking Stats
    res_stats = client.get("/api/v1/parking/stats", headers=headers)
    assert res_stats.status_code == 200
    assert res_stats.json()["occupiedSlots"] >= 1

    # 3. Release Slot
    res_rel = client.post(
        "/api/v1/parking/release",
        json={"slot_id": slot_id},
        headers=headers,
    )
    assert res_rel.status_code == 200
    assert res_rel.json()["status"] == "RELEASED"


# ==============================================================================
# 7. ENTRY / EXIT INTELLIGENCE & PRESENCE
# ==============================================================================
def test_entry_exit_movement_and_presence():
    auth = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"}).json()
    headers = {"Authorization": f"Bearer {auth['token']}", "X-Organization-ID": "org_nexus_01"}

    plate = f"TS 09 EE {uuid.uuid4().hex[:4].upper()}"
    norm_plate = plate.replace(" ", "").upper()

    # Register vehicle first per IEEE vehicle-centric workflow
    reg_res = client.post(
        "/api/v1/vehicles",
        json={"plate_number": plate, "owner_name": "Entry Exit Tester", "category": "EMPLOYEE", "classification": "WHITELIST"},
        headers=headers,
    )
    assert reg_res.status_code == 201

    # Record Inbound Entry
    res_entry = client.post(
        "/api/v1/entry-exit/entry",
        json={"plate_number": plate, "gate_id": "GATE-ALPHA", "gate_name": "North Gate Primary"},
        headers=headers,
    )
    assert res_entry.status_code == 200
    assert res_entry.json()["movement_type"] == "ENTRY"

    # Check Active Vehicles Inside
    res_active = client.get("/api/v1/entry-exit/active", headers=headers)
    assert res_active.status_code == 200
    active_plates = [v["normalized_plate"] for v in res_active.json()]
    assert norm_plate in active_plates

    # Record Outbound Exit
    res_exit = client.post(
        "/api/v1/entry-exit/exit",
        json={"plate_number": plate, "gate_id": "GATE-ALPHA", "gate_name": "North Gate Primary"},
        headers=headers,
    )
    assert res_exit.status_code == 200
    assert res_exit.json()["movement_type"] == "EXIT"


# ==============================================================================
# 8. SECURITY ALERTS & NOTIFICATIONS LIFECYCLE
# ==============================================================================
def test_alerts_lifecycle_and_notifications():
    auth = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"}).json()
    headers = {"Authorization": f"Bearer {auth['token']}", "X-Organization-ID": "org_nexus_01"}

    # Create Alert
    res_create = client.post(
        "/api/v1/alerts",
        json={
            "event_type": "SUSPICIOUS_LOITERING",
            "severity": "HIGH",
            "title": "Unattended Vehicle at Barrier",
            "plate_number": "KA 01 ZZ 1234",
        },
        headers=headers,
    )
    assert res_create.status_code == 201
    alert_id = res_create.json()["id"]

    # Transition Lifecycle -> ACKNOWLEDGED
    res_ack = client.patch(
        f"/api/v1/alerts/{alert_id}/status",
        json={"status": "ACKNOWLEDGED", "investigation_notes": "Security dispatched."},
        headers=headers,
    )
    assert res_ack.status_code == 200
    assert res_ack.json()["status"] == "ACKNOWLEDGED"

    # Transition Lifecycle -> RESOLVED
    res_res = client.patch(
        f"/api/v1/alerts/{alert_id}/status",
        json={"status": "RESOLVED", "investigation_notes": "Driver moved vehicle to designated bay."},
        headers=headers,
    )
    assert res_res.status_code == 200
    assert res_res.json()["status"] == "RESOLVED"

    # Check unread notifications count & mark read
    res_notif = client.get("/api/v1/notifications/unread-count", headers=headers)
    assert res_notif.status_code == 200
    assert "unreadCount" in res_notif.json()


# ==============================================================================
# 9. TELEMETRY & REPORTS
# ==============================================================================
def test_telemetry_snapshot_and_csv_reports():
    auth = client.post("/api/v1/auth/login", json={"email": "admin@nexus.ai", "password": "admin123"}).json()
    headers = {"Authorization": f"Bearer {auth['token']}", "X-Organization-ID": "org_nexus_01"}

    # Operational Snapshot
    res_tele = client.get("/api/v1/telemetry/snapshot", headers=headers)
    assert res_tele.status_code == 200
    data = res_tele.json()
    assert "vehiclesInside" in data
    assert "parking" in data
    assert "systemHealth" in data

    # CSV Export Stream
    res_csv = client.get("/api/v1/reports/export/csv?report_type=AUDIT_LOGS", headers=headers)
    assert res_csv.status_code == 200
    assert "text/csv" in res_csv.headers["content-type"]
    assert "Log ID,Timestamp,Action" in res_csv.text
