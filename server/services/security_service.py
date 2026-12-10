"""
PlateGuard AI — Security Intelligence & Alert Lifecycle Service
Handles all 9 IEEE security alert conditions, duplicate open alert merging,
state transitions (NEW -> ACKNOWLEDGED -> RESOLVED / DISMISSED), and audit logging.
"""

from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session

from models import Alert, AuditEvent
from services.notification_service import NotificationService
from services.plate_utils import normalize_plate_string

VALID_ALERT_TYPES = {
    "UNKNOWN_VEHICLE",
    "ACCESS_DENIED",
    "REPEATED_ACCESS_DENIAL",
    "WATCHLIST_VEHICLE",
    "SUSPENDED_VEHICLE",
    "CAMERA_OFFLINE",
    "CAMERA_DEGRADED",
    "QUEUE_OVERFLOW",
    "UNAUTHORIZED_MOVEMENT",
}

VALID_ALERT_STATUSES = {"NEW", "ACKNOWLEDGED", "RESOLVED", "DISMISSED"}
ACTIVE_ALERT_STATUSES = ("NEW", "OPEN", "ACKNOWLEDGED")


class SecurityAlertService:
    @staticmethod
    def raise_or_merge_alert(
        db: Session,
        organization_id: str,
        event_type: str,
        severity: str,
        title: str,
        description: str,
        plate_number: Optional[str] = None,
        gate_id: Optional[str] = None,
        camera_id: Optional[str] = None,
        evidence_data: Optional[dict] = None,
        notify_channels: Optional[list[str]] = None,
    ) -> tuple[Alert, bool]:
        """
        Creates a new alert or merges into an existing open (NEW/ACKNOWLEDGED) alert
        for the same organization, condition, and vehicle (or camera).
        Returns (alert, merged_bool).
        """
        normalized_plate = normalize_plate_string(plate_number) if plate_number else None
        now = datetime.utcnow()

        query = db.query(Alert).filter(
            Alert.organization_id == organization_id,
            Alert.event_type == event_type,
            Alert.status.in_(ACTIVE_ALERT_STATUSES),
        )
        if normalized_plate:
            query = query.filter(Alert.normalized_plate == normalized_plate)
        elif camera_id:
            query = query.filter(Alert.camera_id == camera_id)
        else:
            query = query.filter(Alert.title == title)

        existing = query.order_by(Alert.created_at.desc()).first()
        if existing:
            existing.occurrence_count = (existing.occurrence_count or 1) + 1
            existing.last_seen_at = now
            existing.description = description
            if severity == "CRITICAL" or (severity == "HIGH" and existing.severity in ("LOW", "MEDIUM")):
                existing.severity = severity
            merged_evidence = dict(existing.evidence_data or {})
            if evidence_data:
                merged_evidence.update(evidence_data)
            merged_evidence["occurrenceCount"] = existing.occurrence_count
            existing.evidence_data = merged_evidence
            db.flush()
            return existing, True

        alert = Alert(
            organization_id=organization_id,
            event_type=event_type,
            severity=severity,
            status="NEW",
            title=title,
            description=description,
            plate_number=plate_number,
            normalized_plate=normalized_plate,
            gate_id=gate_id,
            camera_id=camera_id,
            evidence_data=evidence_data or {},
            occurrence_count=1,
            last_seen_at=now,
        )
        db.add(alert)
        db.flush()

        channels = notify_channels or (["IN_APP", "EMAIL", "WEBHOOK"] if severity in ("HIGH", "CRITICAL") else ["IN_APP"])
        NotificationService.dispatch(
            db=db,
            organization_id=organization_id,
            notif_type=event_type,
            title=title,
            message=description,
            severity=severity,
            channels=channels,
            metadata={
                "alertId": alert.id,
                "plateNumber": plate_number,
                "gateId": gate_id,
                "cameraId": camera_id,
            },
        )
        return alert, False

    @staticmethod
    def transition_status(
        db: Session,
        alert: Alert,
        new_status: str,
        operator_id: str,
        operator_name: str,
        investigation_notes: Optional[str] = None,
        assigned_to: Optional[str] = None,
    ) -> Alert:
        normalized_status = (new_status or "").upper()
        if normalized_status == "OPEN":
            normalized_status = "NEW"
        if normalized_status not in VALID_ALERT_STATUSES:
            raise ValueError(f"Unsupported alert status '{new_status}'. Allowed: {sorted(VALID_ALERT_STATUSES)}")

        alert.status = normalized_status
        if investigation_notes is not None:
            alert.investigation_notes = investigation_notes
        if assigned_to is not None:
            alert.assigned_to = assigned_to

        now = datetime.utcnow()
        if normalized_status == "ACKNOWLEDGED" and not alert.acknowledged_at:
            alert.acknowledged_at = now
        elif normalized_status in ("RESOLVED", "DISMISSED"):
            alert.resolved_at = now

        db.add(
            AuditEvent(
                organization_id=alert.organization_id,
                action=f"ALERT_{normalized_status}",
                category="SECURITY_OPERATIONS",
                details=f"Alert {alert.id} ({alert.event_type}) transitioned to {normalized_status} by {operator_name}.",
                operator_id=operator_id,
                operator_name=operator_name,
                target_resource_type="ALERT",
                target_resource_id=alert.id,
            )
        )
        db.flush()
        return alert
