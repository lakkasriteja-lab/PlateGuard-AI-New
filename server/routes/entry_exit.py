"""
PlateGuard AI — Entry / Exit Movement & Unified Vehicle Timeline Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import re

from database import get_db
from models import (
    EntryExitEvent,
    VehiclePresence,
    Vehicle,
    AccessEvent,
    AccessPolicy,
    ParkingSlot,
    ParkingEvent,
    Alert,
    Notification,
    AuditEvent,
)
from schemas import (
    EntryRecordRequest,
    ExitRecordRequest,
    EntryExitEventResponse,
    VehiclePresenceResponse,
)
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/entry-exit", tags=["Entry/Exit Intelligence"])


def normalize_plate(plate: str) -> str:
    if not plate:
        return ""
    return re.sub(r"[^A-Z0-9]", "", str(plate).upper())


@router.post("/entry", response_model=EntryExitEventResponse)
async def record_entry_movement(
    req: EntryRecordRequest,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Unified Inbound Entry Processing:
    1. Check 60s deduplication sliding window
    2. Zero-Trust Access Evaluation (ALLOW/DENY)
    3. Update VehiclePresence state to INSIDE
    4. Auto-allocate suitable parking slot
    5. Persist EntryExitEvent
    """
    normalized = normalize_plate(req.plate_number)

    # 1. Deduplication check (suppress multiple scans within 60s)
    cutoff = datetime.utcnow() - timedelta(seconds=60)
    recent = db.query(EntryExitEvent).filter(
        EntryExitEvent.organization_id == org_id,
        EntryExitEvent.normalized_plate == normalized,
        EntryExitEvent.movement_type == "ENTRY",
        EntryExitEvent.timestamp >= cutoff,
    ).first()

    if recent:
        return recent

    # 2. Lookup Vehicle
    vehicle = db.query(Vehicle).filter(
        Vehicle.organization_id == org_id,
        Vehicle.normalized_plate == normalized,
    ).first()

    # 3. Access Decision
    decision = "ALLOW"
    reason = "Vehicle authorized."
    if vehicle:
        if vehicle.classification == "BLACKLIST" or vehicle.access_status == "RESTRICTED":
            decision = "DENY"
            reason = "Blacklisted vehicle blocked."
        elif vehicle.access_status == "SUSPENDED":
            decision = "DENY"
            reason = "Suspended vehicle blocked."
    
    # If blocked, record denied entry event
    if decision == "DENY":
        denied_event = EntryExitEvent(
            organization_id=org_id,
            vehicle_id=vehicle.id if vehicle else None,
            plate_number=req.plate_number,
            normalized_plate=normalized,
            movement_type="ENTRY",
            gate_id=req.gate_id or "MAIN_GATE",
            gate_name=req.gate_name or "Gate Alpha",
            lane=req.lane or "Lane 1",
            direction="IN",
            access_decision="DENY",
            access_reason=reason,
            ocr_confidence=req.ocr_confidence or 95.0,
            camera_id=req.camera_id,
        )
        db.add(denied_event)
        db.commit()
        db.refresh(denied_event)
        return denied_event

    # 4. Allocate Parking Slot
    allocated_slot = db.query(ParkingSlot).filter(
        ParkingSlot.organization_id == org_id,
        ParkingSlot.status == "AVAILABLE",
    ).first()

    slot_id = None
    slot_num = None
    if allocated_slot:
        allocated_slot.status = "OCCUPIED"
        allocated_slot.vehicle_id = vehicle.id if vehicle else None
        allocated_slot.normalized_plate = normalized
        allocated_slot.occupied_at = datetime.utcnow()
        slot_id = allocated_slot.id
        slot_num = allocated_slot.slot_number

    # 5. Persist Entry Event
    entry_event = EntryExitEvent(
        organization_id=org_id,
        vehicle_id=vehicle.id if vehicle else None,
        plate_number=req.plate_number,
        normalized_plate=normalized,
        movement_type="ENTRY",
        gate_id=req.gate_id or "MAIN_GATE",
        gate_name=req.gate_name or "Gate Alpha",
        lane=req.lane or "Lane 1",
        direction="IN",
        access_decision="ALLOW",
        access_reason="Authorized access granted",
        slot_id=slot_id,
        slot_number=slot_num,
        ocr_confidence=req.ocr_confidence or 95.0,
        camera_id=req.camera_id,
    )
    db.add(entry_event)
    db.flush()

    # 6. Update Vehicle Presence
    presence = db.query(VehiclePresence).filter(
        VehiclePresence.organization_id == org_id,
        VehiclePresence.normalized_plate == normalized,
    ).first()

    if not presence:
        presence = VehiclePresence(
            organization_id=org_id,
            vehicle_id=vehicle.id if vehicle else None,
            plate_number=req.plate_number,
            normalized_plate=normalized,
            status="INSIDE",
            entry_event_id=entry_event.id,
            entry_timestamp=datetime.utcnow(),
            entry_gate=req.gate_name or "Gate Alpha",
            allocated_slot_id=slot_id,
            allocated_slot_number=slot_num,
            driver_name=vehicle.owner_name if vehicle else "Visitor",
            category=vehicle.category if vehicle else "VISITOR",
            vehicle_type=vehicle.vehicle_type if vehicle else "CAR",
        )
        db.add(presence)
    else:
        presence.status = "INSIDE"
        presence.entry_event_id = entry_event.id
        presence.entry_timestamp = datetime.utcnow()
        presence.entry_gate = req.gate_name or "Gate Alpha"
        presence.allocated_slot_id = slot_id
        presence.allocated_slot_number = slot_num

    db.commit()
    db.refresh(entry_event)
    return entry_event


@router.post("/exit", response_model=EntryExitEventResponse)
async def record_exit_movement(
    req: ExitRecordRequest,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Unified Outbound Exit Processing:
    1. Release active parking bay
    2. Update VehiclePresence to OUTSIDE
    3. Persist Exit Movement Event
    """
    normalized = normalize_plate(req.plate_number)

    # 1. Release Parking Slot
    slot = db.query(ParkingSlot).filter(
        ParkingSlot.organization_id == org_id,
        ParkingSlot.normalized_plate == normalized,
        ParkingSlot.status == "OCCUPIED",
    ).first()

    slot_id = None
    slot_num = None
    if slot:
        slot_id = slot.id
        slot_num = slot.slot_number
        slot.status = "AVAILABLE"
        slot.vehicle_id = None
        slot.normalized_plate = None
        slot.occupied_at = None

    # 2. Lookup Vehicle
    vehicle = db.query(Vehicle).filter(
        Vehicle.organization_id == org_id,
        Vehicle.normalized_plate == normalized,
    ).first()

    # 3. Create Exit Event
    exit_event = EntryExitEvent(
        organization_id=org_id,
        vehicle_id=vehicle.id if vehicle else None,
        plate_number=req.plate_number,
        normalized_plate=normalized,
        movement_type="EXIT",
        gate_id=req.gate_id or "EXIT_GATE",
        gate_name=req.gate_name or "Gate Beta",
        lane=req.lane or "Lane 2",
        direction="OUT",
        access_decision="ALLOW",
        access_reason="Egress clearance granted",
        slot_id=slot_id,
        slot_number=slot_num,
        ocr_confidence=req.ocr_confidence or 95.0,
        camera_id=req.camera_id,
    )
    db.add(exit_event)

    # 4. Update Vehicle Presence
    presence = db.query(VehiclePresence).filter(
        VehiclePresence.organization_id == org_id,
        VehiclePresence.normalized_plate == normalized,
    ).first()

    if presence:
        presence.status = "OUTSIDE"
        presence.allocated_slot_id = None
        presence.allocated_slot_number = None

    db.commit()
    db.refresh(exit_event)
    return exit_event


@router.get("/active", response_model=List[VehiclePresenceResponse])
async def list_active_vehicles_inside(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List all vehicles currently inside the facility grounds with limit/offset pagination.
    """
    return db.query(VehiclePresence).filter(
        VehiclePresence.organization_id == org_id,
        VehiclePresence.status == "INSIDE",
    ).order_by(VehiclePresence.entry_timestamp.desc()).offset(offset).limit(limit).all()


@router.get("/timeline/{plate_str}")
async def get_vehicle_timeline(
    plate_str: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Retrieve unified chronological historical journey for a specific license plate.
    """
    normalized = normalize_plate(plate_str)
    
    events = db.query(EntryExitEvent).filter(
        EntryExitEvent.organization_id == org_id,
        EntryExitEvent.normalized_plate == normalized,
    ).order_by(EntryExitEvent.timestamp.desc()).all()

    access_events = db.query(AccessEvent).filter(
        AccessEvent.organization_id == org_id,
        AccessEvent.normalized_plate == normalized,
    ).order_by(AccessEvent.timestamp.desc()).all()

    alerts = db.query(Alert).filter(
        Alert.organization_id == org_id,
        Alert.normalized_plate == normalized,
    ).order_by(Alert.created_at.desc()).all()

    return {
        "plateNumber": plate_str,
        "normalizedPlate": normalized,
        "movementEvents": events,
        "accessDecisions": access_events,
        "securityAlerts": alerts,
    }


@router.get("/events", response_model=List[EntryExitEventResponse])
async def list_entry_exit_events(
    movement_type: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List historical entry and exit movement records with limit and offset pagination.
    """
    query = db.query(EntryExitEvent).filter(EntryExitEvent.organization_id == org_id)
    if movement_type and movement_type != "ALL":
        query = query.filter(EntryExitEvent.movement_type == movement_type)

    return query.order_by(EntryExitEvent.timestamp.desc()).offset(offset).limit(limit).all()
