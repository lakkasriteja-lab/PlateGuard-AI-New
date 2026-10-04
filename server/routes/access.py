"""
PlateGuard AI — Intelligent Access Control & Zero-Trust Barrier Decision Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
import re

from database import get_db
from models import AccessPolicy, AccessEvent, Vehicle, User, Alert, Notification, AuditEvent
from schemas import AccessPolicyResponse, AccessPolicyUpdate, AccessEvaluateRequest, AccessEventResponse
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/access", tags=["Intelligent Access Control"])


def normalize_plate(plate: str) -> str:
    if not plate:
        return ""
    return re.sub(r"[^A-Z0-9]", "", str(plate).upper())


@router.get("/policy", response_model=AccessPolicyResponse)
async def get_access_policy(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Retrieve active zero-trust access policy configuration for current organization.
    """
    policy = db.query(AccessPolicy).filter(AccessPolicy.organization_id == org_id).first()
    if not policy:
        # Create default policy if absent
        policy = AccessPolicy(
            organization_id=org_id,
            name="Default Organization Access Policy",
            allow_whitelist=True,
            allow_registered=True,
            allow_visitors=True,
            block_blacklist=True,
            block_suspended=True,
        )
        db.add(policy)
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
    """
    Update tenant zero-trust access control policy rules.
    """
    policy = db.query(AccessPolicy).filter(AccessPolicy.organization_id == org_id).first()
    if not policy:
        policy = AccessPolicy(organization_id=org_id)
        db.add(policy)

    update_data = req.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(policy, field, value)

    # Log audit event
    audit_evt = AuditEvent(
        organization_id=org_id,
        action="POLICY_UPDATED",
        category="ACCESS_CONTROL",
        details=f"Access policy '{policy.name}' rules updated by {current_user.name}.",
        operator_id=current_user.id,
        operator_name=current_user.name,
    )
    db.add(audit_evt)

    db.commit()
    db.refresh(policy)
    return policy


@router.post("/evaluate", response_model=AccessEventResponse)
async def evaluate_access(
    req: AccessEvaluateRequest,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Zero-Trust Access Evaluation Pipeline:
    1. Look up vehicle in tenant directory
    2. Evaluate whitelist, blacklist, suspended, and policy rules
    3. Generate immutable AccessEvent audit log
    4. Automatically trigger security alert if access is DENIED or threat detected
    """
    normalized = normalize_plate(req.plate_number)
    vehicle = db.query(Vehicle).filter(
        Vehicle.organization_id == org_id,
        Vehicle.normalized_plate == normalized,
    ).first()

    policy = db.query(AccessPolicy).filter(AccessPolicy.organization_id == org_id).first()
    if not policy:
        policy = AccessPolicy(organization_id=org_id)
        db.add(policy)
        db.flush()

    decision = "ALLOW"
    reason_code = "POLICY_PASS"
    reason_message = "Vehicle authorized for entry."

    current_hour = datetime.utcnow().hour

    if vehicle:
        # Check Blacklist
        if vehicle.classification == "BLACKLIST" or vehicle.access_status == "RESTRICTED":
            decision = "DENY"
            reason_code = "BLACKLISTED_VEHICLE"
            reason_message = f"CRITICAL: Vehicle {vehicle.plate_number} is blacklisted / restricted."
        # Check Suspended
        elif vehicle.access_status == "SUSPENDED":
            decision = "DENY"
            reason_code = "SUSPENDED_ACCESS"
            reason_message = f"Vehicle access is currently suspended."
        # Check After-Hours Policy
        elif policy.after_hours_restriction and (current_hour < policy.start_hour or current_hour >= policy.end_hour):
            if vehicle.category not in ["EMERGENCY", "VIP"]:
                decision = "DENY"
                reason_code = "AFTER_HOURS_RESTRICTION"
                reason_message = f"Access denied outside operating hours ({policy.start_hour}:00 - {policy.end_hour}:00)."
        elif vehicle.classification in ["WHITELIST", "VIP"] or vehicle.category in ["EMPLOYEE", "RESIDENT", "VIP", "EMERGENCY"]:
            decision = "ALLOW"
            reason_code = "AUTHORIZED_VEHICLE"
            reason_message = f"Access granted for registered {vehicle.category} vehicle."
    else:
        # Unregistered Vehicle
        if not policy.allow_visitors:
            decision = "DENY"
            reason_code = "VISITORS_NOT_PERMITTED"
            reason_message = "Unregistered visitors are prohibited under current perimeter policy."
        else:
            decision = "ALLOW"
            reason_code = "VISITOR_PERMITTED"
            reason_message = "Standard visitor clearance granted."

    # Persist Access Event
    access_event = AccessEvent(
        organization_id=org_id,
        plate_number=req.plate_number,
        normalized_plate=normalized,
        decision=decision,
        reason_code=reason_code,
        reason_message=reason_message,
        gate_id=req.gate_id or "MAIN_GATE",
        gate_lane=req.gate_lane or "Lane 1",
        operator_id=req.operator_id or "autonomous",
        operator_name="Autonomous ANPR",
        ocr_confidence=req.ocr_confidence or 95.0,
        vehicle_id=vehicle.id if vehicle else None,
        camera_id=req.camera_id,
    )
    db.add(access_event)
    db.flush()

    # If DENIED, automatically generate a Security Alert
    if decision == "DENY":
        severity = "CRITICAL" if reason_code == "BLACKLISTED_VEHICLE" else "HIGH" if reason_code == "SUSPENDED_ACCESS" else "MEDIUM"
        alert = Alert(
            organization_id=org_id,
            event_type="ACCESS_DENIED",
            severity=severity,
            status="OPEN",
            title=f"Access Denied: {req.plate_number}",
            description=reason_message,
            plate_number=req.plate_number,
            normalized_plate=normalized,
            gate_id=req.gate_id or "MAIN_GATE",
            camera_id=req.camera_id,
            evidence_data={"reasonCode": reason_code, "accessEventId": access_event.id},
        )
        db.add(alert)

        # In-app notification
        notif = Notification(
            organization_id=org_id,
            type="SECURITY_ALERT",
            title=f"Security Alert: {req.plate_number} Blocked",
            message=reason_message,
            severity=severity,
            channel="IN_APP",
            status="DELIVERED",
        )
        db.add(notif)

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
    """
    Retrieve filterable chronological access decision logs with limit and offset pagination.
    """
    query = db.query(AccessEvent).filter(AccessEvent.organization_id == org_id)
    if decision and decision != "ALL":
        query = query.filter(AccessEvent.decision == decision)

    return query.order_by(AccessEvent.timestamp.desc()).offset(offset).limit(limit).all()
