"""
PlateGuard AI — Security Alerts & Threat Lifecycle Routes
"""

from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from database import get_db
from models import Alert, User
from schemas import AlertCreate, AlertResponse, AlertStatusUpdate
from services.security_service import ACTIVE_ALERT_STATUSES, SecurityAlertService
from utils.auth import get_current_user, get_tenant_org_id

router = APIRouter(prefix="/api/v1/alerts", tags=["Security Alerts & Threats"])


@router.get("", response_model=List[AlertResponse])
async def list_alerts(
    status_filter: Optional[str] = Query(None, alias="status"),
    severity: Optional[str] = None,
    event_type: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    query = db.query(Alert).filter(Alert.organization_id == org_id)

    if status_filter and status_filter != "ALL":
        sf = status_filter.upper()
        if sf in ("NEW", "OPEN"):
            query = query.filter(Alert.status.in_(["NEW", "OPEN"]))
        else:
            query = query.filter(Alert.status == sf)
    if severity and severity != "ALL":
        query = query.filter(Alert.severity == severity.upper())
    if event_type and event_type != "ALL":
        query = query.filter(Alert.event_type == event_type.upper())

    return query.order_by(Alert.created_at.desc()).offset(offset).limit(limit).all()


_ALERT_METRICS_SQL = text(
    """
    SELECT COUNT(id),
           COALESCE(SUM(CASE WHEN status IN ('NEW', 'OPEN', 'ACKNOWLEDGED') THEN 1 ELSE 0 END), 0),
           COALESCE(SUM(CASE WHEN severity = 'CRITICAL' AND status IN ('NEW', 'OPEN', 'ACKNOWLEDGED') THEN 1 ELSE 0 END), 0),
           COALESCE(SUM(CASE WHEN severity = 'HIGH' AND status IN ('NEW', 'OPEN', 'ACKNOWLEDGED') THEN 1 ELSE 0 END), 0),
           COALESCE(SUM(CASE WHEN created_at >= :today_start THEN 1 ELSE 0 END), 0)
    FROM alerts
    WHERE organization_id = :org
    """
)


@router.get("/metrics/summary")
async def get_alert_metrics(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    row = db.execute(
        _ALERT_METRICS_SQL,
        {"org": org_id, "today_start": today_start},
    ).one()
    return {
        "totalAlerts": int(row[0] or 0),
        "openAlerts": int(row[1] or 0),
        "criticalAlerts": int(row[2] or 0),
        "highAlerts": int(row[3] or 0),
        "alertsToday": int(row[4] or 0),
    }


@router.get("/{alert_id}", response_model=AlertResponse)
async def get_alert(
    alert_id: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.organization_id == org_id).first()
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
    alert, _ = SecurityAlertService.raise_or_merge_alert(
        db=db,
        organization_id=org_id,
        event_type=req.event_type,
        severity=req.severity,
        title=req.title,
        description=req.description or req.title,
        plate_number=req.plate_number,
        gate_id=req.gate_id,
        camera_id=req.camera_id,
        evidence_data=req.evidence_data,
    )
    if not alert.assigned_to:
        alert.assigned_to = current_user.name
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
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.organization_id == org_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found.")

    try:
        SecurityAlertService.transition_status(
            db=db,
            alert=alert,
            new_status=req.status,
            operator_id=current_user.id,
            operator_name=current_user.name,
            investigation_notes=req.investigation_notes,
            assigned_to=req.assigned_to,
        )
    except ValueError as err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(err))

    db.commit()
    db.refresh(alert)
    return alert
