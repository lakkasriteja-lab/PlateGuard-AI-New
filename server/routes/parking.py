"""
PlateGuard AI — Smart Parking & Vehicle-Aware Occupancy Matrix Routes
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models import ParkingArea, ParkingEvent, ParkingSlot, ParkingTariff, User
from schemas import (
    ParkingAreaCreate,
    ParkingAreaResponse,
    ParkingSlotAllocateRequest,
    ParkingSlotCreate,
    ParkingSlotReleaseRequest,
    ParkingSlotResponse,
    ParkingSlotUpdate,
    ParkingTariffResponse,
    ParkingTariffUpdate,
)
from services.parking_service import ParkingService
from utils.auth import get_current_user, get_tenant_org_id, require_roles

router = APIRouter(prefix="/api/v1/parking", tags=["Smart Parking & Occupancy"])


@router.get("/areas", response_model=List[ParkingAreaResponse])
async def list_parking_areas(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    return db.query(ParkingArea).filter(ParkingArea.organization_id == org_id).all()


@router.post("/areas", response_model=ParkingAreaResponse, status_code=status.HTTP_201_CREATED)
async def create_parking_area(
    req: ParkingAreaCreate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    area = ParkingArea(
        organization_id=org_id,
        name=req.name.strip(),
        location=req.location.strip(),
        total_slots=req.total_slots,
        enabled=req.enabled,
    )
    db.add(area)
    db.commit()
    db.refresh(area)
    return area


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


@router.post("/slots", response_model=ParkingSlotResponse, status_code=status.HTTP_201_CREATED)
async def create_parking_slot(
    req: ParkingSlotCreate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    area = (
        db.query(ParkingArea)
        .filter(ParkingArea.id == req.parking_area_id, ParkingArea.organization_id == org_id)
        .first()
    )
    if not area:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parking area not found.")

    duplicate = (
        db.query(ParkingSlot)
        .filter(
            ParkingSlot.organization_id == org_id,
            ParkingSlot.parking_area_id == req.parking_area_id,
            ParkingSlot.slot_number == req.slot_number.strip(),
        )
        .first()
    )
    if duplicate:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Slot '{req.slot_number}' already exists in this parking area.",
        )

    slot = ParkingSlot(
        organization_id=org_id,
        parking_area_id=req.parking_area_id,
        slot_number=req.slot_number.strip(),
        floor=req.floor,
        zone=req.zone,
        slot_type=req.slot_type.upper(),
        status=req.status.upper(),
        notes=req.notes,
    )
    db.add(slot)
    db.commit()
    db.refresh(slot)
    return slot


@router.patch("/slots/{slot_id}", response_model=ParkingSlotResponse)
async def update_parking_slot(
    slot_id: str,
    req: ParkingSlotUpdate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin", "operator"])),
    db: Session = Depends(get_db),
):
    slot = (
        db.query(ParkingSlot)
        .filter(ParkingSlot.id == slot_id, ParkingSlot.organization_id == org_id)
        .first()
    )
    if not slot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parking slot not found.")

    update_data = req.model_dump(exclude_unset=True)
    if "status" in update_data and update_data["status"]:
        next_status = update_data["status"].upper()
        if slot.status == "OCCUPIED" and next_status in ("RESERVED", "OUT_OF_SERVICE"):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot mark an occupied slot as RESERVED or OUT_OF_SERVICE before releasing it.",
            )
        update_data["status"] = next_status
    if "slot_type" in update_data and update_data["slot_type"]:
        update_data["slot_type"] = update_data["slot_type"].upper()

    for field, value in update_data.items():
        setattr(slot, field, value)

    db.commit()
    db.refresh(slot)
    return slot


@router.get("/stats")
async def get_parking_stats(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    return ParkingService.get_stats(db, org_id)


@router.post("/allocate", response_model=ParkingSlotResponse)
async def allocate_parking_slot(
    req: ParkingSlotAllocateRequest,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    selected_slot = ParkingService.allocate_slot(
        db=db,
        organization_id=org_id,
        plate_number=req.plate_number,
        parking_area_id=req.parking_area_id,
        preferred_slot_id=req.preferred_slot_id,
        slot_type=req.slot_type,
        notes=req.notes,
    )
    if not selected_slot:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No suitable parking bay available (all eligible bays occupied, reserved, or out of service).",
        )
    db.commit()
    db.refresh(selected_slot)
    return selected_slot


@router.post("/release")
async def release_parking_slot(
    req: ParkingSlotReleaseRequest,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = ParkingService.release_slot(
        db=db,
        organization_id=org_id,
        slot_id=req.slot_id,
        plate_number=req.plate_number,
    )
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active occupied parking slot found for the specified bay/plate.",
        )
    db.commit()
    return result


@router.get("/events")
async def list_parking_events(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    return (
        db.query(ParkingEvent)
        .filter(ParkingEvent.organization_id == org_id)
        .order_by(ParkingEvent.timestamp.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/tariffs", response_model=List[ParkingTariffResponse])
async def list_tariffs(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    return db.query(ParkingTariff).filter(ParkingTariff.organization_id == org_id).all()


@router.put("/tariffs/{vehicle_type}", response_model=ParkingTariffResponse)
async def upsert_tariff(
    vehicle_type: str,
    req: ParkingTariffUpdate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    vtype = vehicle_type.strip().upper()
    tariff = (
        db.query(ParkingTariff)
        .filter(ParkingTariff.organization_id == org_id, ParkingTariff.vehicle_type == vtype)
        .first()
    )
    if not tariff:
        tariff = ParkingTariff(organization_id=org_id, vehicle_type=vtype)
        db.add(tariff)

    for field, value in req.model_dump(exclude_unset=True).items():
        setattr(tariff, field, value)

    db.commit()
    db.refresh(tariff)
    return tariff
