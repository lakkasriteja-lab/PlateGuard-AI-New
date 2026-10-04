"""
PlateGuard AI — Authentication Routes
Endpoints for User Login, Registration, Session Profiles, and 1-Click Role Switching.
"""

from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from datetime import timedelta
from typing import Optional

from database import get_db
from models import User, Organization
from schemas import UserLoginRequest, UserRegisterRequest, DemoLoginRequest, AuthResponse, UserResponse
from utils.auth import hash_password, verify_password, create_access_token, get_current_user
from utils.rate_limiter import rate_limit

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication & RBAC"])


@router.post("/login", response_model=AuthResponse, dependencies=[Depends(rate_limit(max_requests=20, window_seconds=60))])
async def login(req: UserLoginRequest, db: Session = Depends(get_db)):
    """
    Authenticate user with email and password.
    Returns signed JWT access token and user profile.
    Protected by 20 requests/minute brute-force sliding window limiter.
    """
    user = db.query(User).filter(User.email == req.email.lower()).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account has been suspended.",
        )

    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role, "org_id": user.organization_id})
    org_dict = None
    if user.organization:
        org_dict = {
            "id": user.organization.id,
            "name": user.organization.name,
            "category": user.organization.category,
            "subscriptionPlan": user.organization.subscription_plan,
            "status": user.organization.status,
        }

    return {
        "token": token,
        "user": user,
        "organization": org_dict,
    }


@router.post("/demo-login", response_model=AuthResponse)
async def demo_login(req: DemoLoginRequest, db: Session = Depends(get_db)):
    """
    1-Click Fast Evaluation Demo Login for Super Admin, Admin, and Operator roles.
    """
    role_key = req.role.lower()
    user = None
    if role_key == "super_admin":
        user = db.query(User).filter(User.role == "super_admin").first()
    elif req.org_id:
        user = db.query(User).filter(User.role == role_key, User.organization_id == req.org_id).first()
    
    if not user:
        user = db.query(User).filter(User.role == role_key).first()

    if not user:
        # Create on demand if not present
        user = User(
            name=f"Demo {role_key.capitalize()}",
            email=f"{role_key}@demo.plateguard.ai",
            password_hash=hash_password("demo123"),
            role=role_key,
            organization_id=req.org_id if role_key != "super_admin" else None,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role, "org_id": user.organization_id})
    org_dict = None
    if user.organization:
        org_dict = {
            "id": user.organization.id,
            "name": user.organization.name,
            "category": user.organization.category,
            "subscriptionPlan": user.organization.subscription_plan,
            "status": user.organization.status,
        }
    elif req.org_id:
        org = db.query(Organization).filter(Organization.id == req.org_id).first()
        if org:
            org_dict = {
                "id": org.id,
                "name": org.name,
                "category": org.category,
                "subscriptionPlan": org.subscription_plan,
                "status": org.status,
            }

    return {
        "token": token,
        "user": user,
        "organization": org_dict,
    }


@router.post("/register", response_model=AuthResponse, dependencies=[Depends(rate_limit(max_requests=10, window_seconds=60))])
async def register(req: UserRegisterRequest, db: Session = Depends(get_db)):
    """
    Onboard a new organization and create its primary Administrator account.
    Protected by 10 requests/minute rate limiter.
    """
    existing_user = db.query(User).filter(User.email == req.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    # 1. Create Organization
    org = Organization(
        name=req.organization_name,
        category=req.category or "Campus",
        subscription_plan=req.subscription_plan or "Pro",
        status="active",
        contact_email=req.email.lower(),
    )
    db.add(org)
    db.flush()

    # 2. Create Admin User
    user = User(
        organization_id=org.id,
        name=req.name,
        email=req.email.lower(),
        password_hash=hash_password(req.password),
        role="admin",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    db.refresh(org)

    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role, "org_id": org.id})

    return {
        "token": token,
        "user": user,
        "organization": {
            "id": org.id,
            "name": org.name,
            "category": org.category,
            "subscriptionPlan": org.subscription_plan,
            "status": org.status,
        },
    }


@router.get("/me")
async def get_my_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Retrieve authenticated user profile and active organization context.
    """
    org_dict = None
    if current_user.organization:
        org_dict = {
            "id": current_user.organization.id,
            "name": current_user.organization.name,
            "category": current_user.organization.category,
            "subscriptionPlan": current_user.organization.subscription_plan,
            "status": current_user.organization.status,
        }
    return {
        "user": current_user,
        "organization": org_dict,
    }
