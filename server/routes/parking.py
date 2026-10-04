"""
PlateGuard AI — Smart Parking & Vehicle-Aware Occupancy Matrix Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
import re

from database import get_db
from models import ParkingArea, ParkingSlot, ParkingEvent, ParkingTariff, Vehicle, User
from schemas import (
    ParkingAreaResponse,
    ParkingSlotResponse,
    ParkingSlotAllocateRequest,
    ParkingSlotReleaseRequest,
)
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/parking", tags=["Smart Parking & Occupancy"])


def normalize_plate(plate: str) -> str:
    if not plate:
        return ""
    return re.sub(r"[^A-Z0-9]", "", str(plate).upper())


@router.get("/areas", response_model=List[ParkingAreaResponse])
async def list_parking_areas(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List all configured parking facilities and zones for the organization.
    """
    areas = db.query(ParkingArea).filter(ParkingArea.organization_id == org_id).all()
    return areas


@router.get("/slots", response_model=List[ParkingSlotResponse])
async def list_parking_slots(
    parking_area_id: Optional[str] = None,
    zone: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    slot_type: Optional[str] = None,
    limit: int = Query(500, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List individual 2D parking bays with real-time occupancy status and pagination.
    """
    query = db.query(ParkingSlot).filter(ParkingSlot.organization_id == org_id)

    if parking_area_id:
        query = query.filter(ParkingSlot.parking_area_id == parking_area_id)
    if zone and zone != "ALL":
        query = query.filter(ParkingSlot.zone == zone)
    if status_filter and status_filter != "ALL":
        query = query.filter(ParkingSlot.status == status_filter)
    if slot_type and slot_type != "ALL":
        query = query.filter(ParkingSlot.slot_type == slot_type)

    return query.order_by(ParkingSlot.slot_number.asc()).offset(offset).limit(limit).all()


@router.get("/stats")
async def get_parking_stats(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Compute live dynamic parking telemetry: total bays, occupied, available, reserved, and utilization rate.
    """
    slots = db.query(ParkingSlot).filter(ParkingSlot.organization_id == org_id).all()
    total = len(slots)
    occupied = sum(1 for s in slots if s.status == "OCCUPIED")
    available = sum(1 for s in slots if s.status == "AVAILABLE")
    reserved = sum(1 for s in slots if s.status == "RESERVED")
    out_of_service = sum(1 for s in slots if s.status == "OUT_OF_SERVICE")
    occupancy_rate = round((occupied / total * 100), 1) if total > 0 else 0.0

    return {
        "totalSlots": total,
        "occupiedSlots": occupied,
        "availableSlots": available,
        "reservedSlots": reserved,
        "outOfServiceSlots": out_of_service,
        "occupancyRate": occupancy_rate,
    }


@router.post("/allocate", response_model=ParkingSlotResponse)
async def allocate_parking_slot(
    req: ParkingSlotAllocateRequest,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Deterministic Vehicle-Aware Smart Slot Allocation:
    1. Check if vehicle is registered and determine category/type.
    2. Priority match:
       - EMERGENCY -> EMERGENCY slot
       - ACCESSIBLE -> ACCESSIBLE slot
       - EV -> EV slot
       - VIP -> VIP slot
       - STAFF -> STAFF slot
       - STANDARD -> STANDARD slot
    3. Strictly refuses OCCUPIED or OUT_OF_SERVICE slots.
    4. Persists assignment and logs immutable ParkingEvent.
    """
    normalized = normalize_plate(req.plate_number)
    vehicle = db.query(Vehicle).filter(
        Vehicle.organization_id == org_id,
        Vehicle.normalized_plate == normalized,
    ).first()

    # Determine desired slot type from vehicle specifications or request
    desired_type = "STANDARD"
    if req.slot_type:
        desired_type = req.slot_type.upper()
    elif vehicle:
        if vehicle.category == "EMERGENCY":
            desired_type = "EMERGENCY"
        elif vehicle.category == "VIP" or vehicle.classification == "VIP":
            desired_type = "VIP"
        elif vehicle.vehicle_type == "EV":
            desired_type = "EV"
        elif vehicle.category == "EMPLOYEE":
            desired_type = "STAFF"

    # Query candidate slots
    slots_query = db.query(ParkingSlot).filter(
        ParkingSlot.organization_id == org_id,
        ParkingSlot.status == "AVAILABLE",
    )
    if req.parking_area_id:
        slots_query = slots_query.filter(ParkingSlot.parking_area_id == req.parking_area_id)

    available_slots = slots_query.all()
    if not available_slots:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Facility at full capacity. No suitable parking bay available.",
        )

    # Priority selection
    selected_slot = None
    if req.preferred_slot_id:
        for s in available_slots:
            if s.id == req.preferred_slot_id or s.slot_number == req.preferred_slot_id:
                selected_slot = s
                break

    if not selected_slot:
        # Match preferred type first
        matching = [s for s in available_slots if s.slot_type == desired_type]
        if matching:
            selected_slot = matching[0]
        else:
            # Fallback to STANDARD bay
            standard = [s for s in available_slots if s.slot_type == "STANDARD"]
            if standard:
                selected_slot = standard[0]
            else:
                selected_slot = available_slots[0]

    # Assign Slot
    selected_slot.status = "OCCUPIED"
    selected_slot.vehicle_id = vehicle.id if vehicle else None
    selected_slot.normalized_plate = normalized
    selected_slot.occupied_at = datetime.utcnow()
    selected_slot.notes = req.notes

    # Log Parking Event
    event = ParkingEvent(
        organization_id=org_id,
        parking_area_id=selected_slot.parking_area_id,
        slot_id=selected_slot.id,
        vehicle_id=vehicle.id if vehicle else None,
        normalized_plate=normalized,
        event_type="ASSIGNMENT",
        source="SMART_ALLOCATION",
        notes=f"Allocated slot {selected_slot.slot_number} ({selected_slot.slot_type}) to {req.plate_number}",
    )
    db.add(event)
    db.commit()
    db.refresh(selected_slot)
    return selected_slot


@router.post("/release")
async def release_parking_slot(
    req: ParkingSlotReleaseRequest,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Release occupied parking slot upon vehicle exit, calculate elapsed duration and tariff fee.
    """
    slot = None
    if req.slot_id:
        slot = db.query(ParkingSlot).filter(
            ParkingSlot.id == req.slot_id,
            ParkingSlot.organization_id == org_id,
        ).first()

    if not slot and req.plate_number:
        normalized = normalize_plate(req.plate_number)
        slot = db.query(ParkingSlot).filter(
            ParkingSlot.organization_id == org_id,
            ParkingSlot.normalized_plate == normalized,
            ParkingSlot.status == "OCCUPIED",
        ).first()

    if not slot:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active occupied parking slot found for the specified bay/plate.",
        )

    occupied_at = slot.occupied_at or datetime.utcnow()
    duration_mins = max(1, int((datetime.utcnow() - occupied_at).total_seconds() / 60))

    # Calculate fee from tariff
    tariff = db.query(ParkingTariff).filter(
        ParkingTariff.organization_id == org_id,
        ParkingTariff.vehicle_type == "CAR",
    ).first()

    fee = 0.0
    if tariff:
        if duration_mins > tariff.grace_period_mins:
            hours = duration_mins / 60.0
            if hours <= tariff.base_hours:
                fee = tariff.base_fee
            else:
                fee = tariff.base_fee + ((hours - tariff.base_hours) * tariff.hourly_rate)

    slot_number = slot.slot_number
    plate = slot.normalized_plate
    vehicle_id = slot.vehicle_id
    parking_area_id = slot.parking_area_id

    # Restore to AVAILABLE
    slot.status = "AVAILABLE"
    slot.vehicle_id = None
    slot.normalized_plate = None
    slot.occupied_at = None
    slot.expected_exit_at = None

    # Log EXIT Event
    event = ParkingEvent(
        organization_id=org_id,
        parking_area_id=parking_area_id,
        slot_id=slot.id,
        vehicle_id=vehicle_id,
        normalized_plate=plate or "UNKNOWN",
        event_type="RELEASE",
        duration_minutes=duration_mins,
        fee_amount=round(fee, 2),
        source="GATE_CHECKOUT",
        notes=f"Released bay {slot_number}. Duration: {duration_mins}m. Fee: ₹{fee:.2f}",
    )
    db.add(event)
    db.commit()

    return {
        "status": "RELEASED",
        "slotNumber": slot_number,
        "durationMinutes": duration_mins,
        "feeAmount": round(fee, 2),
    }


@router.get("/events")
async def list_parking_events(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List chronological smart parking session events with limit and offset pagination.
    """
    return db.query(ParkingEvent).filter(
        ParkingEvent.organization_id == org_id,
    ).order_by(ParkingEvent.timestamp.desc()).offset(offset).limit(limit).all()
