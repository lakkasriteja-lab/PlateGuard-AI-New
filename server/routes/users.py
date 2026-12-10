"""
PlateGuard AI — User Management Routes
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import AuditEvent, User
from schemas import UserCreate, UserResponse
from utils.auth import get_current_user, get_tenant_org_id, hash_password, require_roles

router = APIRouter(prefix="/api/v1/users", tags=["Users & Staff"])


@router.get("", response_model=List[UserResponse])
async def list_users(
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if (current_user.role or "").lower() == "super_admin":
        return db.query(User).filter(User.organization_id == org_id).all()
    return db.query(User).filter(User.organization_id == org_id).all()


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    req: UserCreate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    email = req.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists.",
        )

    role = req.role.lower()
    if role not in ("admin", "operator"):
        role = "operator"

    user = User(
        organization_id=org_id,
        name=req.name.strip(),
        email=email,
        password_hash=hash_password(req.password),
        role=role,
        is_active=True,
    )
    db.add(user)
    db.add(
        AuditEvent(
            organization_id=org_id,
            action="USER_CREATED",
            category="USER_MANAGEMENT",
            details=f"Created {role} user '{user.email}' by {current_user.name}.",
            operator_id=current_user.id,
            operator_name=current_user.name,
            target_resource_type="USER",
            target_resource_id=user.id,
        )
    )
    db.commit()
    db.refresh(user)
    return user
