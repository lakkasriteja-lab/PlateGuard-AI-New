"""
PlateGuard AI — User Management Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import User
from schemas import UserResponse
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/users", tags=["Users & Staff"])


@router.get("", response_model=List[UserResponse])
async def list_users(
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    List staff users scoped to the authenticated organization.
    """
    if current_user.role == "super_admin":
        return db.query(User).all()
    return db.query(User).filter(User.organization_id == org_id).all()
