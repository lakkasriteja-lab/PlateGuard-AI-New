"""
PlateGuard AI — Database Seeding Script
Idempotently populates baseline multi-tenant organizations, users, vehicles, parking zones, tariffs, policies, and cameras.
"""

from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import logging

from database import SessionLocal, init_db, engine
from models import (
    Organization,
    User,
    Vehicle,
    AccessPolicy,
    ParkingArea,
    ParkingSlot,
    ParkingTariff,
    Camera,
    Alert,
    Notification,
    AuditEvent,
)
from utils.auth import hash_password

logger = logging.getLogger("plateguard.seed")


def seed_database(db: Session = None):
    """
    Seed initial platform entities if tables are empty.
    """
    should_close = False
    if db is None:
        init_db()
        db = SessionLocal()
        should_close = True

    try:
        # Check if already seeded
        existing_org = db.query(Organization).first()
        if existing_org:
            logger.info("Database already contains seed data. Skipping seed.")
            return

        logger.info("Seeding initial PlateGuard AI multi-tenant database...")

        # 1. ORGANIZATIONS
        org1 = Organization(
            id="org_nexus_01",
            name="Nexus Tech City & Innovation Park",
            category="IT Park / Commercial",
            subscription_plan="Campus",
            status="active",
            contact_email="security@nexus.ai",
        )
        org2 = Organization(
            id="org_apollo_02",
            name="Apollo Multi-Specialty Hospital",
            category="Hospital / Healthcare",
            subscription_plan="Pro",
            status="active",
            contact_email="dispatch@apollo.org",
        )
        db.add_all([org1, org2])
        db.flush()

        # 2. USERS
        admin_nexus = User(
            id="usr_admin_01",
            organization_id="org_nexus_01",
            name="Vikramaditya Rao",
            email="admin@nexus.ai",
            password_hash=hash_password("admin123"),
            role="admin",
            is_active=True,
        )
        operator_nexus = User(
            id="usr_oper_01",
            organization_id="org_nexus_01",
            name="Rajesh Sharma",
            email="operator@nexus.ai",
            password_hash=hash_password("operator123"),
            role="operator",
            is_active=True,
        )
        super_admin = User(
            id="usr_super_01",
            organization_id=None,
            name="System Overseer",
            email="superadmin@plateguard.ai",
            password_hash=hash_password("superadmin123"),
            role="super_admin",
            is_active=True,
        )
        admin_apollo = User(
            id="usr_apollo_01",
            organization_id="org_apollo_02",
            name="Dr. Ananya Sen",
            email="admin@apollo.org",
            password_hash=hash_password("apollo123"),
            role="admin",
            is_active=True,
        )
        db.add_all([admin_nexus, operator_nexus, super_admin, admin_apollo])
        db.flush()

        # 3. ACCESS POLICIES
        policy_nexus = AccessPolicy(
            id="pol_nexus_01",
            organization_id="org_nexus_01",
            name="Nexus Zero-Trust Perimeter Policy",
            description="Strict employee whitelist and visitor validation with blacklist lockdown.",
            allow_whitelist=True,
            allow_registered=True,
            allow_visitors=True,
            block_blacklist=True,
            block_suspended=True,
            after_hours_restriction=False,
            is_active=True,
        )
        policy_apollo = AccessPolicy(
            id="pol_apollo_02",
            organization_id="org_apollo_02",
            name="Apollo Emergency & Staff Access Policy",
            description="24/7 priority access for emergency vehicles and validated medical staff.",
            allow_whitelist=True,
            allow_registered=True,
            allow_visitors=True,
            block_blacklist=True,
            block_suspended=True,
            after_hours_restriction=False,
            is_active=True,
        )
        db.add_all([policy_nexus, policy_apollo])
        db.flush()

        # 4. VEHICLES (Nexus Fleet)
        vehicles_nexus = [
            Vehicle(
                id="veh_01",
                organization_id="org_nexus_01",
                plate_number="TS 09 AB 4821",
                normalized_plate="TS09AB4821",
                vehicle_type="CAR",
                make="Toyota",
                model="Innova Crysta",
                color="Pearl White",
                manufacturing_year=2023,
                owner_name="Dr. Suresh Varma",
                owner_phone="+91 98765 43210",
                department="Executive Board",
                category="EMPLOYEE",
                registration_status="REGISTERED",
                access_status="ACTIVE",
                classification="WHITELIST",
                notes="Board member with reserved executive bay.",
            ),
            Vehicle(
                id="veh_02",
                organization_id="org_nexus_01",
                plate_number="KA 05 EV 2024",
                normalized_plate="KA05EV2024",
                vehicle_type="EV",
                make="Tata",
                model="Nexon EV Max",
                color="Teal Blue",
                manufacturing_year=2024,
                owner_name="Karthik Ramanujan",
                owner_phone="+91 98450 11223",
                department="AI & Robotics Lab",
                category="VIP",
                registration_status="REGISTERED",
                access_status="ACTIVE",
                classification="VIP",
                notes="VIP EV charging station priority.",
            ),
            Vehicle(
                id="veh_03",
                organization_id="org_nexus_01",
                plate_number="DL 01 CZ 9999",
                normalized_plate="DL01CZ9999",
                vehicle_type="SUV",
                make="Mahindra",
                model="Scorpio-N",
                color="Stealth Black",
                manufacturing_year=2022,
                owner_name="Flagged Incident Vehicle",
                owner_phone="+91 90000 00000",
                department="External",
                category="OTHER",
                registration_status="REGISTERED",
                access_status="RESTRICTED",
                classification="BLACKLIST",
                notes="CRITICAL: Barred from premises. Immediate security intervention required.",
            ),
            Vehicle(
                id="veh_04",
                organization_id="org_nexus_01",
                plate_number="MH 12 PK 3456",
                normalized_plate="MH12PK3456",
                vehicle_type="SUV",
                make="Hyundai",
                model="Creta SX",
                color="Phantom Black",
                manufacturing_year=2023,
                owner_name="Meera Iyer",
                owner_phone="+91 91234 56789",
                department="Partner Consulting",
                category="VISITOR",
                registration_status="REGISTERED",
                access_status="ACTIVE",
                classification="VISITOR",
                notes="Consultant with standard visitor clearance.",
            ),
            Vehicle(
                id="veh_05",
                organization_id="org_nexus_01",
                plate_number="TS 08 CD 2190",
                normalized_plate="TS08CD2190",
                vehicle_type="BIKE",
                make="Royal Enfield",
                model="Hunter 350",
                color="Dapper Grey",
                manufacturing_year=2023,
                owner_name="Aditya Roy",
                owner_phone="+91 98111 22334",
                department="Product Engineering",
                category="EMPLOYEE",
                registration_status="REGISTERED",
                access_status="ACTIVE",
                classification="WHITELIST",
                notes="Two-wheeler parking zone access.",
            ),
            Vehicle(
                id="veh_06",
                organization_id="org_nexus_01",
                plate_number="KA 03 MX 7711",
                normalized_plate="KA03MX7711",
                vehicle_type="CAR",
                make="Honda",
                model="City ZX",
                color="Radiant Red",
                manufacturing_year=2021,
                owner_name="Pooja Hegde",
                owner_phone="+91 99887 76655",
                department="Human Resources",
                category="EMPLOYEE",
                registration_status="REGISTERED",
                access_status="ACTIVE",
                classification="WHITELIST",
                notes="Standard employee bay allocation.",
            ),
        ]
        db.add_all(vehicles_nexus)
        db.flush()

        # 5. PARKING AREAS & SLOTS (Nexus Tech Bay)
        area_nexus = ParkingArea(
            id="area_nx_01",
            organization_id="org_nexus_01",
            name="Ground Tech Bay & EV Hub",
            location="Building 4 Ground Level",
            total_slots=24,
            enabled=True,
        )
        db.add(area_nexus)
        db.flush()

        # Generate slots across Zone A (Bikes), Zone B (Cars), Zone C (VIP/EV)
        slots = []
        for i in range(1, 9):
            slot_id = f"A-{i:02d}"
            slots.append(
                ParkingSlot(
                    id=f"slot_nx_a{i:02d}",
                    organization_id="org_nexus_01",
                    parking_area_id="area_nx_01",
                    slot_number=slot_id,
                    floor="G",
                    zone="Zone A",
                    slot_type="STANDARD" if i > 2 else "STAFF",
                    status="AVAILABLE",
                )
            )
        for i in range(1, 11):
            slot_id = f"B-{i:02d}"
            slots.append(
                ParkingSlot(
                    id=f"slot_nx_b{i:02d}",
                    organization_id="org_nexus_01",
                    parking_area_id="area_nx_01",
                    slot_number=slot_id,
                    floor="G",
                    zone="Zone B",
                    slot_type="STANDARD" if i > 2 else "STAFF",
                    status="AVAILABLE",
                )
            )
        for i in range(1, 7):
            slot_id = f"C-{i:02d}"
            slots.append(
                ParkingSlot(
                    id=f"slot_nx_c{i:02d}",
                    organization_id="org_nexus_01",
                    parking_area_id="area_nx_01",
                    slot_number=slot_id,
                    floor="G",
                    zone="Zone C",
                    slot_type="EV" if i <= 3 else "VIP",
                    status="AVAILABLE",
                )
            )
        db.add_all(slots)
        db.flush()

        # 6. PARKING TARIFFS
        tariffs = [
            ParkingTariff(id="tar_car_nx", organization_id="org_nexus_01", vehicle_type="CAR", base_hours=2, base_fee=40.0, hourly_rate=20.0, grace_period_mins=15),
            ParkingTariff(id="tar_bike_nx", organization_id="org_nexus_01", vehicle_type="BIKE", base_hours=2, base_fee=20.0, hourly_rate=10.0, grace_period_mins=15),
            ParkingTariff(id="tar_suv_nx", organization_id="org_nexus_01", vehicle_type="SUV", base_hours=2, base_fee=50.0, hourly_rate=25.0, grace_period_mins=15),
            ParkingTariff(id="tar_ev_nx", organization_id="org_nexus_01", vehicle_type="EV", base_hours=2, base_fee=30.0, hourly_rate=15.0, grace_period_mins=20),
        ]
        db.add_all(tariffs)
        db.flush()

        # 7. CAMERAS
        cameras = [
            Camera(
                id="CAM-NX-01",
                organization_id="org_nexus_01",
                name="North Gate Primary ANPR Ingress",
                location="Main Entrance North",
                gate_id="GATE-ALPHA",
                lane="Lane 1",
                direction="IN",
                camera_type="ENTRY",
                source_type="SIMULATED",
                stream_url="rtsp://edge.nexus.internal:8554/live/north-gate-in",
                status="ONLINE",
                target_inference_fps=3,
                display_fps=30,
            ),
            Camera(
                id="CAM-NX-02",
                organization_id="org_nexus_01",
                name="North Gate Primary ANPR Egress",
                location="Main Entrance North Exit",
                gate_id="GATE-ALPHA",
                lane="Lane 2",
                direction="OUT",
                camera_type="EXIT",
                source_type="SIMULATED",
                stream_url="rtsp://edge.nexus.internal:8554/live/north-gate-out",
                status="ONLINE",
                target_inference_fps=3,
                display_fps=30,
            ),
            Camera(
                id="CAM-NX-03",
                organization_id="org_nexus_01",
                name="South VIP / EV Gate Ingress",
                location="South Perimeter VIP Lane",
                gate_id="GATE-BRAVO",
                lane="Lane 1",
                direction="IN",
                camera_type="ENTRY",
                source_type="SIMULATED",
                stream_url="rtsp://edge.nexus.internal:8554/live/south-vip-in",
                status="ONLINE",
                target_inference_fps=3,
                display_fps=30,
            ),
            Camera(
                id="CAM-AP-01",
                organization_id="org_apollo_02",
                name="Emergency Bay Ambulance ANPR",
                location="Emergency Trauma Ward Ingress",
                gate_id="EMERGENCY-GATE",
                lane="Lane 1",
                direction="IN",
                camera_type="ENTRY",
                source_type="SIMULATED",
                stream_url="rtsp://edge.apollo.internal:8554/live/trauma-anpr",
                status="ONLINE",
                target_inference_fps=5,
                display_fps=30,
            ),
        ]
        db.add_all(cameras)
        db.flush()

        # 8. AUDIT EVENTS
        audit_seed = [
            AuditEvent(
                id="aud_01",
                organization_id="org_nexus_01",
                action="SYSTEM_INITIALIZED",
                category="PLATFORM",
                details="PlateGuard AI Enterprise Backend successfully initialized and database seeded.",
                operator_id="system",
                operator_name="PlateGuard Kernel",
            ),
            AuditEvent(
                id="aud_02",
                organization_id="org_nexus_01",
                action="POLICY_APPLIED",
                category="ACCESS_CONTROL",
                details="Activated default zero-trust barrier security policy.",
                operator_id="usr_admin_01",
                operator_name="Vikramaditya Rao",
            ),
        ]
        db.add_all(audit_seed)
        db.commit()
        logger.info("Database seeding completed successfully!")

    except Exception as e:
        db.rollback()
        logger.error(f"Error seeding database: {str(e)}")
        raise
    finally:
        if should_close:
            db.close()


if __name__ == "__main__":
    seed_database()
