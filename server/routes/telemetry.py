"""
PlateGuard AI — Real-Time Operational Telemetry & Analytics Routes
Calculates genuine telemetry aggregated directly from PostgreSQL entities with zero fabricated offsets.
"""

from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from models import (
    AccessEvent,
    Alert,
    Camera,
    EntryExitEvent,
    ParkingEvent,
    RecognitionEvent,
    Vehicle,
    VehiclePresence,
)
from services.parking_service import ParkingService
from services.security_service import ACTIVE_ALERT_STATUSES
from utils.auth import get_tenant_org_id

router = APIRouter(prefix="/api/v1/telemetry", tags=["Operational Telemetry & Analytics"])


def _resolve_window(time_filter: str) -> tuple[datetime, datetime]:
    now = datetime.utcnow()
    tf = (time_filter or "TODAY").upper()
    if tf == "YESTERDAY":
        start = (now - timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        end = start + timedelta(days=1)
    elif tf in ("7_DAYS", "LAST_7_DAYS", "7D"):
        start = now - timedelta(days=7)
        end = now + timedelta(minutes=1)
    elif tf in ("30_DAYS", "LAST_30_DAYS", "30D"):
        start = now - timedelta(days=30)
        end = now + timedelta(minutes=1)
    elif tf == "ALL":
        start = datetime(2000, 1, 1)
        end = now + timedelta(days=1)
    else:  # TODAY
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        end = now + timedelta(days=1)
    return start, end


@router.get("/snapshot")
async def get_operational_snapshot(
    time_filter: str = "TODAY",
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """Compute genuine operational telemetry snapshot directly from database records."""
    window_start, window_end = _resolve_window(time_filter)

    registered_vehicles = db.query(Vehicle).filter(Vehicle.organization_id == org_id).count()
    vehicles_inside_count = (
        db.query(VehiclePresence)
        .filter(VehiclePresence.organization_id == org_id, VehiclePresence.status == "INSIDE")
        .count()
    )

    entries_count = (
        db.query(EntryExitEvent)
        .filter(
            EntryExitEvent.organization_id == org_id,
            EntryExitEvent.movement_type == "ENTRY",
            EntryExitEvent.timestamp >= window_start,
            EntryExitEvent.timestamp <= window_end,
        )
        .count()
    )
    exits_count = (
        db.query(EntryExitEvent)
        .filter(
            EntryExitEvent.organization_id == org_id,
            EntryExitEvent.movement_type == "EXIT",
            EntryExitEvent.timestamp >= window_start,
            EntryExitEvent.timestamp <= window_end,
        )
        .count()
    )

    parking_stats = ParkingService.get_stats(db, org_id)

    access_events = (
        db.query(AccessEvent)
        .filter(
            AccessEvent.organization_id == org_id,
            AccessEvent.timestamp >= window_start,
            AccessEvent.timestamp <= window_end,
        )
        .all()
    )
    recognitions = (
        db.query(RecognitionEvent)
        .filter(
            RecognitionEvent.organization_id == org_id,
            RecognitionEvent.timestamp >= window_start,
            RecognitionEvent.timestamp <= window_end,
        )
        .all()
    )

    valid_recs = [r for r in recognitions if not r.no_plate_found]
    total_scans = len(recognitions) if recognitions else len(access_events)
    avg_conf = (
        round(sum(r.overall_confidence for r in valid_recs) / len(valid_recs), 1)
        if valid_recs
        else (
            round(sum(e.ocr_confidence for e in access_events) / len(access_events), 1)
            if access_events
            else 0.0
        )
    )
    avg_rec_latency = (
        round(sum(r.inference_latency_ms for r in recognitions) / len(recognitions), 2)
        if recognitions
        else 0.0
    )

    allowed = sum(1 for e in access_events if e.decision == "ALLOW")
    denied = sum(1 for e in access_events if e.decision == "DENY")

    cameras = db.query(Camera).filter(Camera.organization_id == org_id).all()
    total_cameras = len(cameras)
    online_cameras = sum(1 for c in cameras if c.status == "ONLINE")
    degraded_cameras = sum(1 for c in cameras if c.status == "DEGRADED")
    offline_cameras = sum(1 for c in cameras if c.status == "OFFLINE")
    stopped_cameras = sum(1 for c in cameras if c.status == "STOPPED")
    total_queue_depth = sum(c.queue_depth or 0 for c in cameras)
    total_overflows = sum(c.overflow_count or 0 for c in cameras)
    avg_cam_latency = (
        round(sum(c.avg_latency_ms or 0.0 for c in cameras) / total_cameras, 1)
        if total_cameras > 0
        else 0.0
    )

    open_alerts = (
        db.query(Alert)
        .filter(Alert.organization_id == org_id, Alert.status.in_(ACTIVE_ALERT_STATUSES))
        .all()
    )
    critical_alerts = sum(1 for a in open_alerts if a.severity == "CRITICAL")

    system_health = "OPERATIONAL"
    if offline_cameras > 0 and online_cameras == 0 and total_cameras > 0:
        system_health = "OFFLINE"
    elif offline_cameras > 0 or degraded_cameras > 0 or critical_alerts > 0:
        system_health = "DEGRADED"

    return {
        "organizationId": org_id,
        "timeFilter": time_filter,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "registeredVehicles": registered_vehicles,
        "vehiclesInside": vehicles_inside_count,
        "inboundEntries": entries_count,
        "outboundExits": exits_count,
        "activeAlerts": len(open_alerts),
        "criticalAlerts": critical_alerts,
        "parking": parking_stats,
        "anpr": {
            "totalScans": total_scans,
            "successfulScans": len(valid_recs),
            "averageConfidence": avg_conf,
            "averageLatencyMs": avg_rec_latency,
            "allowedDecisions": allowed,
            "deniedDecisions": denied,
        },
        "cameras": {
            "total": total_cameras,
            "online": online_cameras,
            "degraded": degraded_cameras,
            "offline": offline_cameras,
            "stopped": stopped_cameras,
            "totalQueueDepth": total_queue_depth,
            "totalOverflowEvents": total_overflows,
            "averageLatencyMs": avg_cam_latency,
        },
        "systemHealth": system_health,
    }


@router.get("/throughput")
async def get_hourly_throughput(
    time_filter: str = "TODAY",
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    window_start, window_end = _resolve_window(time_filter)
    events = (
        db.query(EntryExitEvent)
        .filter(
            EntryExitEvent.organization_id == org_id,
            EntryExitEvent.timestamp >= window_start,
            EntryExitEvent.timestamp <= window_end,
        )
        .all()
    )

    buckets = [f"{h:02d}:00" for h in range(0, 24, 2)]
    hourly_data = []
    for b in buckets:
        b_hour = int(b.split(":")[0])
        in_count = 0
        out_count = 0
        for e in events:
            if e.timestamp and (e.timestamp.hour == b_hour or e.timestamp.hour == b_hour + 1):
                if e.movement_type == "ENTRY":
                    in_count += 1
                elif e.movement_type == "EXIT":
                    out_count += 1
        hourly_data.append({
            "hour": b,
            "inbound": in_count,
            "outbound": out_count,
            "total": in_count + out_count,
        })

    return hourly_data


@router.get("/gate-activity")
async def get_gate_activity(
    time_filter: str = "TODAY",
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    window_start, window_end = _resolve_window(time_filter)
    events = (
        db.query(EntryExitEvent)
        .filter(
            EntryExitEvent.organization_id == org_id,
            EntryExitEvent.timestamp >= window_start,
            EntryExitEvent.timestamp <= window_end,
        )
        .all()
    )
    gates = {}
    for e in events:
        g = e.gate_name or e.gate_id or "Main Gate"
        if g not in gates:
            gates[g] = {"gateName": g, "inbound": 0, "outbound": 0, "total": 0}
        if e.movement_type == "ENTRY":
            gates[g]["inbound"] += 1
        elif e.movement_type == "EXIT":
            gates[g]["outbound"] += 1
        gates[g]["total"] += 1

    return list(gates.values())


@router.get("/feed")
async def get_recent_activity_feed(
    limit: int = Query(20, ge=1, le=100),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """Unified multi-domain recent activity feed from PostgreSQL."""
    feed = []
    for e in (
        db.query(EntryExitEvent)
        .filter(EntryExitEvent.organization_id == org_id)
        .order_by(EntryExitEvent.timestamp.desc())
        .limit(limit)
        .all()
    ):
        feed.append({
            "id": e.id,
            "domain": "MOVEMENT",
            "plateNumber": e.plate_number,
            "title": f"{e.movement_type} @ {e.gate_name}",
            "detail": e.access_reason or e.access_decision,
            "status": e.access_decision,
            "timestamp": e.timestamp.isoformat() if e.timestamp else None,
        })

    for a in (
        db.query(AccessEvent)
        .filter(AccessEvent.organization_id == org_id)
        .order_by(AccessEvent.timestamp.desc())
        .limit(limit)
        .all()
    ):
        feed.append({
            "id": a.id,
            "domain": "ACCESS",
            "plateNumber": a.plate_number,
            "title": f"Access {a.decision} ({a.reason_code})",
            "detail": a.reason_message or "",
            "status": a.decision,
            "timestamp": a.timestamp.isoformat() if a.timestamp else None,
        })

    for al in (
        db.query(Alert)
        .filter(Alert.organization_id == org_id)
        .order_by(Alert.created_at.desc())
        .limit(limit)
        .all()
    ):
        feed.append({
            "id": al.id,
            "domain": "ALERT",
            "plateNumber": al.plate_number or "-",
            "title": al.title,
            "detail": al.description or "",
            "status": al.status,
            "severity": al.severity,
            "timestamp": al.created_at.isoformat() if al.created_at else None,
        })

    feed.sort(key=lambda x: x.get("timestamp") or "", reverse=True)
    return feed[:limit]


@router.get("/analytics")
async def get_analytics_breakdown(
    time_filter: str = "7_DAYS",
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """Genuine DB-computed analytics distributions (vehicle classes, confidence, dwell, revenue)."""
    window_start, window_end = _resolve_window(time_filter)

    vehicles = db.query(Vehicle).filter(Vehicle.organization_id == org_id).all()
    vtype_counts: dict[str, int] = {}
    for v in vehicles:
        vt = (v.vehicle_type or "CAR").upper()
        vtype_counts[vt] = vtype_counts.get(vt, 0) + 1
    vehicle_type_breakdown = [{"name": k, "value": v} for k, v in sorted(vtype_counts.items())]

    recs = (
        db.query(RecognitionEvent)
        .filter(
            RecognitionEvent.organization_id == org_id,
            RecognitionEvent.timestamp >= window_start,
            RecognitionEvent.timestamp <= window_end,
        )
        .all()
    )
    conf_buckets = {"95-100%": 0, "85-94%": 0, "70-84%": 0, "<70%": 0, "No Plate": 0}
    for r in recs:
        if r.no_plate_found:
            conf_buckets["No Plate"] += 1
        elif r.overall_confidence >= 95:
            conf_buckets["95-100%"] += 1
        elif r.overall_confidence >= 85:
            conf_buckets["85-94%"] += 1
        elif r.overall_confidence >= 70:
            conf_buckets["70-84%"] += 1
        else:
            conf_buckets["<70%"] += 1
    confidence_distribution = [{"range": k, "count": v} for k, v in conf_buckets.items()]

    exits = (
        db.query(EntryExitEvent)
        .filter(
            EntryExitEvent.organization_id == org_id,
            EntryExitEvent.movement_type == "EXIT",
            EntryExitEvent.timestamp >= window_start,
            EntryExitEvent.timestamp <= window_end,
        )
        .all()
    )
    dwells = [e.duration_minutes for e in exits if e.duration_minutes is not None]
    avg_dwell_minutes = round(sum(dwells) / len(dwells), 1) if dwells else 0.0

    parking_events = (
        db.query(ParkingEvent)
        .filter(
            ParkingEvent.organization_id == org_id,
            ParkingEvent.event_type == "RELEASE",
            ParkingEvent.timestamp >= window_start,
            ParkingEvent.timestamp <= window_end,
        )
        .all()
    )
    total_fee_revenue = round(sum(p.fee_amount or 0.0 for p in parking_events), 2)

    access_events = (
        db.query(AccessEvent)
        .filter(
            AccessEvent.organization_id == org_id,
            AccessEvent.timestamp >= window_start,
            AccessEvent.timestamp <= window_end,
        )
        .all()
    )
    decision_breakdown = [
        {"decision": "ALLOW", "count": sum(1 for a in access_events if a.decision == "ALLOW")},
        {"decision": "DENY", "count": sum(1 for a in access_events if a.decision == "DENY")},
    ]

    return {
        "organizationId": org_id,
        "timeFilter": time_filter,
        "totalRegisteredVehicles": len(vehicles),
        "totalRecognitions": len(recs),
        "avgDwellMinutes": avg_dwell_minutes,
        "totalParkingRevenue": total_fee_revenue,
        "vehicleTypeBreakdown": vehicle_type_breakdown,
        "confidenceDistribution": confidence_distribution,
        "decisionBreakdown": decision_breakdown,
    }
