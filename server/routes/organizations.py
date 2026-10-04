"""
PlateGuard AI — Multi-Tenant Organization Management Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import Organization, User
from schemas import OrganizationCreate, OrganizationResponse
from utils.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/v1/organizations", tags=["Organization Multi-Tenancy"])


@router.get("", response_model=List[OrganizationResponse])
async def list_organizations(db: Session = Depends(get_db)):
    """
    List all registered multi-tenant organizations.
    """
    orgs = db.query(Organization).all()
    return orgs


@router.get("/{org_id}", response_model=OrganizationResponse)
async def get_organization(org_id: str, db: Session = Depends(get_db)):
    """
    Retrieve specific organization profile.
    """
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found.")
    return org


@router.post("", response_model=OrganizationResponse)
async def create_organization(
    req: OrganizationCreate,
    current_user: User = Depends(require_roles(["super_admin"])),
    db: Session = Depends(get_db),
):
    """
    Super Admin: Onboard a new organization tenant.
    """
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
    """
    Super Admin: Activate, Suspend, or Disable an organization.
    """
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found.")
    org.status = status_str
    db.commit()
    return {"id": org.id, "name": org.name, "status": org.status}
