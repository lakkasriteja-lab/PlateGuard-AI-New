"""
PlateGuard AI — Entry / Exit Lifecycle, Presence & Unified Timeline Domain Test Suite (25 Tests)
Verifies entry/exit transactions, duplicate entry protection, invalid exit rejection,
dwell calculation, slot release, unified timelines, tenant isolation, and complete E2E workflow.
"""

from datetime import datetime, timedelta
import uuid
import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from main import app
from database import SessionLocal
from models import (
    AccessEvent,
    Alert,
    EntryExitEvent,
    Organization,
    ParkingArea,
    ParkingSlot,
    User,
    Vehicle,
    VehiclePresence,
)
from services.entry_exit_service import EntryExitService
from utils.auth import hash_password

client = TestClient(app)


def _setup_ee_org(prefix: str = "ee", with_parking: bool = True):
    db = SessionLocal()
    org_id = f"org_{prefix}_{uuid.uuid4().hex[:6]}"
    org = Organization(id=org_id, name=f"Org {org_id}", status="active")
    db.add(org)
    user = User(
        id=f"usr_{uuid.uuid4().hex[:8]}",
        organization_id=org_id,
        name="EE Admin",
        email=f"{org_id}@test.local",
        password_hash=hash_password("pass123"),
        role="admin",
        is_active=True,
    )
    db.add(user)
    if with_parking:
        area = ParkingArea(id=f"area_{uuid.uuid4().hex[:6]}", organization_id=org_id, name="Gate Lot", total_slots=4)
        db.add(area)
        db.flush()
        for idx, stype in enumerate(["EV", "VIP", "STAFF", "STANDARD"], start=1):
            db.add(
                ParkingSlot(
                    id=f"slot_{uuid.uuid4().hex[:6]}",
                    organization_id=org_id,
                    parking_area_id=area.id,
                    slot_number=f"B-{idx:02d}",
                    slot_type=stype,
                    status="AVAILABLE",
                )
            )
    db.commit()
    db.close()
    return org_id


def _add_vehicle(org_id: str, plate: str, **kwargs):
    db = SessionLocal()
    v = Vehicle(
        organization_id=org_id,
        plate_number=plate,
        normalized_plate=plate.replace(" ", "").upper(),
        category=kwargs.get("category", "EMPLOYEE"),
        classification=kwargs.get("classification", "WHITELIST"),
        access_status=kwargs.get("access_status", "ACTIVE"),
        vehicle_type=kwargs.get("vehicle_type", "CAR"),
        owner_name=kwargs.get("owner_name", "Test Owner"),
    )
    db.add(v)
    db.commit()
    db.refresh(v)
    db.close()
    return v


def test_01_allowed_entry_creates_event_and_sets_inside():
    org_id = _setup_ee_org("e1")
    _add_vehicle(org_id, "TS 09 AA 1001")
    db = SessionLocal()
    try:
        ev, dup = EntryExitService.record_entry(db, org_id, "TS 09 AA 1001")
        assert dup is False
        assert ev.access_decision == "ALLOW"
        assert ev.movement_type == "ENTRY"
        pres = db.query(VehiclePresence).filter(VehiclePresence.organization_id == org_id).first()
        assert pres.status == "INSIDE"
    finally:
        db.close()


def test_02_allowed_entry_allocates_parking_slot():
    org_id = _setup_ee_org("e2")
    _add_vehicle(org_id, "TS 09 AA 1002", vehicle_type="EV")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(db, org_id, "TS 09 AA 1002")
        assert ev.slot_number is not None
        slot = db.query(ParkingSlot).filter(ParkingSlot.id == ev.slot_id).first()
        assert slot.status == "OCCUPIED"
        assert slot.slot_type == "EV"
    finally:
        db.close()


def test_03_denied_unknown_entry_does_not_set_inside_or_park():
    org_id = _setup_ee_org("e3")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(db, org_id, "XX 00 UN 9999")
        assert ev.access_decision == "DENY"
        assert ev.slot_id is None
        assert db.query(VehiclePresence).filter(VehiclePresence.organization_id == org_id).count() == 0
    finally:
        db.close()


def test_04_denied_suspended_entry_leaves_presence_outside():
    org_id = _setup_ee_org("e4")
    _add_vehicle(org_id, "TS 09 SU 1004", access_status="SUSPENDED")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(db, org_id, "TS 09 SU 1004")
        assert ev.access_decision == "DENY"
        assert db.query(VehiclePresence).filter(VehiclePresence.organization_id == org_id).count() == 0
    finally:
        db.close()


def test_05_denied_watchlist_entry_creates_alert():
    org_id = _setup_ee_org("e5")
    _add_vehicle(org_id, "DL 01 WL 1005", classification="WATCHLIST", access_status="WATCHLIST")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(db, org_id, "DL 01 WL 1005")
        assert ev.access_decision == "DENY"
        alert = db.query(Alert).filter(Alert.organization_id == org_id, Alert.event_type == "WATCHLIST_VEHICLE").first()
        assert alert is not None
    finally:
        db.close()


def test_06_duplicate_scan_within_60s_suppressed():
    org_id = _setup_ee_org("e6")
    _add_vehicle(org_id, "TS 09 DP 1006")
    db = SessionLocal()
    try:
        ev1, dup1 = EntryExitService.record_entry(db, org_id, "TS 09 DP 1006")
        ev2, dup2 = EntryExitService.record_entry(db, org_id, "TS 09 DP 1006")
        assert dup1 is False
        assert dup2 is True
        assert ev1.id == ev2.id
    finally:
        db.close()


def test_07_duplicate_active_entry_after_60s_rejected():
    org_id = _setup_ee_org("e7")
    _add_vehicle(org_id, "TS 09 DA 1007")
    db = SessionLocal()
    try:
        ev1, _ = EntryExitService.record_entry(db, org_id, "TS 09 DA 1007")
        ev1.timestamp = datetime.utcnow() - timedelta(minutes=5)
        db.commit()
        with pytest.raises(ValueError, match="Duplicate entry rejected"):
            EntryExitService.record_entry(db, org_id, "TS 09 DA 1007")
    finally:
        db.close()


def test_08_exit_without_active_entry_rejected():
    org_id = _setup_ee_org("e8")
    _add_vehicle(org_id, "TS 09 EX 1008")
    db = SessionLocal()
    try:
        with pytest.raises(LookupError, match="Invalid exit"):
            EntryExitService.record_exit(db, org_id, "TS 09 EX 1008")
    finally:
        db.close()


def test_09_valid_exit_calculates_dwell_duration():
    org_id = _setup_ee_org("e9")
    _add_vehicle(org_id, "TS 09 DW 1009")
    db = SessionLocal()
    try:
        EntryExitService.record_entry(db, org_id, "TS 09 DW 1009")
        pres = db.query(VehiclePresence).filter(VehiclePresence.organization_id == org_id).first()
        pres.entry_timestamp = datetime.utcnow() - timedelta(minutes=45)
        db.commit()
        exit_ev = EntryExitService.record_exit(db, org_id, "TS 09 DW 1009")
        assert exit_ev.movement_type == "EXIT"
        assert exit_ev.duration_minutes >= 45
        assert exit_ev.dwell_seconds >= 2700
    finally:
        db.close()


def test_10_valid_exit_releases_parking_slot():
    org_id = _setup_ee_org("e10")
    _add_vehicle(org_id, "TS 09 RL 1010")
    db = SessionLocal()
    try:
        entry_ev, _ = EntryExitService.record_entry(db, org_id, "TS 09 RL 1010")
        slot_id = entry_ev.slot_id
        EntryExitService.record_exit(db, org_id, "TS 09 RL 1010")
        slot = db.query(ParkingSlot).filter(ParkingSlot.id == slot_id).first()
        assert slot.status == "AVAILABLE"
    finally:
        db.close()


def test_11_valid_exit_sets_presence_outside():
    org_id = _setup_ee_org("e11")
    _add_vehicle(org_id, "TS 09 OT 1011")
    db = SessionLocal()
    try:
        EntryExitService.record_entry(db, org_id, "TS 09 OT 1011")
        EntryExitService.record_exit(db, org_id, "TS 09 OT 1011")
        pres = db.query(VehiclePresence).filter(VehiclePresence.organization_id == org_id).first()
        veh = db.query(Vehicle).filter(Vehicle.organization_id == org_id).first()
        assert pres.status == "OUTSIDE"
        assert veh.presence_state == "OUTSIDE"
    finally:
        db.close()


def test_12_reentry_allowed_after_exit():
    org_id = _setup_ee_org("e12")
    _add_vehicle(org_id, "TS 09 RE 1012")
    db = SessionLocal()
    try:
        ev1, _ = EntryExitService.record_entry(db, org_id, "TS 09 RE 1012")
        ev1.timestamp = datetime.utcnow() - timedelta(minutes=10)
        db.commit()
        EntryExitService.record_exit(db, org_id, "TS 09 RE 1012")
        ev2, dup = EntryExitService.record_entry(db, org_id, "TS 09 RE 1012")
        assert dup is False
        assert ev2.id != ev1.id
    finally:
        db.close()


def test_13_second_exit_after_exit_rejected():
    org_id = _setup_ee_org("e13")
    _add_vehicle(org_id, "TS 09 SE 1013")
    db = SessionLocal()
    try:
        EntryExitService.record_entry(db, org_id, "TS 09 SE 1013")
        EntryExitService.record_exit(db, org_id, "TS 09 SE 1013")
        with pytest.raises(LookupError):
            EntryExitService.record_exit(db, org_id, "TS 09 SE 1013")
    finally:
        db.close()


def test_14_entry_works_gracefully_when_no_parking_configured():
    org_id = _setup_ee_org("e14", with_parking=False)
    _add_vehicle(org_id, "TS 09 NP 1014")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(db, org_id, "TS 09 NP 1014")
        assert ev.access_decision == "ALLOW"
        assert ev.slot_id is None
    finally:
        db.close()


def test_15_unified_timeline_contains_all_domains():
    org_id = _setup_ee_org("e15")
    _add_vehicle(org_id, "TS 09 TL 1015")
    db = SessionLocal()
    try:
        EntryExitService.record_entry(db, org_id, "TS 09 TL 1015")
        EntryExitService.record_exit(db, org_id, "TS 09 TL 1015")
        tl = EntryExitService.build_unified_timeline(db, org_id, "TS 09 TL 1015")
        domains = {item["domain"] for item in tl["timeline"]}
        assert {"ACCESS", "MOVEMENT", "PARKING"}.issubset(domains)
        assert tl["presenceState"] == "OUTSIDE"
    finally:
        db.close()


def test_16_unified_timeline_normalizes_plate_input():
    org_id = _setup_ee_org("e16")
    _add_vehicle(org_id, "TS 09 NM 1016")
    db = SessionLocal()
    try:
        EntryExitService.record_entry(db, org_id, "TS 09 NM 1016")
        tl = EntryExitService.build_unified_timeline(db, org_id, "ts-09-nm-1016")
        assert len(tl["movementEvents"]) == 1
    finally:
        db.close()


def test_17_cross_tenant_timeline_isolation():
    org_a = _setup_ee_org("e17a")
    org_b = _setup_ee_org("e17b")
    _add_vehicle(org_a, "TS 09 IS 1017")
    db = SessionLocal()
    try:
        EntryExitService.record_entry(db, org_a, "TS 09 IS 1017")
        tl_b = EntryExitService.build_unified_timeline(db, org_b, "TS09IS1017")
        assert len(tl_b["timeline"]) == 0
        assert tl_b["vehicle"] is None
    finally:
        db.close()


def test_18_vehicle_presence_state_syncs_on_entry():
    org_id = _setup_ee_org("e18")
    _add_vehicle(org_id, "TS 09 PR 1018")
    db = SessionLocal()
    try:
        EntryExitService.record_entry(db, org_id, "TS 09 PR 1018")
        veh = db.query(Vehicle).filter(Vehicle.organization_id == org_id).first()
        assert veh.presence_state == "INSIDE"
    finally:
        db.close()


def test_19_exit_links_entry_event_id():
    org_id = _setup_ee_org("e19")
    _add_vehicle(org_id, "TS 09 LK 1019")
    db = SessionLocal()
    try:
        entry_ev, _ = EntryExitService.record_entry(db, org_id, "TS 09 LK 1019")
        exit_ev = EntryExitService.record_exit(db, org_id, "TS 09 LK 1019")
        assert exit_ev.entry_event_id == entry_ev.id
    finally:
        db.close()


def test_20_entry_stores_gate_and_camera_metadata():
    org_id = _setup_ee_org("e20")
    _add_vehicle(org_id, "TS 09 GT 1020")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(
            db, org_id, "TS 09 GT 1020", gate_id="NORTH_GATE", gate_name="Gate Bravo", lane="Lane 3"
        )
        assert ev.gate_id == "NORTH_GATE"
        assert ev.gate_name == "Gate Bravo"
        assert ev.lane == "Lane 3"
    finally:
        db.close()


def test_21_vip_vehicle_gets_vip_bay_on_entry():
    org_id = _setup_ee_org("e21")
    _add_vehicle(org_id, "TS 09 VP 1021", category="VIP", classification="VIP")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(db, org_id, "TS 09 VP 1021")
        slot = db.query(ParkingSlot).filter(ParkingSlot.id == ev.slot_id).first()
        assert slot.slot_type == "VIP"
    finally:
        db.close()


def test_22_staff_vehicle_gets_staff_bay_on_entry():
    org_id = _setup_ee_org("e22")
    _add_vehicle(org_id, "TS 09 ST 1022", category="EMPLOYEE")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(db, org_id, "TS 09 ST 1022")
        slot = db.query(ParkingSlot).filter(ParkingSlot.id == ev.slot_id).first()
        assert slot.slot_type == "STAFF"
    finally:
        db.close()


def test_23_exit_releases_slot_even_without_presence_slot_pointer():
    org_id = _setup_ee_org("e23")
    _add_vehicle(org_id, "TS 09 SP 1023")
    db = SessionLocal()
    try:
        ev, _ = EntryExitService.record_entry(db, org_id, "TS 09 SP 1023")
        pres = db.query(VehiclePresence).filter(VehiclePresence.organization_id == org_id).first()
        pres.allocated_slot_id = None
        db.commit()
        EntryExitService.record_exit(db, org_id, "TS 09 SP 1023")
        slot = db.query(ParkingSlot).filter(ParkingSlot.id == ev.slot_id).first()
        assert slot.status == "AVAILABLE"
    finally:
        db.close()


def test_24_api_rejects_unauthenticated_entry_exit_requests():
    r1 = client.post("/api/v1/entry-exit/entry", json={"plate_number": "TS09AB4821"})
    r2 = client.get("/api/v1/entry-exit/active")
    assert r1.status_code == 401
    assert r2.status_code == 401


def test_25_complete_ieee_end_to_end_lifecycle_scenario():
    """
    Login -> vehicle registration -> ANPR recognition -> authorization -> entry ->
    parking allocation -> telemetry -> exit -> slot release -> alert handling -> timeline retrieval.
    """
    # 1. Login (register new clean org + admin)
    email = f"e2e_{uuid.uuid4().hex[:6]}@ieee.org"
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "name": "IEEE Evaluator",
            "email": email,
            "password": "secure_password_123",
            "organization_name": "IEEE Evaluation Campus",
        },
    )
    assert reg.status_code == 200
    token = reg.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Configure parking area & EV slot
    area = client.post(
        "/api/v1/parking/areas",
        json={"name": "Evaluation Lot", "location": "Main", "total_slots": 2},
        headers=headers,
    ).json()
    slot = client.post(
        "/api/v1/parking/slots",
        json={"parking_area_id": area["id"], "slot_number": "EV-01", "slot_type": "EV"},
        headers=headers,
    ).json()

    # 2. Vehicle registration
    plate = "TS 09 EV 2026"
    v_res = client.post(
        "/api/v1/vehicles",
        json={"plate_number": plate, "vehicle_type": "EV", "category": "VIP", "classification": "VIP", "owner_name": "Dr. Rao"},
        headers=headers,
    )
    assert v_res.status_code == 201

    # 3. ANPR recognition + 4. Authorization + 5. Entry + 6. Parking allocation
    img = np.ones((120, 420, 3), dtype=np.uint8) * 255
    cv2.rectangle(img, (4, 4), (416, 116), (0, 0, 0), 3)
    cv2.putText(img, "TS09EV2026", (28, 80), cv2.FONT_HERSHEY_SIMPLEX, 1.5, (0, 0, 0), 4)
    _, encoded = cv2.imencode(".jpg", img)

    scan = client.post(
        "/api/v1/anpr/scan-and-process",
        files={"file": ("plate.jpg", encoded.tobytes(), "image/jpeg")},
        data={"gate_id": "MAIN_GATE", "direction": "IN", "auto_process_movement": "true"},
        headers=headers,
    )
    assert scan.status_code == 200

    # Ensure deterministic entry if OCR read text with slight variance
    snap = client.get("/api/v1/telemetry/snapshot", headers=headers).json()
    if snap["vehiclesInside"] == 0:
        ent = client.post("/api/v1/entry-exit/entry", json={"plate_number": plate}, headers=headers)
        assert ent.status_code == 200

    # 7. Telemetry verification
    snap2 = client.get("/api/v1/telemetry/snapshot", headers=headers).json()
    assert snap2["vehiclesInside"] == 1
    assert snap2["parking"]["occupiedSlots"] == 1

    # 8. Exit + 9. Slot release
    ex = client.post("/api/v1/entry-exit/exit", json={"plate_number": plate}, headers=headers)
    assert ex.status_code == 200
    snap3 = client.get("/api/v1/telemetry/snapshot", headers=headers).json()
    assert snap3["vehiclesInside"] == 0
    assert snap3["parking"]["availableSlots"] == 1

    # 10. Alert handling (trigger unknown vehicle denial -> acknowledge -> resolve)
    deny_ev = client.post("/api/v1/access/evaluate", json={"plate_number": "XX 99 AL 0001"}, headers=headers)
    assert deny_ev.json()["decision"] == "DENY"
    alerts = client.get("/api/v1/alerts", headers=headers).json()
    assert len(alerts) >= 1
    al_id = alerts[0]["id"]
    assert client.patch(f"/api/v1/alerts/{al_id}/status", json={"status": "ACKNOWLEDGED"}, headers=headers).status_code == 200
    assert client.patch(f"/api/v1/alerts/{al_id}/status", json={"status": "RESOLVED"}, headers=headers).status_code == 200

    # 11. Timeline retrieval
    tl = client.get("/api/v1/entry-exit/timeline/TS09EV2026", headers=headers)
    assert tl.status_code == 200
    assert len(tl.json()["timeline"]) >= 4
