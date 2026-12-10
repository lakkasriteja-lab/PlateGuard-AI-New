"""
PlateGuard AI — Transactional Entry/Exit Lifecycle & Unified Vehicle Timeline Service
"""

from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session

from models import (
    AccessEvent,
    Alert,
    AuditEvent,
    EntryExitEvent,
    ParkingEvent,
    RecognitionEvent,
    Vehicle,
    VehiclePresence,
)
from services.access_engine import AccessDecisionEngine
from services.parking_service import ParkingService
from services.plate_utils import normalize_plate_string


class EntryExitService:
    @staticmethod
    def record_entry(
        db: Session,
        organization_id: str,
        plate_number: str,
        gate_id: str = "MAIN_GATE",
        gate_name: str = "Gate Alpha",
        lane: str = "Lane 1",
        camera_id: Optional[str] = None,
        ocr_confidence: float = 95.0,
        operator_id: str = "system",
        operator_name: str = "ANPR System",
        preferred_slot_id: Optional[str] = None,
    ) -> tuple[EntryExitEvent, bool]:
        """
        Transactional Inbound Entry Pipeline:
        1. Suppress 60s duplicate scans or reject duplicate active INSIDE entry.
        2. Evaluate AccessDecisionEngine (12-step IEEE algorithm).
        3. On DENY: persist denied EntryExitEvent; leave presence & parking untouched.
        4. On ALLOW: allocate priority parking bay, record ENTRY, update presence=INSIDE.
        Returns (entry_event, duplicate_suppressed).
        """
        now = datetime.utcnow()
        normalized = normalize_plate_string(plate_number)

        # 1. Deduplication check within 60 seconds
        cutoff = now - timedelta(seconds=60)
        recent = (
            db.query(EntryExitEvent)
            .filter(
                EntryExitEvent.organization_id == organization_id,
                EntryExitEvent.normalized_plate == normalized,
                EntryExitEvent.movement_type == "ENTRY",
                EntryExitEvent.timestamp >= cutoff,
            )
            .order_by(EntryExitEvent.timestamp.desc())
            .first()
        )
        if recent:
            return recent, True

        # 2. Prevent duplicate active INSIDE entry
        active_presence = (
            db.query(VehiclePresence)
            .filter(
                VehiclePresence.organization_id == organization_id,
                VehiclePresence.normalized_plate == normalized,
                VehiclePresence.status == "INSIDE",
            )
            .first()
        )
        if active_presence:
            raise ValueError(
                f"Duplicate entry rejected: vehicle '{plate_number}' is already INSIDE (entered at {active_presence.entry_gate})."
            )

        # 3. Evaluate access decision via centralized IEEE engine
        access_event = AccessDecisionEngine.evaluate(
            db=db,
            organization_id=organization_id,
            plate_number=plate_number,
            gate_id=gate_id,
            gate_lane=lane,
            camera_id=camera_id,
            ocr_confidence=ocr_confidence,
            operator_id=operator_id,
            operator_name=operator_name,
            evaluation_time=now,
        )

        vehicle = (
            db.query(Vehicle)
            .filter(
                Vehicle.organization_id == organization_id,
                Vehicle.normalized_plate == normalized,
            )
            .first()
        )

        if access_event.decision != "ALLOW":
            denied_event = EntryExitEvent(
                organization_id=organization_id,
                vehicle_id=vehicle.id if vehicle else None,
                plate_number=plate_number,
                normalized_plate=normalized,
                movement_type="ENTRY",
                gate_id=gate_id or "MAIN_GATE",
                gate_name=gate_name or "Gate Alpha",
                lane=lane or "Lane 1",
                direction="IN",
                access_decision=access_event.decision,
                access_reason=access_event.reason_message,
                access_event_id=access_event.id,
                ocr_confidence=ocr_confidence,
                camera_id=camera_id,
                operator_id=operator_id,
                operator_name=operator_name,
                timestamp=now,
            )
            db.add(denied_event)
            db.commit()
            db.refresh(denied_event)
            return denied_event, False

        # 4. Allocate priority-based parking bay
        allocated_slot = ParkingService.allocate_slot(
            db=db,
            organization_id=organization_id,
            plate_number=plate_number,
            preferred_slot_id=preferred_slot_id,
        )
        slot_id = allocated_slot.id if allocated_slot else None
        slot_num = allocated_slot.slot_number if allocated_slot else None

        # 5. Persist Entry Event
        entry_event = EntryExitEvent(
            organization_id=organization_id,
            vehicle_id=vehicle.id if vehicle else None,
            plate_number=plate_number,
            normalized_plate=normalized,
            movement_type="ENTRY",
            gate_id=gate_id or "MAIN_GATE",
            gate_name=gate_name or "Gate Alpha",
            lane=lane or "Lane 1",
            direction="IN",
            access_decision="ALLOW",
            access_reason=access_event.reason_message,
            access_event_id=access_event.id,
            slot_id=slot_id,
            slot_number=slot_num,
            ocr_confidence=ocr_confidence,
            camera_id=camera_id,
            operator_id=operator_id,
            operator_name=operator_name,
            timestamp=now,
        )
        db.add(entry_event)
        db.flush()

        # 6. Update VehiclePresence & Vehicle.presence_state = INSIDE
        presence = (
            db.query(VehiclePresence)
            .filter(
                VehiclePresence.organization_id == organization_id,
                VehiclePresence.normalized_plate == normalized,
            )
            .first()
        )
        if not presence:
            presence = VehiclePresence(
                organization_id=organization_id,
                vehicle_id=vehicle.id if vehicle else None,
                plate_number=plate_number,
                normalized_plate=normalized,
                status="INSIDE",
                entry_event_id=entry_event.id,
                entry_timestamp=now,
                entry_gate=gate_name or gate_id or "Gate Alpha",
                allocated_slot_id=slot_id,
                allocated_slot_number=slot_num,
                driver_name=vehicle.owner_name if vehicle else "Visitor",
                category=vehicle.category if vehicle else "VISITOR",
                vehicle_type=vehicle.vehicle_type if vehicle else "CAR",
            )
            db.add(presence)
        else:
            presence.vehicle_id = vehicle.id if vehicle else presence.vehicle_id
            presence.status = "INSIDE"
            presence.entry_event_id = entry_event.id
            presence.entry_timestamp = now
            presence.entry_gate = gate_name or gate_id or "Gate Alpha"
            presence.allocated_slot_id = slot_id
            presence.allocated_slot_number = slot_num

        if vehicle:
            vehicle.presence_state = "INSIDE"
            vehicle.last_seen_at = now
            if camera_id:
                vehicle.last_camera_id = camera_id

        db.commit()
        db.refresh(entry_event)
        return entry_event, False

    @staticmethod
    def record_exit(
        db: Session,
        organization_id: str,
        plate_number: str,
        gate_id: str = "EXIT_GATE",
        gate_name: str = "Gate Beta",
        lane: str = "Lane 2",
        camera_id: Optional[str] = None,
        ocr_confidence: float = 95.0,
        operator_id: str = "system",
        operator_name: str = "ANPR System",
    ) -> EntryExitEvent:
        """
        Transactional Outbound Exit Pipeline:
        1. Require active INSIDE presence (reject invalid exit).
        2. Calculate dwell duration (seconds & minutes).
        3. Release occupied parking bay (if any).
        4. Close presence (OUTSIDE) and append EXIT movement.
        """
        now = datetime.utcnow()
        normalized = normalize_plate_string(plate_number)

        presence = (
            db.query(VehiclePresence)
            .filter(
                VehiclePresence.organization_id == organization_id,
                VehiclePresence.normalized_plate == normalized,
                VehiclePresence.status == "INSIDE",
            )
            .first()
        )
        if not presence:
            raise LookupError(
                f"Invalid exit: vehicle '{plate_number}' has no active INSIDE entry session."
            )

        entry_ts = presence.entry_timestamp or now
        dwell_seconds = max(0, int((now - entry_ts).total_seconds()))
        duration_minutes = max(1, int(round(dwell_seconds / 60.0))) if dwell_seconds > 0 else 0

        # Release parking slot
        released = ParkingService.release_slot(
            db=db,
            organization_id=organization_id,
            slot_id=presence.allocated_slot_id,
            plate_number=plate_number,
        )
        slot_id = released["slotId"] if released else presence.allocated_slot_id
        slot_num = released["slotNumber"] if released else presence.allocated_slot_number

        vehicle = (
            db.query(Vehicle)
            .filter(
                Vehicle.organization_id == organization_id,
                Vehicle.normalized_plate == normalized,
            )
            .first()
        )

        exit_event = EntryExitEvent(
            organization_id=organization_id,
            vehicle_id=vehicle.id if vehicle else presence.vehicle_id,
            plate_number=plate_number,
            normalized_plate=normalized,
            movement_type="EXIT",
            gate_id=gate_id or "EXIT_GATE",
            gate_name=gate_name or "Gate Beta",
            lane=lane or "Lane 2",
            direction="OUT",
            access_decision="ALLOW",
            access_reason=f"Egress completed (dwell: {duration_minutes}m).",
            slot_id=slot_id,
            slot_number=slot_num,
            ocr_confidence=ocr_confidence,
            camera_id=camera_id,
            operator_id=operator_id,
            operator_name=operator_name,
            duration_minutes=duration_minutes,
            dwell_seconds=dwell_seconds,
            entry_event_id=presence.entry_event_id,
            timestamp=now,
        )
        db.add(exit_event)

        presence.status = "OUTSIDE"
        presence.allocated_slot_id = None
        presence.allocated_slot_number = None

        if vehicle:
            vehicle.presence_state = "OUTSIDE"
            vehicle.last_seen_at = now
            if camera_id:
                vehicle.last_camera_id = camera_id

        db.add(
            AuditEvent(
                organization_id=organization_id,
                action="VEHICLE_EXIT",
                category="MOVEMENT_LIFECYCLE",
                details=f"Vehicle {plate_number} exited via {gate_name}. Dwell: {duration_minutes}m.",
                operator_id=operator_id,
                operator_name=operator_name,
                target_resource_type="ENTRY_EXIT_EVENT",
                target_resource_id=exit_event.id,
                timestamp=now,
            )
        )
        db.commit()
        db.refresh(exit_event)
        return exit_event

    @staticmethod
    def build_unified_timeline(db: Session, organization_id: str, plate_str: str) -> dict:
        normalized = normalize_plate_string(plate_str)

        vehicle = (
            db.query(Vehicle)
            .filter(
                Vehicle.organization_id == organization_id,
                Vehicle.normalized_plate == normalized,
            )
            .first()
        )
        presence = (
            db.query(VehiclePresence)
            .filter(
                VehiclePresence.organization_id == organization_id,
                VehiclePresence.normalized_plate == normalized,
            )
            .first()
        )
        movements = (
            db.query(EntryExitEvent)
            .filter(
                EntryExitEvent.organization_id == organization_id,
                EntryExitEvent.normalized_plate == normalized,
            )
            .order_by(EntryExitEvent.timestamp.desc())
            .all()
        )
        access_events = (
            db.query(AccessEvent)
            .filter(
                AccessEvent.organization_id == organization_id,
                AccessEvent.normalized_plate == normalized,
            )
            .order_by(AccessEvent.timestamp.desc())
            .all()
        )
        parking_events = (
            db.query(ParkingEvent)
            .filter(
                ParkingEvent.organization_id == organization_id,
                ParkingEvent.normalized_plate == normalized,
            )
            .order_by(ParkingEvent.timestamp.desc())
            .all()
        )
        recognitions = (
            db.query(RecognitionEvent)
            .filter(
                RecognitionEvent.organization_id == organization_id,
                RecognitionEvent.normalized_plate == normalized,
            )
            .order_by(RecognitionEvent.timestamp.desc())
            .all()
        )
        alerts = (
            db.query(Alert)
            .filter(
                Alert.organization_id == organization_id,
                Alert.normalized_plate == normalized,
            )
            .order_by(Alert.created_at.desc())
            .all()
        )

        unified = []
        for r in recognitions:
            unified.append({
                "id": r.id,
                "domain": "RECOGNITION",
                "title": f"ANPR Scan ({r.overall_confidence:.1f}% conf)",
                "detail": f"Source: {r.source} | Latency: {r.inference_latency_ms:.1f}ms",
                "timestamp": r.timestamp.isoformat() if r.timestamp else None,
                "status": "NO_PLATE" if r.no_plate_found else "DETECTED",
            })
        for a in access_events:
            unified.append({
                "id": a.id,
                "domain": "ACCESS",
                "title": f"Access {a.decision} ({a.reason_code})",
                "detail": a.reason_message or "",
                "timestamp": a.timestamp.isoformat() if a.timestamp else None,
                "status": a.decision,
            })
        for m in movements:
            dwell = f" | Dwell: {m.duration_minutes}m" if m.duration_minutes is not None else ""
            slot = f" | Bay: {m.slot_number}" if m.slot_number else ""
            unified.append({
                "id": m.id,
                "domain": "MOVEMENT",
                "title": f"{m.movement_type} @ {m.gate_name}",
                "detail": f"{m.access_reason or m.access_decision}{slot}{dwell}",
                "timestamp": m.timestamp.isoformat() if m.timestamp else None,
                "status": m.movement_type,
            })
        for p in parking_events:
            unified.append({
                "id": p.id,
                "domain": "PARKING",
                "title": f"Parking {p.event_type}",
                "detail": p.notes or "",
                "timestamp": p.timestamp.isoformat() if p.timestamp else None,
                "status": p.event_type,
            })
        for al in alerts:
            unified.append({
                "id": al.id,
                "domain": "SECURITY_ALERT",
                "title": al.title,
                "detail": al.description or "",
                "timestamp": al.created_at.isoformat() if al.created_at else None,
                "status": al.status,
                "severity": al.severity,
            })

        unified.sort(key=lambda item: item.get("timestamp") or "", reverse=True)

        return {
            "plateNumber": plate_str,
            "normalizedPlate": normalized,
            "presenceState": presence.status if presence else (vehicle.presence_state if vehicle else "OUTSIDE"),
            "vehicle": vehicle,
            "timeline": unified,
            "movementEvents": movements,
            "accessDecisions": access_events,
            "parkingEvents": parking_events,
            "recognitionEvents": recognitions,
            "securityAlerts": alerts,
        }
