"""
PlateGuard AI — Audit Reports & CSV Data Export Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from sqlalchemy.orm import Session
from typing import List, Optional
import io
import csv
from datetime import datetime

from database import get_db
from models import AuditEvent, EntryExitEvent, AccessEvent, Vehicle, Alert
from schemas import AuditEventResponse
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/reports", tags=["Reports & CSV Export"])


@router.get("/audit-logs", response_model=List[AuditEventResponse])
async def get_report_audit_logs(
    category: Optional[str] = None,
    limit: int = Query(100, le=1000),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Fetch filterable audit trail records for compliance reporting.
    """
    query = db.query(AuditEvent).filter(AuditEvent.organization_id == org_id)
    if category and category != "ALL":
        query = query.filter(AuditEvent.category == category)
    return query.order_by(AuditEvent.timestamp.desc()).limit(limit).all()


@router.get("/export/csv")
async def export_audit_csv(
    report_type: str = "AUDIT_LOGS",  # AUDIT_LOGS, MOVEMENTS, ACCESS_EVENTS, ALERTS
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Generate and stream RFC-4180 compliant CSV export file.
    """
    output = io.StringIO()
    writer = csv.writer(output, quoting=csv.QUOTE_MINIMAL)

    if report_type == "MOVEMENTS":
        writer.writerow(["Event ID", "Timestamp", "Plate Number", "Movement", "Gate", "Lane", "Decision", "Slot"])
        records = db.query(EntryExitEvent).filter(EntryExitEvent.organization_id == org_id).all()
        for r in records:
            writer.writerow([
                r.id,
                r.timestamp.isoformat() if r.timestamp else "",
                r.plate_number,
                r.movement_type,
                r.gate_name or r.gate_id,
                r.lane,
                r.access_decision,
                r.slot_number or "N/A",
            ])
    elif report_type == "ALERTS":
        writer.writerow(["Alert ID", "Timestamp", "Type", "Severity", "Status", "Plate Number", "Title", "Description"])
        records = db.query(Alert).filter(Alert.organization_id == org_id).all()
        for r in records:
            writer.writerow([
                r.id,
                r.created_at.isoformat() if r.created_at else "",
                r.event_type,
                r.severity,
                r.status,
                r.plate_number or "N/A",
                r.title,
                r.description or "",
            ])
    else:  # AUDIT_LOGS
        writer.writerow(["Log ID", "Timestamp", "Action", "Category", "Operator", "Details", "Target Resource"])
        records = db.query(AuditEvent).filter(AuditEvent.organization_id == org_id).all()
        for r in records:
            writer.writerow([
                r.id,
                r.timestamp.isoformat() if r.timestamp else "",
                r.action,
                r.category,
                r.operator_name,
                r.details or "",
                f"{r.target_resource_type}:{r.target_resource_id}" if r.target_resource_type else "N/A",
            ])

    csv_content = output.getvalue()
    filename = f"plateguard_export_{report_type.lower()}_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"

    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
        },
    )


@router.get("/telemetry-summary")
async def get_telemetry_summary(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Fetch consolidated executive rollup for printable official summary reports.
    """
    total_vehicles = db.query(Vehicle).filter(Vehicle.organization_id == org_id).count()
    total_movements = db.query(EntryExitEvent).filter(EntryExitEvent.organization_id == org_id).count()
    total_alerts = db.query(Alert).filter(Alert.organization_id == org_id).count()
    total_audits = db.query(AuditEvent).filter(AuditEvent.organization_id == org_id).count()

    return {
        "organizationId": org_id,
        "generatedAt": datetime.utcnow().isoformat() + "Z",
        "totalVehiclesRegistered": total_vehicles,
        "totalMovementsRecorded": total_movements,
        "totalSecurityAlerts": total_alerts,
        "totalAuditEvents": total_audits,
    }
