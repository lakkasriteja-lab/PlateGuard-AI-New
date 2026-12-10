"""
PlateGuard AI — Priority-Based Smart Parking Domain Test Suite (20 Tests)
Verifies priority order (EMERGENCY > ACCESSIBLE > EV > VIP > STAFF > STANDARD),
reserved/out-of-service skipping, area/slot management, release duration & tariffs,
and tenant isolation.
"""

import uuid
from datetime import datetime, timedelta
import pytest

from database import SessionLocal
from models import Organization, ParkingArea, ParkingEvent, ParkingSlot, ParkingTariff, Vehicle
from services.parking_service import PRIORITY_ORDER, ParkingService


def _setup_parking_org(prefix: str = "pk"):
    db = SessionLocal()
    org_id = f"org_{prefix}_{uuid.uuid4().hex[:6]}"
    org = Organization(id=org_id, name=f"Parking Org {org_id}", status="active")
    db.add(org)
    area = ParkingArea(id=f"area_{uuid.uuid4().hex[:6]}", organization_id=org_id, name="Main Deck", total_slots=12)
    db.add(area)
    db.flush()

    slots = []
    for idx, stype in enumerate(PRIORITY_ORDER, start=1):
        s = ParkingSlot(
            id=f"slot_{uuid.uuid4().hex[:6]}",
            organization_id=org_id,
            parking_area_id=area.id,
            slot_number=f"{stype[:3]}-0{idx}",
            floor="G",
            zone="Zone A",
            slot_type=stype,
            status="AVAILABLE",
        )
        db.add(s)
        slots.append(s)

    db.add(
        ParkingTariff(
            organization_id=org_id,
            vehicle_type="CAR",
            base_hours=2,
            base_fee=50.0,
            hourly_rate=25.0,
            grace_period_mins=15,
        )
    )
    db.commit()
    area_id = area.id
    db.close()
    return org_id, area_id


def test_01_priority_order_constant_exact():
    assert PRIORITY_ORDER == ["EMERGENCY", "ACCESSIBLE", "EV", "VIP", "STAFF", "STANDARD"]


def test_02_emergency_vehicle_gets_emergency_slot():
    org_id, _ = _setup_parking_org("emg")
    db = SessionLocal()
    try:
        db.add(Vehicle(organization_id=org_id, plate_number="EM01", normalized_plate="EM01", category="EMERGENCY", vehicle_type="TRUCK"))
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "EM01")
        db.commit()
        assert slot is not None
        assert slot.slot_type == "EMERGENCY"
    finally:
        db.close()


def test_03_accessible_vehicle_gets_accessible_slot():
    org_id, _ = _setup_parking_org("acc")
    db = SessionLocal()
    try:
        db.add(Vehicle(organization_id=org_id, plate_number="AC01", normalized_plate="AC01", category="ACCESSIBLE", vehicle_type="CAR"))
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "AC01")
        db.commit()
        assert slot.slot_type == "ACCESSIBLE"
    finally:
        db.close()


def test_04_ev_vehicle_gets_ev_slot():
    org_id, _ = _setup_parking_org("ev")
    db = SessionLocal()
    try:
        db.add(Vehicle(organization_id=org_id, plate_number="EV01", normalized_plate="EV01", category="EMPLOYEE", vehicle_type="EV"))
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "EV01")
        db.commit()
        assert slot.slot_type == "EV"
    finally:
        db.close()


def test_05_vip_vehicle_gets_vip_slot():
    org_id, _ = _setup_parking_org("vip")
    db = SessionLocal()
    try:
        db.add(Vehicle(organization_id=org_id, plate_number="VP01", normalized_plate="VP01", category="VIP", classification="VIP"))
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "VP01")
        db.commit()
        assert slot.slot_type == "VIP"
    finally:
        db.close()


def test_06_staff_vehicle_gets_staff_slot():
    org_id, _ = _setup_parking_org("stf")
    db = SessionLocal()
    try:
        db.add(Vehicle(organization_id=org_id, plate_number="ST01", normalized_plate="ST01", category="EMPLOYEE", vehicle_type="CAR"))
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "ST01")
        db.commit()
        assert slot.slot_type == "STAFF"
    finally:
        db.close()


def test_07_standard_vehicle_gets_standard_slot():
    org_id, _ = _setup_parking_org("std")
    db = SessionLocal()
    try:
        db.add(Vehicle(organization_id=org_id, plate_number="SD01", normalized_plate="SD01", category="VISITOR", vehicle_type="CAR"))
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "SD01")
        db.commit()
        assert slot.slot_type == "STANDARD"
    finally:
        db.close()


def test_08_skips_reserved_slots():
    org_id, _ = _setup_parking_org("res")
    db = SessionLocal()
    try:
        std_slot = db.query(ParkingSlot).filter(ParkingSlot.organization_id == org_id, ParkingSlot.slot_type == "STANDARD").first()
        std_slot.status = "RESERVED"
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "UNREG01")
        assert slot is None
    finally:
        db.close()


def test_09_skips_out_of_service_slots():
    org_id, _ = _setup_parking_org("oos")
    db = SessionLocal()
    try:
        ev_slot = db.query(ParkingSlot).filter(ParkingSlot.organization_id == org_id, ParkingSlot.slot_type == "EV").first()
        ev_slot.status = "OUT_OF_SERVICE"
        db.add(Vehicle(organization_id=org_id, plate_number="EV02", normalized_plate="EV02", vehicle_type="EV"))
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "EV02")
        db.commit()
        assert slot is not None
        assert slot.slot_type == "STANDARD"  # Fell back to STANDARD, skipped OUT_OF_SERVICE EV
    finally:
        db.close()


def test_10_standard_vehicle_never_steals_emergency_or_vip():
    org_id, _ = _setup_parking_org("nosteal")
    db = SessionLocal()
    try:
        std_slot = db.query(ParkingSlot).filter(ParkingSlot.organization_id == org_id, ParkingSlot.slot_type == "STANDARD").first()
        std_slot.status = "OCCUPIED"
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "VIS99")
        assert slot is None
    finally:
        db.close()


def test_11_emergency_falls_back_through_priority_order():
    org_id, _ = _setup_parking_org("emgfb")
    db = SessionLocal()
    try:
        emg_slot = db.query(ParkingSlot).filter(ParkingSlot.organization_id == org_id, ParkingSlot.slot_type == "EMERGENCY").first()
        emg_slot.status = "OCCUPIED"
        db.add(Vehicle(organization_id=org_id, plate_number="EM99", normalized_plate="EM99", category="EMERGENCY"))
        db.commit()
        slot = ParkingService.allocate_slot(db, org_id, "EM99")
        db.commit()
        assert slot is not None
        assert slot.slot_type == "ACCESSIBLE"
    finally:
        db.close()


def test_12_idempotent_allocation_returns_existing_occupied_slot():
    org_id, _ = _setup_parking_org("idem")
    db = SessionLocal()
    try:
        s1 = ParkingService.allocate_slot(db, org_id, "IDEM01")
        s2 = ParkingService.allocate_slot(db, org_id, "IDEM01")
        db.commit()
        assert s1.id == s2.id
    finally:
        db.close()


def test_13_release_slot_restores_available_and_clears_plate():
    org_id, _ = _setup_parking_org("rel")
    db = SessionLocal()
    try:
        s = ParkingService.allocate_slot(db, org_id, "REL01")
        db.commit()
        res = ParkingService.release_slot(db, org_id, slot_id=s.id)
        db.commit()
        db.refresh(s)
        assert res["status"] == "RELEASED"
        assert s.status == "AVAILABLE"
        assert s.normalized_plate is None
    finally:
        db.close()


def test_14_release_calculates_duration_and_tariff_fee():
    org_id, _ = _setup_parking_org("fee")
    db = SessionLocal()
    try:
        s = ParkingService.allocate_slot(db, org_id, "FEE01")
        s.occupied_at = datetime.utcnow() - timedelta(minutes=180)
        db.commit()
        res = ParkingService.release_slot(db, org_id, plate_number="FEE01")
        db.commit()
        assert res["durationMinutes"] >= 179
        assert res["feeAmount"] > 50.0
    finally:
        db.close()


def test_15_release_within_grace_period_zero_fee():
    org_id, _ = _setup_parking_org("grace")
    db = SessionLocal()
    try:
        s = ParkingService.allocate_slot(db, org_id, "GRC01")
        s.occupied_at = datetime.utcnow() - timedelta(minutes=5)
        db.commit()
        res = ParkingService.release_slot(db, org_id, slot_id=s.id)
        db.commit()
        assert res["feeAmount"] == 0.0
    finally:
        db.close()


def test_16_release_non_occupied_returns_none():
    org_id, _ = _setup_parking_org("relnone")
    db = SessionLocal()
    try:
        assert ParkingService.release_slot(db, org_id, plate_number="MISSING99") is None
    finally:
        db.close()


def test_17_parking_stats_reflects_all_statuses_and_classes():
    org_id, _ = _setup_parking_org("stats")
    db = SessionLocal()
    try:
        slots = db.query(ParkingSlot).filter(ParkingSlot.organization_id == org_id).all()
        slots[0].status = "RESERVED"
        slots[1].status = "OUT_OF_SERVICE"
        db.commit()
        ParkingService.allocate_slot(db, org_id, "STSTATS")
        db.commit()
        stats = ParkingService.get_stats(db, org_id)
        assert stats["totalSlots"] == 6
        assert stats["occupiedSlots"] == 1
        assert stats["reservedSlots"] == 1
        assert stats["outOfServiceSlots"] == 1
        assert stats["availableSlots"] == 3
        assert stats["byClass"]["STANDARD"]["occupied"] == 1
    finally:
        db.close()


def test_18_parking_events_logged_on_assign_and_release():
    org_id, _ = _setup_parking_org("evts")
    db = SessionLocal()
    try:
        s = ParkingService.allocate_slot(db, org_id, "EVT01")
        ParkingService.release_slot(db, org_id, slot_id=s.id)
        db.commit()
        events = db.query(ParkingEvent).filter(ParkingEvent.organization_id == org_id).all()
        types = {e.event_type for e in events}
        assert {"ASSIGNMENT", "RELEASE"}.issubset(types)
    finally:
        db.close()


def test_19_preferred_slot_respected_when_available():
    org_id, area_id = _setup_parking_org("pref")
    db = SessionLocal()
    try:
        extra = ParkingSlot(
            id=f"slot_{uuid.uuid4().hex[:6]}",
            organization_id=org_id,
            parking_area_id=area_id,
            slot_number="Z-99",
            slot_type="STANDARD",
            status="AVAILABLE",
        )
        db.add(extra)
        db.commit()
        assigned = ParkingService.allocate_slot(db, org_id, "PREF01", preferred_slot_id="Z-99")
        db.commit()
        assert assigned.slot_number == "Z-99"
    finally:
        db.close()


def test_20_multi_tenant_parking_isolation():
    org_a, _ = _setup_parking_org("isoa")
    org_b, _ = _setup_parking_org("isob")
    db = SessionLocal()
    try:
        s = ParkingService.allocate_slot(db, org_a, "ISO01")
        db.commit()
        assert ParkingService.release_slot(db, org_b, slot_id=s.id) is None
        stats_b = ParkingService.get_stats(db, org_b)
        assert stats_b["occupiedSlots"] == 0
    finally:
        db.close()
