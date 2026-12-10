r"""
PlateGuard AI — Clearly Labeled [DEMO] Judging Dataset Seeder

Creates an isolated, clearly labeled judging sandbox organization (`org_demo_judging`)
in PostgreSQL exercising all required demonstration scenarios through the real
backend domain services without altering any genuine organization or user records.

Usage:
    .\.venv\Scripts\python.exe server/scripts/seed_judging_demo.py
"""

import sys
from datetime import datetime, timedelta
from pathlib import Path
from sqlalchemy import text

REPO_ROOT = Path(__file__).resolve().parents[2]
SERVER_DIR = REPO_ROOT / "server"
if str(SERVER_DIR) not in sys.path:
    sys.path.insert(0, str(SERVER_DIR))
if str(SERVER_DIR / "scripts") not in sys.path:
    sys.path.insert(0, str(SERVER_DIR / "scripts"))

from cleanup_demo_data import (  # noqa: E402
    ORG_SCOPED_TABLES_IN_DELETE_ORDER,
    create_backup,
    get_postgres_url,
)
from config import settings  # noqa: E402
from database import SessionLocal, engine, init_db  # noqa: E402
from models import (  # noqa: E402
    AccessPolicy,
    Camera,
    EntryExitEvent,
    Organization,
    ParkingArea,
    ParkingSlot,
    ParkingTariff,
    User,
    Vehicle,
    VehiclePresence,
)
from services.access_engine import AccessDecisionEngine  # noqa: E402
from services.entry_exit_service import EntryExitService  # noqa: E402
from utils.auth import hash_password  # noqa: E402

DEMO_ORG_ID = "org_demo_judging"


def reset_judging_demo_org(db):
    """Idempotently clean ONLY `org_demo_judging` in strict FK child->parent order."""
    for table in ORG_SCOPED_TABLES_IN_DELETE_ORDER:
        db.execute(text(f"DELETE FROM {table} WHERE organization_id = :oid"), {"oid": DEMO_ORG_ID})
    db.execute(text("DELETE FROM users WHERE organization_id = :oid"), {"oid": DEMO_ORG_ID})
    db.execute(text("DELETE FROM organizations WHERE id = :oid"), {"oid": DEMO_ORG_ID})
    db.commit()


def seed_judging_demo():
    init_db()
    bak_info = create_backup(engine, get_postgres_url(), REPO_ROOT / "database-backups")
    print(f"[Backup] SQL : {bak_info.get('sql_backup')}")
    print(f"[Backup] JSON: {bak_info.get('json_backup')}")

    db = SessionLocal()
    try:
        reset_judging_demo_org(db)

        # 1. Dedicated clearly labeled DEMO organization + users
        demo_org = Organization(
            id=DEMO_ORG_ID,
            name="[DEMO] Vardhaman Judging Sandbox",
            category="Campus",
            subscription_plan="Campus",
            status="active",
            contact_email="demo.admin@plateguard.local",
            notification_email="demo.soc@plateguard.local",
            timezone="Asia/Kolkata",
        )
        db.add(demo_org)
        db.flush()

        demo_admin = User(
            id="usr_demo_admin_01",
            organization_id=DEMO_ORG_ID,
            name="[DEMO] Judging Admin",
            email="demo.admin@plateguard.local",
            password_hash=hash_password("DemoJudge_2026!"),
            role="admin",
            is_active=True,
        )
        demo_operator = User(
            id="usr_demo_op_01",
            organization_id=DEMO_ORG_ID,
            name="[DEMO] Gate Operator",
            email="demo.operator@plateguard.local",
            password_hash=hash_password("DemoOperator_2026!"),
            role="operator",
            is_active=True,
        )
        db.add_all([demo_admin, demo_operator])
        db.flush()

        # 2. Organization Zero-Trust Access Policy
        policy = AccessPolicy(
            organization_id=DEMO_ORG_ID,
            name="[DEMO] Campus Zero-Trust Gate Policy",
            allow_whitelist=True,
            allow_registered=True,
            allow_visitors=False,
            after_hours_restriction=False,
            repeated_denial_threshold=3,
            repeated_denial_window_minutes=30,
            require_registered_vehicle=True,
            is_active=True,
        )
        db.add(policy)

        # 3. Tariffs & Priority Parking Infrastructure
        db.add_all([
            ParkingTariff(organization_id=DEMO_ORG_ID, vehicle_type="CAR", base_hours=2, base_fee=40.0, hourly_rate=20.0, grace_period_mins=15),
            ParkingTariff(organization_id=DEMO_ORG_ID, vehicle_type="EV", base_hours=2, base_fee=20.0, hourly_rate=10.0, grace_period_mins=30),
            ParkingTariff(organization_id=DEMO_ORG_ID, vehicle_type="SUV", base_hours=2, base_fee=50.0, hourly_rate=25.0, grace_period_mins=15),
        ])
        area = ParkingArea(
            organization_id=DEMO_ORG_ID,
            name="[DEMO] Main Academic Block Lot",
            location="North Gate Terminal",
            total_slots=8,
            enabled=True,
        )
        db.add(area)
        db.flush()

        slots = [
            ParkingSlot(organization_id=DEMO_ORG_ID, parking_area_id=area.id, slot_number="D-EMG-01", floor="G", zone="Priority", slot_type="EMERGENCY", status="AVAILABLE"),
            ParkingSlot(organization_id=DEMO_ORG_ID, parking_area_id=area.id, slot_number="D-ACC-01", floor="G", zone="Priority", slot_type="ACCESSIBLE", status="AVAILABLE"),
            ParkingSlot(organization_id=DEMO_ORG_ID, parking_area_id=area.id, slot_number="D-EV-01", floor="G", zone="EV Zone", slot_type="EV", status="AVAILABLE"),
            ParkingSlot(organization_id=DEMO_ORG_ID, parking_area_id=area.id, slot_number="D-VIP-01", floor="G", zone="VIP Zone", slot_type="VIP", status="AVAILABLE"),
            ParkingSlot(organization_id=DEMO_ORG_ID, parking_area_id=area.id, slot_number="D-STF-01", floor="1", zone="Staff", slot_type="STAFF", status="AVAILABLE"),
            ParkingSlot(organization_id=DEMO_ORG_ID, parking_area_id=area.id, slot_number="D-STD-01", floor="1", zone="General", slot_type="STANDARD", status="AVAILABLE"),
            ParkingSlot(organization_id=DEMO_ORG_ID, parking_area_id=area.id, slot_number="D-RES-01", floor="G", zone="Reserved", slot_type="VIP", status="RESERVED", notes="[DEMO] Dean Reserved Bay"),
            ParkingSlot(organization_id=DEMO_ORG_ID, parking_area_id=area.id, slot_number="D-OOS-01", floor="1", zone="Maintenance", slot_type="STANDARD", status="OUT_OF_SERVICE", notes="[DEMO] Sensor Maintenance"),
        ]
        db.add_all(slots)

        # 4. Software-Mode Demo Cameras
        cam_in = Camera(
            organization_id=DEMO_ORG_ID,
            name="[DEMO] Main Gate Inbound ANPR",
            location="North Terminal Entry",
            gate_id="MAIN_GATE",
            lane="Lane 1",
            direction="IN",
            camera_type="ENTRY",
            source_type="SIMULATED",
            stream_url="sim://demo-north-entry",
            status="ONLINE",
            enabled=True,
            inference_enabled=True,
            target_inference_fps=3,
            queue_capacity=10,
            avg_latency_ms=42.5,
            total_frames_received=120,
            total_frames_processed=118,
            total_recognitions=6,
            last_frame_at=datetime.utcnow(),
        )
        cam_out = Camera(
            organization_id=DEMO_ORG_ID,
            name="[DEMO] South Gate Outbound ANPR",
            location="South Terminal Exit",
            gate_id="EXIT_GATE",
            lane="Lane 2",
            direction="OUT",
            camera_type="EXIT",
            source_type="SIMULATED",
            stream_url="sim://demo-south-exit",
            status="ONLINE",
            enabled=True,
            inference_enabled=True,
            target_inference_fps=3,
            queue_capacity=10,
            avg_latency_ms=39.1,
            total_frames_received=84,
            total_frames_processed=84,
            total_recognitions=3,
            last_frame_at=datetime.utcnow(),
        )
        db.add_all([cam_in, cam_out])
        db.flush()

        # 5. Vehicles covering all judging scenarios
        veh_ev = Vehicle(
            organization_id=DEMO_ORG_ID,
            plate_number="AP 28 TX 1122",
            normalized_plate="AP28TX1122",
            vehicle_type="EV",
            category="VIP",
            classification="WHITELIST",
            access_status="ACTIVE",
            registration_status="ACTIVE",
            owner_name="[DEMO] Faculty EV Sedan",
            department="CSE Research",
            notes="[DEMO] Active entry + EV slot allocation scenario",
        )
        veh_vip = Vehicle(
            organization_id=DEMO_ORG_ID,
            plate_number="TS 09 VIP 0007",
            normalized_plate="TS09VIP0007",
            vehicle_type="SUV",
            category="VIP",
            classification="WHITELIST",
            access_status="ACTIVE",
            registration_status="ACTIVE",
            owner_name="[DEMO] Principal SUV",
            department="Administration",
            notes="[DEMO] Completed entry -> exit -> released VIP slot scenario",
        )
        veh_susp = Vehicle(
            organization_id=DEMO_ORG_ID,
            plate_number="KA 05 SP 4001",
            normalized_plate="KA05SP4001",
            vehicle_type="CAR",
            category="Staff",
            classification="STAFF",
            access_status="SUSPENDED",
            registration_status="ACTIVE",
            owner_name="[DEMO] Suspended Pass",
            department="Operations",
            notes="[DEMO] Suspended vehicle denial scenario",
        )
        veh_wl = Vehicle(
            organization_id=DEMO_ORG_ID,
            plate_number="DL 01 WL 9999",
            normalized_plate="DL01WL9999",
            vehicle_type="CAR",
            category="Staff",
            classification="WATCHLIST",
            access_status="ACTIVE",
            registration_status="ACTIVE",
            owner_name="[DEMO] Watchlist Flagged",
            department="Security Watchlist",
            notes="[DEMO] Security watchlist denial + critical alert scenario",
        )
        veh_vis = Vehicle(
            organization_id=DEMO_ORG_ID,
            plate_number="MH 12 VS 2026",
            normalized_plate="MH12VS2026",
            vehicle_type="CAR",
            category="Visitor",
            classification="VISITOR",
            access_status="ACTIVE",
            registration_status="ACTIVE",
            owner_name="[DEMO] Unapproved Visitor",
            department="Guest",
            notes="[DEMO] Policy rejection when allow_visitors=False",
        )
        db.add_all([veh_ev, veh_vip, veh_susp, veh_wl, veh_vis])
        db.commit()

        # 6. Execute real workflows to create genuine correlated state:
        # Scenario A: Completed Entry -> Exit -> Dwell -> Released Parking Slot (TS 09 VIP 0007)
        ev_vip_in, _ = EntryExitService.record_entry(
            db=db,
            organization_id=DEMO_ORG_ID,
            plate_number="TS 09 VIP 0007",
            gate_id="MAIN_GATE",
            gate_name=cam_in.location,
            lane=cam_in.lane,
            camera_id=cam_in.id,
            ocr_confidence=97.2,
            operator_id=demo_admin.id,
            operator_name=demo_admin.name,
        )
        # Adjust entry timestamp 25 mins back so exit produces realistic dwell time
        past_ts = datetime.utcnow() - timedelta(minutes=25)
        pres_vip = (
            db.query(VehiclePresence)
            .filter(VehiclePresence.organization_id == DEMO_ORG_ID, VehiclePresence.normalized_plate == "TS09VIP0007")
            .first()
        )
        if pres_vip:
            pres_vip.entry_timestamp = past_ts
            if pres_vip.allocated_slot_id:
                slot_vip = db.query(ParkingSlot).filter(ParkingSlot.id == pres_vip.allocated_slot_id).first()
                if slot_vip:
                    slot_vip.occupied_at = past_ts
        ev_vip_in.timestamp = past_ts
        db.commit()

        EntryExitService.record_exit(
            db=db,
            organization_id=DEMO_ORG_ID,
            plate_number="TS 09 VIP 0007",
            gate_id="EXIT_GATE",
            gate_name=cam_out.location,
            lane=cam_out.lane,
            camera_id=cam_out.id,
            ocr_confidence=96.5,
            operator_id=demo_operator.id,
            operator_name=demo_operator.name,
        )

        # Scenario B: Currently Active Authorized EV Entry + Allocated Bay D-EV-01 (AP 28 TX 1122)
        EntryExitService.record_entry(
            db=db,
            organization_id=DEMO_ORG_ID,
            plate_number="AP 28 TX 1122",
            gate_id="MAIN_GATE",
            gate_name=cam_in.location,
            lane=cam_in.lane,
            camera_id=cam_in.id,
            ocr_confidence=98.4,
            operator_id=demo_operator.id,
            operator_name=demo_operator.name,
        )

        # Scenario C: Suspended, Watchlist, Policy Rejection, and Unknown Repeated Denials
        for plate in ("KA 05 SP 4001", "DL 01 WL 9999", "MH 12 VS 2026", "XX 00 UK 7777", "XX 00 UK 7777", "XX 00 UK 7777"):
            AccessDecisionEngine.evaluate(
                db=db,
                organization_id=DEMO_ORG_ID,
                plate_number=plate,
                gate_id="MAIN_GATE",
                gate_lane="Lane 1",
                camera_id=cam_in.id,
                ocr_confidence=92.0,
                operator_id=demo_operator.id,
                operator_name=demo_operator.name,
            )
        db.commit()

        print("[Demo Seeder] Seeded isolated [DEMO] judging dataset in organization 'org_demo_judging':")
        print("  - Admin login   : demo.admin@plateguard.local / DemoJudge_2026!")
        print("  - Operator login: demo.operator@plateguard.local / DemoOperator_2026!")
        print("  - Active Inside : AP 28 TX 1122 (slot D-EV-01 allocated)")
        print("  - Exited & Free : TS 09 VIP 0007 (slot D-VIP-01 allocated & released)")
        print("  - Denials       : KA 05 SP 4001 (SUSPENDED), DL 01 WL 9999 (WATCHLIST), MH 12 VS 2026 (POLICY VISITOR), XX 00 UK 7777 (UNKNOWN x3 -> REPEATED_ACCESS_DENIAL)")
    finally:
        db.close()


if __name__ == "__main__":
    seed_judging_demo()
