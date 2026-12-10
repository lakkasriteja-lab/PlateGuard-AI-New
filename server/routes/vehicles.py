"""
PlateGuard AI — Restricted Vehicle Registry & Intelligence Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import re

from database import get_db
from models import Vehicle, User
from schemas import VehicleCreate, VehicleUpdate, VehicleResponse
from services.plate_utils import normalize_plate_string
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/vehicles", tags=["Vehicle Intelligence Registry"])


@router.get("", response_model=List[VehicleResponse])
async def list_vehicles(
    search: Optional[str] = None,
    category: Optional[str] = None,
    classification: Optional[str] = None,
    access_status: Optional[str] = None,
    vehicle_type: Optional[str] = None,
    registration_status: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    List all vehicles registered in the active organization with multi-field search and filters.
    Supports limit/offset pagination to optimize large vehicle registries.
    """
    query = db.query(Vehicle).filter(Vehicle.organization_id == org_id)

    if search:
        s_norm = normalize_plate_string(search)
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            (Vehicle.plate_number.ilike(search_pattern)) |
            (Vehicle.normalized_plate.ilike(f"%{s_norm}%")) |
            (Vehicle.owner_name.ilike(search_pattern)) |
            (Vehicle.department.ilike(search_pattern)) |
            (Vehicle.make.ilike(search_pattern)) |
            (Vehicle.model.ilike(search_pattern))
        )

    if category and category != "ALL":
        query = query.filter(Vehicle.category == category)

    if classification and classification != "ALL":
        query = query.filter(Vehicle.classification == classification)

    if access_status and access_status != "ALL":
        query = query.filter(Vehicle.access_status == access_status)

    if vehicle_type and vehicle_type != "ALL":
        query = query.filter(Vehicle.vehicle_type == vehicle_type)

    if registration_status and registration_status != "ALL":
        query = query.filter(Vehicle.registration_status == registration_status)

    return query.order_by(Vehicle.created_at.desc()).offset(offset).limit(limit).all()


@router.get("/lookup/{plate_str}", response_model=VehicleResponse)
async def lookup_vehicle_by_plate(
    plate_str: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Instant optical plate lookup against the tenant's restricted registry.
    """
    normalized = normalize_plate_string(plate_str)
    vehicle = db.query(Vehicle).filter(
        Vehicle.organization_id == org_id,
        Vehicle.normalized_plate == normalized,
    ).first()

    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No registered vehicle entity found for plate '{plate_str}' in current organization.",
        )

    return vehicle


@router.get("/{vehicle_id}", response_model=VehicleResponse)
async def get_vehicle(
    vehicle_id: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Retrieve single vehicle profile by ID.
    """
    vehicle = db.query(Vehicle).filter(
        Vehicle.id == vehicle_id,
        Vehicle.organization_id == org_id,
    ).first()

    if not vehicle:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")

    return vehicle


@router.post("", response_model=VehicleResponse, status_code=status.HTTP_201_CREATED)
async def create_vehicle(
    req: VehicleCreate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    """
    Register a new vehicle into the organization's vehicle directory.
    """
    normalized = normalize_plate_string(req.plate_number)
    
    # Check duplicate in same tenant
    existing = db.query(Vehicle).filter(
        Vehicle.organization_id == org_id,
        Vehicle.normalized_plate == normalized,
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Vehicle with plate '{req.plate_number}' is already registered in this organization.",
        )

    vehicle = Vehicle(
        organization_id=org_id,
        plate_number=req.plate_number.strip(),
        normalized_plate=normalized,
        vehicle_type=req.vehicle_type,
        make=req.make or "Unknown",
        model=req.model or "Standard",
        color=req.color or "Standard",
        manufacturing_year=req.manufacturing_year,
        owner_name=req.owner_name or "Registered Driver",
        owner_phone=req.owner_phone,
        department=req.department or "General",
        category=req.category or "EMPLOYEE",
        registration_status=req.registration_status or "REGISTERED",
        access_status=req.access_status or "ACTIVE",
        classification=req.classification or "WHITELIST",
        notes=req.notes,
    )

    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.put("/{vehicle_id}", response_model=VehicleResponse)
async def update_vehicle(
    vehicle_id: str,
    req: VehicleUpdate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    """
    Update vehicle metadata and access classifications.
    """
    vehicle = db.query(Vehicle).filter(
        Vehicle.id == vehicle_id,
        Vehicle.organization_id == org_id,
    ).first()

    if not vehicle:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")

    update_data = req.model_dump(exclude_unset=True)
    if "plate_number" in update_data and update_data["plate_number"]:
        update_data["normalized_plate"] = normalize_plate_string(update_data["plate_number"])

    for field, value in update_data.items():
        setattr(vehicle, field, value)

    db.commit()
    db.refresh(vehicle)
    return vehicle


@router.delete("/{vehicle_id}")
async def delete_vehicle(
    vehicle_id: str,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    """
    Remove a vehicle record from the directory.
    """
    vehicle = db.query(Vehicle).filter(
        Vehicle.id == vehicle_id,
        Vehicle.organization_id == org_id,
    ).first()

    if not vehicle:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")

    db.delete(vehicle)
    db.commit()
    return {"status": "DELETED", "id": vehicle_id, "plateNumber": vehicle.plate_number}
