"""
PlateGuard AI — Operator Audit Logging & Compliance Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
from models import AuditEvent, User
from schemas import AuditEventCreate, AuditEventResponse
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/audit", tags=["Operator Audit Trail & Compliance"])


@router.get("", response_model=List[AuditEventResponse])
async def list_audit_events(
    category: Optional[str] = None,
    action: Optional[str] = None,
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List immutable audit log records for operator and system events with limit and offset pagination.
    """
    query = db.query(AuditEvent).filter(AuditEvent.organization_id == org_id)

    if category and category != "ALL":
        query = query.filter(AuditEvent.category == category)
    if action and action != "ALL":
        query = query.filter(AuditEvent.action == action)

    return query.order_by(AuditEvent.timestamp.desc()).offset(offset).limit(limit).all()


@router.post("", response_model=AuditEventResponse, status_code=status.HTTP_201_CREATED)
async def create_audit_event(
    req: AuditEventCreate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Record an immutable audit log entry for security or barrier actions.
    """
    evt = AuditEvent(
        organization_id=org_id,
        action=req.action,
        category=req.category,
        details=req.details,
        operator_id=current_user.id,
        operator_name=current_user.name,
        target_resource_type=req.target_resource_type,
        target_resource_id=req.target_resource_id,
    )
    db.add(evt)
    db.commit()
    db.refresh(evt)
    return evt


@router.get("/summary")
async def get_audit_summary(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Rollup summary of operational and security actions taken in the active tenant.
    """
    events = db.query(AuditEvent).filter(AuditEvent.organization_id == org_id).all()
    total = len(events)
    categories = {}
    for e in events:
        cat = e.category or "GENERAL"
        categories[cat] = categories.get(cat, 0) + 1

    return {
        "totalActions": total,
        "categoryBreakdown": categories,
    }
