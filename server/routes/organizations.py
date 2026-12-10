"""
PlateGuard AI — Multi-Tenant Organization Management Routes
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import AuditEvent, Organization, User
from schemas import OrganizationCreate, OrganizationResponse, OrganizationUpdate
from utils.auth import get_current_user, get_tenant_org_id, require_roles

router = APIRouter(prefix="/api/v1/organizations", tags=["Organization Multi-Tenancy"])


@router.get("", response_model=List[OrganizationResponse])
async def list_organizations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Super admin sees all organizations; tenant users see only their own."""
    if (current_user.role or "").lower() == "super_admin":
        return db.query(Organization).all()
    if not current_user.organization_id:
        return []
    return db.query(Organization).filter(Organization.id == current_user.organization_id).all()


@router.get("/current", response_model=OrganizationResponse)
async def get_current_organization(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found.")
    return org


@router.put("/current", response_model=OrganizationResponse)
async def update_current_organization(
    req: OrganizationUpdate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found.")

    for field, value in req.model_dump(exclude_unset=True).items():
        setattr(org, field, value)

    db.add(
        AuditEvent(
            organization_id=org_id,
            action="ORGANIZATION_UPDATED",
            category="ORGANIZATION_SETTINGS",
            details=f"Organization profile '{org.name}' updated by {current_user.name}.",
            operator_id=current_user.id,
            operator_name=current_user.name,
            target_resource_type="ORGANIZATION",
            target_resource_id=org.id,
        )
    )
    db.commit()
    db.refresh(org)
    return org


@router.get("/{org_id}", response_model=OrganizationResponse)
async def get_organization(
    org_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if (current_user.role or "").lower() != "super_admin" and current_user.organization_id != org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cross-tenant access denied.")
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found.")
    return org


@router.post("", response_model=OrganizationResponse, status_code=status.HTTP_201_CREATED)
async def create_organization(
    req: OrganizationCreate,
    current_user: User = Depends(require_roles(["super_admin"])),
    db: Session = Depends(get_db),
):
    org = Organization(
        name=req.name,
        category=req.category,
        subscription_plan=req.subscription_plan,
        status=req.status,
        contact_email=req.contact_email,
    )
    db.add(org)
    db.commit()
    db.refresh(org)
    return org


@router.patch("/{org_id}/status")
async def toggle_organization_status(
    org_id: str,
    status_str: str,
    current_user: User = Depends(require_roles(["super_admin"])),
    db: Session = Depends(get_db),
):
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found.")
    org.status = status_str
    db.commit()
    return {"id": org.id, "name": org.name, "status": org.status}
