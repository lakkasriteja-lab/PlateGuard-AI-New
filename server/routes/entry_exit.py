"""
PlateGuard AI — Entry / Exit Movement & Unified Vehicle Timeline Routes
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models import EntryExitEvent, User, VehiclePresence
from schemas import (
    EntryExitEventResponse,
    EntryRecordRequest,
    ExitRecordRequest,
    VehiclePresenceResponse,
)
from services.entry_exit_service import EntryExitService
from utils.auth import get_current_user, get_tenant_org_id

router = APIRouter(prefix="/api/v1/entry-exit", tags=["Entry/Exit Intelligence"])


@router.post("/entry", response_model=EntryExitEventResponse)
async def record_entry_movement(
    req: EntryRecordRequest,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Unified transactional inbound entry processing."""
    try:
        entry_event, _ = EntryExitService.record_entry(
            db=db,
            organization_id=org_id,
            plate_number=req.plate_number,
            gate_id=req.gate_id or "MAIN_GATE",
            gate_name=req.gate_name or "Gate Alpha",
            lane=req.lane or "Lane 1",
            camera_id=req.camera_id,
            ocr_confidence=req.ocr_confidence or 95.0,
            operator_id=req.operator_id or current_user.id,
            operator_name=current_user.name or "ANPR System",
        )
        return entry_event
    except ValueError as err:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(err))


@router.post("/exit", response_model=EntryExitEventResponse)
async def record_exit_movement(
    req: ExitRecordRequest,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Unified transactional outbound exit processing with dwell calculation and slot release."""
    try:
        return EntryExitService.record_exit(
            db=db,
            organization_id=org_id,
            plate_number=req.plate_number,
            gate_id=req.gate_id or "EXIT_GATE",
            gate_name=req.gate_name or "Gate Beta",
            lane=req.lane or "Lane 2",
            camera_id=req.camera_id,
            ocr_confidence=req.ocr_confidence or 95.0,
            operator_id=req.operator_id or current_user.id,
            operator_name=current_user.name or "ANPR System",
        )
    except LookupError as err:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(err))


@router.get("/active", response_model=List[VehiclePresenceResponse])
async def list_active_vehicles_inside(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """List all vehicles currently INSIDE the facility grounds."""
    return (
        db.query(VehiclePresence)
        .filter(
            VehiclePresence.organization_id == org_id,
            VehiclePresence.status == "INSIDE",
        )
        .order_by(VehiclePresence.entry_timestamp.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/timeline/{plate_str}")
async def get_vehicle_timeline(
    plate_str: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """Retrieve unified chronological journey for a specific license plate."""
    return EntryExitService.build_unified_timeline(db, org_id, plate_str)


@router.get("/events", response_model=List[EntryExitEventResponse])
async def list_entry_exit_events(
    movement_type: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """List historical entry and exit movement records with pagination."""
    query = db.query(EntryExitEvent).filter(EntryExitEvent.organization_id == org_id)
    if movement_type and movement_type != "ALL":
        query = query.filter(EntryExitEvent.movement_type == movement_type)

    return query.order_by(EntryExitEvent.timestamp.desc()).offset(offset).limit(limit).all()
