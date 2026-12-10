"""
PlateGuard AI — Isolated Evaluation Dataset Seeder
Creates a tagged multi-organization evaluation dataset in PostgreSQL for
reproducible IEEE benchmark and scenario trials without affecting genuine records.
"""

import uuid
from sqlalchemy.orm import Session

from models import (
    AccessPolicy,
    Camera,
    Organization,
    ParkingArea,
    ParkingSlot,
    ParkingTariff,
    User,
    Vehicle,
)
from services.entry_exit_service import EntryExitService
from services.parking_service import PRIORITY_ORDER
from utils.auth import hash_password


def seed_evaluation_dataset(db: Session, eval_run_id: str) -> dict:
    """
    Seeds two isolated evaluation organizations tagged with eval_run_id:
    - {eval_run_id}_org_alpha (primary multi-class benchmark org)
    - {eval_run_id}_org_beta  (secondary tenant isolation verification org)
    """
    org_alpha_id = f"{eval_run_id}_org_alpha"
    org_beta_id = f"{eval_run_id}_org_beta"

    org_alpha = Organization(
        id=org_alpha_id,
        name=f"Eval Campus Alpha ({eval_run_id})",
        category="Campus",
        subscription_plan="Campus",
        status="active",
        contact_email=f"{org_alpha_id}@eval.local",
    )
    org_beta = Organization(
        id=org_beta_id,
        name=f"Eval Hospital Beta ({eval_run_id})",
        category="Hospital",
        subscription_plan="Pro",
        status="active",
        contact_email=f"{org_beta_id}@eval.local",
    )
    db.add_all([org_alpha, org_beta])
    db.flush()

    admin_alpha = User(
        id=f"usr_{uuid.uuid4().hex[:10]}",
        organization_id=org_alpha_id,
        name="Eval Admin Alpha",
        email=f"{org_alpha_id}@eval.local",
        password_hash=hash_password("EvalPass_2026!"),
        role="admin",
        is_active=True,
    )
    admin_beta = User(
        id=f"usr_{uuid.uuid4().hex[:10]}",
        organization_id=org_beta_id,
        name="Eval Admin Beta",
        email=f"{org_beta_id}@eval.local",
        password_hash=hash_password("EvalPass_2026!"),
        role="admin",
        is_active=True,
    )
    db.add_all([admin_alpha, admin_beta])
    db.flush()

    db.add_all([
        AccessPolicy(
            organization_id=org_alpha_id,
            name=f"Eval Zero-Trust Policy ({eval_run_id})",
            allow_whitelist=True,
            allow_registered=True,
            allow_visitors=False,
            block_blacklist=True,
            block_suspended=True,
            repeated_denial_threshold=3,
            repeated_denial_window_minutes=30,
            is_active=True,
        ),
        AccessPolicy(
            organization_id=org_beta_id,
            name=f"Eval Beta Policy ({eval_run_id})",
            allow_whitelist=True,
            allow_registered=True,
            allow_visitors=False,
            block_blacklist=True,
            block_suspended=True,
            is_active=True,
        ),
    ])

    # Diverse vehicle classes & statuses in Alpha + overlapping plate in Beta
    alpha_vehicles = [
        Vehicle(
            organization_id=org_alpha_id,
            plate_number="TS 09 AB 4821",
            normalized_plate="TS09AB4821",
            vehicle_type="CAR",
            make="Toyota",
            model="Innova",
            owner_name="Eval Staff Alpha",
            category="EMPLOYEE",
            classification="WHITELIST",
            access_status="ACTIVE",
        ),
        Vehicle(
            organization_id=org_alpha_id,
            plate_number="KA 05 EV 2024",
            normalized_plate="KA05EV2024",
            vehicle_type="EV",
            make="Tata",
            model="Nexon EV",
            owner_name="Eval VIP EV",
            category="VIP",
            classification="VIP",
            access_status="ACTIVE",
        ),
        Vehicle(
            organization_id=org_alpha_id,
            plate_number="TS 08 EM 9111",
            normalized_plate="TS08EM9111",
            vehicle_type="TRUCK",
            make="Force",
            model="Responder",
            owner_name="Eval Emergency",
            category="EMERGENCY",
            classification="VIP",
            access_status="ACTIVE",
        ),
        Vehicle(
            organization_id=org_alpha_id,
            plate_number="MH 12 PK 3456",
            normalized_plate="MH12PK3456",
            vehicle_type="SUV",
            make="Hyundai",
            model="Creta",
            owner_name="Eval Accessible",
            category="ACCESSIBLE",
            classification="WHITELIST",
            access_status="ACTIVE",
        ),
        Vehicle(
            organization_id=org_alpha_id,
            plate_number="AP 28 TX 1122",
            normalized_plate="AP28TX1122",
            vehicle_type="CAR",
            make="Honda",
            model="City",
            owner_name="Eval Suspended",
            category="EMPLOYEE",
            classification="WHITELIST",
            access_status="SUSPENDED",
        ),
        Vehicle(
            organization_id=org_alpha_id,
            plate_number="DL 01 CZ 9999",
            normalized_plate="DL01CZ9999",
            vehicle_type="SUV",
            make="Mahindra",
            model="Scorpio",
            owner_name="Eval Watchlist",
            category="OTHER",
            classification="WATCHLIST",
            access_status="WATCHLIST",
        ),
    ]
    beta_vehicle = Vehicle(
        organization_id=org_beta_id,
        plate_number="TS 09 AB 4821",
        normalized_plate="TS09AB4821",
        vehicle_type="SUV",
        make="Tata",
        model="Harrier",
        owner_name="Beta Isolated Owner",
        category="EMPLOYEE",
        classification="WHITELIST",
        access_status="ACTIVE",
    )
    db.add_all(alpha_vehicles + [beta_vehicle])
    db.flush()

    # Parking areas & slots covering all 6 priorities + RESERVED + OUT_OF_SERVICE
    area = ParkingArea(
        id=f"area_{uuid.uuid4().hex[:8]}",
        organization_id=org_alpha_id,
        name=f"Eval Multi-Class Deck ({eval_run_id})",
        location="Main Gate",
        total_slots=14,
        enabled=True,
    )
    db.add(area)
    db.flush()

    for idx, stype in enumerate(PRIORITY_ORDER, start=1):
        for copy in (1, 2):
            db.add(
                ParkingSlot(
                    id=f"slot_{uuid.uuid4().hex[:8]}",
                    organization_id=org_alpha_id,
                    parking_area_id=area.id,
                    slot_number=f"{stype[:3]}-{idx}{copy}",
                    floor="G",
                    zone="Zone A",
                    slot_type=stype,
                    status="AVAILABLE",
                )
            )
    db.add_all([
        ParkingSlot(
            id=f"slot_{uuid.uuid4().hex[:8]}",
            organization_id=org_alpha_id,
            parking_area_id=area.id,
            slot_number="RES-01",
            slot_type="STANDARD",
            status="RESERVED",
        ),
        ParkingSlot(
            id=f"slot_{uuid.uuid4().hex[:8]}",
            organization_id=org_alpha_id,
            parking_area_id=area.id,
            slot_number="OOS-01",
            slot_type="STANDARD",
            status="OUT_OF_SERVICE",
        ),
    ])

    db.add(
        ParkingTariff(
            organization_id=org_alpha_id,
            vehicle_type="CAR",
            base_hours=2,
            base_fee=40.0,
            hourly_rate=20.0,
            grace_period_mins=15,
        )
    )

    # Cameras across different health states
    db.add_all([
        Camera(
            id=f"CAM-{uuid.uuid4().hex[:6]}",
            organization_id=org_alpha_id,
            name="Eval Main Ingress",
            gate_id="MAIN_GATE",
            lane="Lane 1",
            direction="IN",
            source_type="SIMULATED",
            stream_url="software://eval-main-in",
            status="ONLINE",
            target_inference_fps=3,
            queue_capacity=10,
            avg_latency_ms=34.0,
        ),
        Camera(
            id=f"CAM-{uuid.uuid4().hex[:6]}",
            organization_id=org_alpha_id,
            name="Eval Main Egress",
            gate_id="EXIT_GATE",
            lane="Lane 2",
            direction="OUT",
            source_type="SIMULATED",
            stream_url="software://eval-main-out",
            status="DEGRADED",
            degraded_reason="Simulated high latency check",
            target_inference_fps=3,
            queue_capacity=10,
            avg_latency_ms=850.0,
        ),
        Camera(
            id=f"CAM-{uuid.uuid4().hex[:6]}",
            organization_id=org_alpha_id,
            name="Eval Standby Cam",
            gate_id="SERVICE_GATE",
            lane="Dock 1",
            direction="IN",
            source_type="SIMULATED",
            stream_url="software://eval-standby",
            enabled=False,
            status="STOPPED",
            target_inference_fps=3,
            queue_capacity=10,
        ),
    ])
    db.commit()

    # Seed active entries and denial alerts for realistic roster/alert query telemetry
    EntryExitService.record_entry(db, org_alpha_id, "TS 09 AB 4821", gate_id="MAIN_GATE")
    EntryExitService.record_entry(db, org_alpha_id, "KA 05 EV 2024", gate_id="MAIN_GATE")
    EntryExitService.record_entry(db, org_alpha_id, "DL 01 CZ 9999", gate_id="MAIN_GATE")  # Watchlist denial + alert
    EntryExitService.record_entry(db, org_alpha_id, "UN 00 KN 0001", gate_id="MAIN_GATE")  # Unknown denial + alert

    return {
        "eval_run_id": eval_run_id,
        "org_alpha_id": org_alpha_id,
        "org_beta_id": org_beta_id,
        "admin_alpha_email": admin_alpha.email,
        "admin_alpha_password": "EvalPass_2026!",
        "admin_beta_email": admin_beta.email,
        "admin_beta_password": "EvalPass_2026!",
        "area_id": area.id,
    }
