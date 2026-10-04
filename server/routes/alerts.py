"""
PlateGuard AI — Security Alerts & Threat Lifecycle Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import re

from database import get_db
from models import Alert, AuditEvent, Notification, User
from schemas import AlertCreate, AlertStatusUpdate, AlertResponse
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/alerts", tags=["Security Alerts & Threats"])


def normalize_plate(plate: str) -> str:
    if not plate:
        return ""
    return re.sub(r"[^A-Z0-9]", "", str(plate).upper())


@router.get("", response_model=List[AlertResponse])
async def list_alerts(
    status_filter: Optional[str] = Query(None, alias="status"),
    severity: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List security alerts with filterable lifecycle status, severity, and limit/offset pagination.
    """
    query = db.query(Alert).filter(Alert.organization_id == org_id)

    if status_filter and status_filter != "ALL":
        query = query.filter(Alert.status == status_filter)
    if severity and severity != "ALL":
        query = query.filter(Alert.severity == severity)

    return query.order_by(Alert.created_at.desc()).offset(offset).limit(limit).all()


@router.get("/metrics/summary")
async def get_alert_metrics(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Compute real-time security alerts KPI rollup for executive and operator dashboards.
    """
    alerts = db.query(Alert).filter(Alert.organization_id == org_id).all()
    
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    alerts_today = sum(1 for a in alerts if a.created_at >= today_start)
    
    open_alerts = sum(1 for a in alerts if a.status in ["OPEN", "ACKNOWLEDGED", "INVESTIGATING"])
    critical_alerts = sum(1 for a in alerts if a.severity == "CRITICAL" and a.status in ["OPEN", "ACKNOWLEDGED", "INVESTIGATING"])
    high_alerts = sum(1 for a in alerts if a.severity == "HIGH" and a.status in ["OPEN", "ACKNOWLEDGED", "INVESTIGATING"])

    return {
        "totalAlerts": len(alerts),
        "openAlerts": open_alerts,
        "criticalAlerts": critical_alerts,
        "highAlerts": high_alerts,
        "alertsToday": alerts_today,
    }


@router.get("/{alert_id}", response_model=AlertResponse)
async def get_alert(
    alert_id: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Retrieve single security incident dossier with full evidence payload.
    """
    alert = db.query(Alert).filter(
        Alert.id == alert_id,
        Alert.organization_id == org_id,
    ).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")
    return alert


@router.post("", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
async def create_alert(
    req: AlertCreate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Manually flag a security incident or create automated alert.
    """
    normalized = normalize_plate(req.plate_number) if req.plate_number else None
    
    alert = Alert(
        organization_id=org_id,
        event_type=req.event_type,
        severity=req.severity,
        status="OPEN",
        title=req.title,
        description=req.description,
        plate_number=req.plate_number,
        normalized_plate=normalized,
        gate_id=req.gate_id,
        camera_id=req.camera_id,
        evidence_data=req.evidence_data,
        assigned_to=current_user.name,
    )
    db.add(alert)

    # Log audit event
    audit_evt = AuditEvent(
        organization_id=org_id,
        action="ALERT_CREATED",
        category="SECURITY_OPERATIONS",
        details=f"Security alert created: {req.title} (Severity: {req.severity})",
        operator_id=current_user.id,
        operator_name=current_user.name,
        target_resource_type="ALERT",
        target_resource_id=alert.id,
    )
    db.add(audit_evt)

    db.commit()
    db.refresh(alert)
    return alert


@router.patch("/{alert_id}/status", response_model=AlertResponse)
async def update_alert_status(
    alert_id: str,
    req: AlertStatusUpdate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Transition alert lifecycle status:
    OPEN -> ACKNOWLEDGED -> INVESTIGATING -> RESOLVED / DISMISSED / ESCALATED.
    """
    alert = db.query(Alert).filter(
        Alert.id == alert_id,
        Alert.organization_id == org_id,
    ).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")

    new_status = req.status.upper()
    alert.status = new_status
    if req.investigation_notes:
        alert.investigation_notes = req.investigation_notes
    if req.assigned_to:
        alert.assigned_to = req.assigned_to

    if new_status == "ACKNOWLEDGED":
        alert.acknowledged_at = datetime.utcnow()
    elif new_status in ["RESOLVED", "DISMISSED"]:
        alert.resolved_at = datetime.utcnow()

    # Log audit event
    audit_evt = AuditEvent(
        organization_id=org_id,
        action=f"ALERT_{new_status}",
        category="SECURITY_OPERATIONS",
        details=f"Alert {alert.id} status changed to {new_status} by {current_user.name}.",
        operator_id=current_user.id,
        operator_name=current_user.name,
        target_resource_type="ALERT",
        target_resource_id=alert.id,
    )
    db.add(audit_evt)

    db.commit()
    db.refresh(alert)
    return alert
