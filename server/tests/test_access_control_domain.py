"""
PlateGuard AI — Access Control Domain Test Suite (9 Tests)
Verifies the 12-step IEEE Access Decision Engine, alert rules, duplicate alert merging,
audit records, and multi-tenant isolation.
"""

from datetime import datetime
import uuid
import pytest
from fastapi.testclient import TestClient

from main import app
from database import SessionLocal
from models import AccessEvent, Alert, AuditEvent, Organization, User, Vehicle, VehiclePresence
from services.access_engine import AccessDecisionEngine
from services.security_service import SecurityAlertService
from utils.auth import hash_password

client = TestClient(app)


def _create_isolated_org(prefix: str = "acc"):
    db = SessionLocal()
    org_id = f"org_{prefix}_{uuid.uuid4().hex[:6]}"
    org = Organization(id=org_id, name=f"Org {org_id}", status="active")
    db.add(org)
    user = User(
        id=f"usr_{uuid.uuid4().hex[:8]}",
        organization_id=org_id,
        name="Access Tester",
        email=f"{org_id}@test.local",
        password_hash=hash_password("pass123"),
        role="admin",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.close()
    return org_id


def test_01_plate_normalization_and_org_scoped_lookup():
    org_a = _create_isolated_org("norma")
    org_b = _create_isolated_org("normb")
    db = SessionLocal()
    try:
        db.add(
            Vehicle(
                organization_id=org_a,
                plate_number="TS 09 AB 4821",
                normalized_plate="TS09AB4821",
                category="EMPLOYEE",
                classification="WHITELIST",
                access_status="ACTIVE",
            )
        )
        db.commit()

        ev_a = AccessDecisionEngine.evaluate(db, org_a, "ts-09-ab-4821")
        ev_b = AccessDecisionEngine.evaluate(db, org_b, "TS 09 AB 4821")
        db.commit()
        assert ev_a.decision == "ALLOW"
        assert ev_a.normalized_plate == "TS09AB4821"
        assert ev_b.decision == "DENY"
        assert ev_b.reason_code == "UNKNOWN_VEHICLE"
    finally:
        db.close()


def test_02_unknown_vehicle_denied_and_alert_created():
    org_id = _create_isolated_org("unk")
    db = SessionLocal()
    try:
        ev = AccessDecisionEngine.evaluate(db, org_id, "XX 99 ZZ 0001")
        db.commit()
        assert ev.decision == "DENY"
        assert ev.reason_code == "UNKNOWN_VEHICLE"
        alert = db.query(Alert).filter(Alert.organization_id == org_id, Alert.event_type == "UNKNOWN_VEHICLE").first()
        assert alert is not None
        assert alert.status == "NEW"
        assert alert.normalized_plate == "XX99ZZ0001"
    finally:
        db.close()


def test_03_suspended_vehicle_denied_and_alert_created():
    org_id = _create_isolated_org("susp")
    db = SessionLocal()
    try:
        db.add(
            Vehicle(
                organization_id=org_id,
                plate_number="MH 04 SU 1111",
                normalized_plate="MH04SU1111",
                access_status="SUSPENDED",
                classification="WHITELIST",
            )
        )
        db.commit()
        ev = AccessDecisionEngine.evaluate(db, org_id, "MH 04 SU 1111")
        db.commit()
        assert ev.decision == "DENY"
        assert ev.reason_code == "SUSPENDED_VEHICLE"
        alert = db.query(Alert).filter(Alert.organization_id == org_id, Alert.event_type == "SUSPENDED_VEHICLE").first()
        assert alert is not None
        assert alert.severity == "HIGH"
    finally:
        db.close()


def test_04_watchlist_and_blacklist_vehicle_denied():
    org_id = _create_isolated_org("watch")
    db = SessionLocal()
    try:
        db.add(
            Vehicle(
                organization_id=org_id,
                plate_number="DL 01 WL 9999",
                normalized_plate="DL01WL9999",
                access_status="WATCHLIST",
                classification="WATCHLIST",
            )
        )
        db.commit()
        ev = AccessDecisionEngine.evaluate(db, org_id, "DL 01 WL 9999")
        db.commit()
        assert ev.decision == "DENY"
        assert ev.reason_code == "WATCHLIST_VEHICLE"
        alert = db.query(Alert).filter(Alert.organization_id == org_id, Alert.event_type == "WATCHLIST_VEHICLE").first()
        assert alert is not None
        assert alert.severity == "CRITICAL"
    finally:
        db.close()


def test_05_organization_policy_blocks_visitors_when_disabled():
    org_id = _create_isolated_org("pol")
    db = SessionLocal()
    try:
        pol = AccessDecisionEngine.get_or_create_policy(db, org_id)
        pol.allow_visitors = False
        db.add(
            Vehicle(
                organization_id=org_id,
                plate_number="KA 01 VS 2222",
                normalized_plate="KA01VS2222",
                category="VISITOR",
                classification="VISITOR",
                access_status="ACTIVE",
            )
        )
        db.commit()
        ev = AccessDecisionEngine.evaluate(db, org_id, "KA 01 VS 2222")
        db.commit()
        assert ev.decision == "DENY"
        assert ev.reason_code == "VISITORS_NOT_PERMITTED"
    finally:
        db.close()


def test_06_gate_and_camera_context_enforcement():
    org_id = _create_isolated_org("gate")
    other_org = _create_isolated_org("other")
    db = SessionLocal()
    try:
        pol = AccessDecisionEngine.get_or_create_policy(db, org_id)
        pol.allowed_gates = ["MAIN_GATE"]
        db.add(
            Vehicle(
                organization_id=org_id,
                plate_number="TS 07 GT 3333",
                normalized_plate="TS07GT3333",
                category="EMPLOYEE",
                classification="WHITELIST",
                access_status="ACTIVE",
            )
        )
        db.commit()

        ev_denied_gate = AccessDecisionEngine.evaluate(db, org_id, "TS07GT3333", gate_id="SERVICE_GATE")
        ev_bad_cam = AccessDecisionEngine.evaluate(
            db, org_id, "TS07GT3333", gate_id="MAIN_GATE", camera_id=f"CAM_FOREIGN_{other_org}"
        )
        db.commit()
        assert ev_denied_gate.decision == "DENY"
        assert ev_denied_gate.reason_code == "GATE_RESTRICTED"
        assert ev_bad_cam.decision == "DENY"
        assert ev_bad_cam.reason_code == "INVALID_CAMERA_CONTEXT"
    finally:
        db.close()


def test_07_after_hours_time_restriction_evaluated():
    org_id = _create_isolated_org("hours")
    db = SessionLocal()
    try:
        pol = AccessDecisionEngine.get_or_create_policy(db, org_id)
        pol.after_hours_restriction = True
        pol.start_hour = 8
        pol.end_hour = 18
        db.add(
            Vehicle(
                organization_id=org_id,
                plate_number="AP 09 HR 4444",
                normalized_plate="AP09HR4444",
                category="EMPLOYEE",
                classification="WHITELIST",
                access_status="ACTIVE",
            )
        )
        db.commit()

        late_night = datetime(2026, 12, 8, 23, 15, 0)
        daytime = datetime(2026, 12, 8, 11, 0, 0)
        ev_night = AccessDecisionEngine.evaluate(db, org_id, "AP09HR4444", evaluation_time=late_night)
        ev_day = AccessDecisionEngine.evaluate(db, org_id, "AP09HR4444", evaluation_time=daytime)
        db.commit()
        assert ev_night.decision == "DENY"
        assert ev_night.reason_code == "AFTER_HOURS_RESTRICTION"
        assert ev_day.decision == "ALLOW"
    finally:
        db.close()


def test_08_repeated_denials_trigger_alert_and_merge_duplicates():
    org_id = _create_isolated_org("rep")
    db = SessionLocal()
    try:
        pol = AccessDecisionEngine.get_or_create_policy(db, org_id)
        pol.repeated_denial_threshold = 3
        pol.repeated_denial_window_minutes = 30
        db.commit()

        for _ in range(3):
            AccessDecisionEngine.evaluate(db, org_id, "UP 16 RP 5555")
        db.commit()

        rep_alerts = (
            db.query(Alert)
            .filter(
                Alert.organization_id == org_id,
                Alert.event_type == "REPEATED_ACCESS_DENIAL",
                Alert.normalized_plate == "UP16RP5555",
            )
            .all()
        )
        unk_alerts = (
            db.query(Alert)
            .filter(
                Alert.organization_id == org_id,
                Alert.event_type == "UNKNOWN_VEHICLE",
                Alert.normalized_plate == "UP16RP5555",
            )
            .all()
        )
        assert len(rep_alerts) == 1
        assert len(unk_alerts) == 1  # Duplicate open alerts merged!
        assert unk_alerts[0].occurrence_count == 3
    finally:
        db.close()


def test_09_every_decision_writes_audit_and_deny_preserves_presence():
    org_id = _create_isolated_org("aud")
    db = SessionLocal()
    try:
        AccessDecisionEngine.evaluate(db, org_id, "DL 09 AU 6666")
        db.commit()

        audits = db.query(AuditEvent).filter(AuditEvent.organization_id == org_id).all()
        presences = db.query(VehiclePresence).filter(VehiclePresence.organization_id == org_id).all()
        assert len(audits) >= 1
        assert any(a.action == "ACCESS_DENY" for a in audits)
        assert len(presences) == 0
    finally:
        db.close()
