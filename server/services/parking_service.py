"""
PlateGuard AI — Priority-Based Smart Parking Service
Implements the IEEE paper's exact priority hierarchy:
1. EMERGENCY  2. ACCESSIBLE  3. EV  4. VIP  5. STAFF  6. STANDARD
Skips OCCUPIED, RESERVED, and OUT_OF_SERVICE slots.
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import text
from sqlalchemy.orm import Session

from models import ParkingArea, ParkingEvent, ParkingSlot, ParkingTariff, Vehicle
from services.plate_utils import normalize_plate_string

PRIORITY_ORDER = ["EMERGENCY", "ACCESSIBLE", "EV", "VIP", "STAFF", "STANDARD"]

_PARKING_STATS_SQL = text(
    "SELECT COALESCE(NULLIF(UPPER(slot_type), ''), 'STANDARD') AS st, "
    "UPPER(status) AS s, COUNT(*) AS c "
    "FROM parking_slots "
    "WHERE organization_id = :org "
    "GROUP BY 1, 2"
)


class ParkingService:
    @staticmethod
    def resolve_desired_slot_type(
        vehicle: Optional[Vehicle],
        explicit_slot_type: Optional[str] = None,
    ) -> str:
        if explicit_slot_type:
            cand = explicit_slot_type.strip().upper()
            if cand in PRIORITY_ORDER:
                return cand
        if not vehicle:
            return "STANDARD"

        cat = (vehicle.category or "").upper()
        vtype = (vehicle.vehicle_type or "").upper()
        cls = (vehicle.classification or "").upper()

        if cat == "EMERGENCY":
            return "EMERGENCY"
        if cat == "ACCESSIBLE":
            return "ACCESSIBLE"
        if vtype == "EV":
            return "EV"
        if cat == "VIP" or cls == "VIP":
            return "VIP"
        if cat in ("EMPLOYEE", "STAFF", "RESIDENT"):
            return "STAFF"
        return "STANDARD"

    @staticmethod
    def select_priority_slot(
        available_slots: list[ParkingSlot],
        desired_type: str,
        preferred_slot_id: Optional[str] = None,
    ) -> Optional[ParkingSlot]:
        eligible = [s for s in available_slots if s.status == "AVAILABLE"]
        if not eligible:
            return None

        if preferred_slot_id:
            for s in eligible:
                if s.id == preferred_slot_id or s.slot_number == preferred_slot_id:
                    return s

        # 1. Exact desired class match (sorted deterministically by slot_number)
        ordered = sorted(eligible, key=lambda s: (s.slot_number or "", s.id))
        exact_matches = [s for s in ordered if (s.slot_type or "STANDARD").upper() == desired_type]
        if exact_matches:
            return exact_matches[0]

        # 2. Priority fallback: Emergency can use any bay in priority order; others fall back to STANDARD
        if desired_type == "EMERGENCY":
            for p_type in PRIORITY_ORDER:
                matches = [s for s in ordered if (s.slot_type or "STANDARD").upper() == p_type]
                if matches:
                    return matches[0]
        else:
            standard = [s for s in ordered if (s.slot_type or "STANDARD").upper() == "STANDARD"]
            if standard:
                return standard[0]
            # If no STANDARD exists, allow STAFF fallback for VIP/EV/ACCESSIBLE, never EMERGENCY/ACCESSIBLE theft
            if desired_type in ("VIP", "EV", "ACCESSIBLE"):
                staff = [s for s in ordered if (s.slot_type or "").upper() == "STAFF"]
                if staff:
                    return staff[0]

        return None

    @staticmethod
    def allocate_slot(
        db: Session,
        organization_id: str,
        plate_number: str,
        parking_area_id: Optional[str] = None,
        preferred_slot_id: Optional[str] = None,
        slot_type: Optional[str] = None,
        notes: Optional[str] = None,
        recognition_id: Optional[str] = None,
    ) -> Optional[ParkingSlot]:
        normalized = normalize_plate_string(plate_number)
        vehicle = (
            db.query(Vehicle)
            .filter(
                Vehicle.organization_id == organization_id,
                Vehicle.normalized_plate == normalized,
            )
            .first()
        )

        # Check if vehicle already occupies a slot in this organization
        existing_occupied = (
            db.query(ParkingSlot)
            .filter(
                ParkingSlot.organization_id == organization_id,
                ParkingSlot.normalized_plate == normalized,
                ParkingSlot.status == "OCCUPIED",
            )
            .first()
        )
        if existing_occupied:
            return existing_occupied

        desired_type = ParkingService.resolve_desired_slot_type(vehicle, slot_type)

        slots_query = db.query(ParkingSlot).filter(
            ParkingSlot.organization_id == organization_id,
            ParkingSlot.status == "AVAILABLE",
        )
        if parking_area_id:
            slots_query = slots_query.filter(ParkingSlot.parking_area_id == parking_area_id)
        if getattr(getattr(db.bind, "dialect", None), "name", "") == "postgresql":
            slots_query = slots_query.with_for_update(skip_locked=True)

        available_slots = slots_query.all()
        selected_slot = ParkingService.select_priority_slot(
            available_slots=available_slots,
            desired_type=desired_type,
            preferred_slot_id=preferred_slot_id,
        )
        if not selected_slot:
            return None

        now = datetime.utcnow()
        selected_slot.status = "OCCUPIED"
        selected_slot.vehicle_id = vehicle.id if vehicle else None
        selected_slot.normalized_plate = normalized
        selected_slot.entry_recognition_id = recognition_id
        selected_slot.occupied_at = now
        if notes is not None:
            selected_slot.notes = notes

        db.add(
            ParkingEvent(
                organization_id=organization_id,
                parking_area_id=selected_slot.parking_area_id,
                slot_id=selected_slot.id,
                vehicle_id=vehicle.id if vehicle else None,
                normalized_plate=normalized,
                event_type="ASSIGNMENT",
                recognition_id=recognition_id,
                source="SMART_ALLOCATION",
                notes=f"Priority ({desired_type}) allocated bay {selected_slot.slot_number} ({selected_slot.slot_type}) to {plate_number}",
                timestamp=now,
            )
        )
        db.flush()
        return selected_slot

    @staticmethod
    def release_slot(
        db: Session,
        organization_id: str,
        slot_id: Optional[str] = None,
        plate_number: Optional[str] = None,
    ) -> Optional[dict]:
        slot = None
        if slot_id:
            slot = (
                db.query(ParkingSlot)
                .filter(
                    ParkingSlot.id == slot_id,
                    ParkingSlot.organization_id == organization_id,
                    ParkingSlot.status == "OCCUPIED",
                )
                .first()
            )
        if not slot and plate_number:
            normalized = normalize_plate_string(plate_number)
            slot = (
                db.query(ParkingSlot)
                .filter(
                    ParkingSlot.organization_id == organization_id,
                    ParkingSlot.normalized_plate == normalized,
                    ParkingSlot.status == "OCCUPIED",
                )
                .first()
            )
        if not slot:
            return None

        now = datetime.utcnow()
        occupied_at = slot.occupied_at or now
        duration_mins = max(1, int((now - occupied_at).total_seconds() / 60))

        vehicle = None
        if slot.vehicle_id:
            vehicle = db.query(Vehicle).filter(Vehicle.id == slot.vehicle_id).first()
        vtype = (vehicle.vehicle_type if vehicle else "CAR") or "CAR"

        tariff = (
            db.query(ParkingTariff)
            .filter(
                ParkingTariff.organization_id == organization_id,
                ParkingTariff.vehicle_type == vtype,
            )
            .first()
        )
        if not tariff:
            tariff = (
                db.query(ParkingTariff)
                .filter(
                    ParkingTariff.organization_id == organization_id,
                    ParkingTariff.vehicle_type == "CAR",
                )
                .first()
            )

        fee = 0.0
        if tariff and duration_mins > (tariff.grace_period_mins or 0):
            hours = duration_mins / 60.0
            if hours <= tariff.base_hours:
                fee = float(tariff.base_fee)
            else:
                fee = float(tariff.base_fee) + ((hours - tariff.base_hours) * float(tariff.hourly_rate))

        slot_number = slot.slot_number
        released_plate = slot.normalized_plate
        vehicle_id = slot.vehicle_id
        parking_area_id = slot.parking_area_id

        slot.status = "AVAILABLE"
        slot.vehicle_id = None
        slot.normalized_plate = None
        slot.entry_recognition_id = None
        slot.occupied_at = None
        slot.expected_exit_at = None

        db.add(
            ParkingEvent(
                organization_id=organization_id,
                parking_area_id=parking_area_id,
                slot_id=slot.id,
                vehicle_id=vehicle_id,
                normalized_plate=released_plate or "UNKNOWN",
                event_type="RELEASE",
                duration_minutes=duration_mins,
                fee_amount=round(fee, 2),
                source="GATE_CHECKOUT",
                notes=f"Released bay {slot_number}. Duration: {duration_mins}m. Fee: {fee:.2f}",
                timestamp=now,
            )
        )
        db.flush()

        return {
            "status": "RELEASED",
            "slotId": slot.id,
            "slotNumber": slot_number,
            "durationMinutes": duration_mins,
            "feeAmount": round(fee, 2),
        }

    @staticmethod
    def get_stats(db: Session, organization_id: str) -> dict:
        rows = db.execute(_PARKING_STATS_SQL, {"org": organization_id}).fetchall()

        by_class = {
            cls_name: {
                "total": 0,
                "occupied": 0,
                "available": 0,
                "reserved": 0,
                "outOfService": 0,
            }
            for cls_name in PRIORITY_ORDER
        }
        total = occupied = available = reserved = out_of_service = 0
        for st, s, c in rows:
            cnt = int(c or 0)
            total += cnt
            bucket = by_class.get(st)
            if bucket is not None:
                bucket["total"] += cnt
            if s == "OCCUPIED":
                occupied += cnt
                if bucket is not None:
                    bucket["occupied"] += cnt
            elif s == "AVAILABLE":
                available += cnt
                if bucket is not None:
                    bucket["available"] += cnt
            elif s == "RESERVED":
                reserved += cnt
                if bucket is not None:
                    bucket["reserved"] += cnt
            elif s == "OUT_OF_SERVICE":
                out_of_service += cnt
                if bucket is not None:
                    bucket["outOfService"] += cnt

        occupancy_rate = round((occupied / total * 100), 1) if total > 0 else 0.0

        return {
            "totalSlots": total,
            "occupiedSlots": occupied,
            "availableSlots": available,
            "reservedSlots": reserved,
            "outOfServiceSlots": out_of_service,
            "occupancyRate": occupancy_rate,
            "priorityOrder": PRIORITY_ORDER,
            "byClass": by_class,
        }
