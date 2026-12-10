"""
PlateGuard AI — Intelligent Access Control & Zero-Trust Barrier Decision Routes
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from models import AccessEvent, AccessPolicy, AuditEvent, User
from schemas import (
    AccessEvaluateRequest,
    AccessEventResponse,
    AccessPolicyResponse,
    AccessPolicyUpdate,
)
from services.access_engine import AccessDecisionEngine
from utils.auth import get_current_user, get_tenant_org_id, require_roles

router = APIRouter(prefix="/api/v1/access", tags=["Intelligent Access Control"])


@router.get("/policy", response_model=AccessPolicyResponse)
async def get_access_policy(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """Retrieve active access policy configuration for current organization."""
    policy = AccessDecisionEngine.get_or_create_policy(db, org_id)
    db.commit()
    db.refresh(policy)
    return policy


@router.put("/policy", response_model=AccessPolicyResponse)
async def update_access_policy(
    req: AccessPolicyUpdate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    """Update tenant zero-trust access control policy rules."""
    policy = AccessDecisionEngine.get_or_create_policy(db, org_id)
    update_data = req.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(policy, field, value)

    db.add(
        AuditEvent(
            organization_id=org_id,
            action="POLICY_UPDATED",
            category="ACCESS_CONTROL",
            details=f"Access policy '{policy.name}' rules updated by {current_user.name}.",
            operator_id=current_user.id,
            operator_name=current_user.name,
            target_resource_type="ACCESS_POLICY",
            target_resource_id=policy.id,
        )
    )
    db.commit()
    db.refresh(policy)
    return policy


@router.post("/evaluate", response_model=AccessEventResponse)
async def evaluate_access(
    req: AccessEvaluateRequest,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Execute the 12-step IEEE Vehicle-Centric Access Decision Engine."""
    access_event = AccessDecisionEngine.evaluate(
        db=db,
        organization_id=org_id,
        plate_number=req.plate_number,
        gate_id=req.gate_id or "MAIN_GATE",
        gate_lane=req.gate_lane or "Lane 1",
        camera_id=req.camera_id,
        ocr_confidence=req.ocr_confidence or 95.0,
        operator_id=req.operator_id or current_user.id,
        operator_name=current_user.name or "Autonomous ANPR",
    )
    db.commit()
    db.refresh(access_event)
    return access_event


@router.get("/events", response_model=List[AccessEventResponse])
async def list_access_events(
    decision: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """Retrieve filterable chronological access decision logs with pagination."""
    query = db.query(AccessEvent).filter(AccessEvent.organization_id == org_id)
    if decision and decision != "ALL":
        query = query.filter(AccessEvent.decision == decision)

    return query.order_by(AccessEvent.timestamp.desc()).offset(offset).limit(limit).all()
