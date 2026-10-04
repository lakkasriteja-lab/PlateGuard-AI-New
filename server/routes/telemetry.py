"""
PlateGuard AI — Real-Time Operational Telemetry & Analytics Routes
Calculates genuine telemetry aggregated directly from database entities with zero fabricated offsets.
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

from database import get_db
from models import (
    VehiclePresence,
    EntryExitEvent,
    AccessEvent,
    ParkingSlot,
    Camera,
    Vehicle,
    Alert,
)
from utils.auth import get_tenant_org_id

router = APIRouter(prefix="/api/v1/telemetry", tags=["Operational Telemetry & Analytics"])


@router.get("/snapshot")
async def get_operational_snapshot(
    time_filter: str = "TODAY",
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Compute mathematical operational telemetry snapshot directly from persisted database records.
    """
    # 1. Instantaneous State (Vehicles Inside Now)
    vehicles_inside_count = db.query(VehiclePresence).filter(
        VehiclePresence.organization_id == org_id,
        VehiclePresence.status == "INSIDE",
    ).count()

    # 2. Time Window Start
    now = datetime.utcnow()
    if time_filter == "YESTERDAY":
        window_start = (now - timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        window_end = window_start + timedelta(days=1)
    elif time_filter == "7_DAYS":
        window_start = now - timedelta(days=7)
        window_end = now
    elif time_filter == "30_DAYS":
        window_start = now - timedelta(days=30)
        window_end = now
    else:  # TODAY
        window_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        window_end = now + timedelta(days=1)

    # 3. Movements in Period
    entries_count = db.query(EntryExitEvent).filter(
        EntryExitEvent.organization_id == org_id,
        EntryExitEvent.movement_type == "ENTRY",
        EntryExitEvent.timestamp >= window_start,
        EntryExitEvent.timestamp <= window_end,
    ).count()

    exits_count = db.query(EntryExitEvent).filter(
        EntryExitEvent.organization_id == org_id,
        EntryExitEvent.movement_type == "EXIT",
        EntryExitEvent.timestamp >= window_start,
        EntryExitEvent.timestamp <= window_end,
    ).count()

    # 4. Smart Parking Metrics
    slots = db.query(ParkingSlot).filter(ParkingSlot.organization_id == org_id).all()
    total_slots = len(slots)
    occupied_slots = sum(1 for s in slots if s.status == "OCCUPIED")
    available_slots = sum(1 for s in slots if s.status == "AVAILABLE")
    occupancy_rate = round((occupied_slots / total_slots * 100), 1) if total_slots > 0 else 0.0

    # 5. Access Decisions
    access_events = db.query(AccessEvent).filter(
        AccessEvent.organization_id == org_id,
        AccessEvent.timestamp >= window_start,
        AccessEvent.timestamp <= window_end,
    ).all()
    total_scans = len(access_events)
    avg_conf = round(sum(e.ocr_confidence for e in access_events) / total_scans, 1) if total_scans > 0 else 0.0
    allowed = sum(1 for e in access_events if e.decision == "ALLOW")
    denied = sum(1 for e in access_events if e.decision == "DENY")

    # 6. Cameras Health
    cameras = db.query(Camera).filter(Camera.organization_id == org_id).all()
    total_cameras = len(cameras)
    online_cameras = sum(1 for c in cameras if c.status == "ONLINE")
    degraded_cameras = sum(1 for c in cameras if c.status == "DEGRADED")
    offline_cameras = sum(1 for c in cameras if c.status == "OFFLINE")

    system_health = "OPERATIONAL"
    if offline_cameras > 0 or degraded_cameras > 0:
        system_health = "DEGRADED" if online_cameras > 0 else "OFFLINE"
    elif total_cameras == 0:
        system_health = "OPERATIONAL"

    return {
        "organizationId": org_id,
        "timeFilter": time_filter,
        "timestamp": datetime.utcnow().strftime("%I:%M:%S %p").lower(),
        "vehiclesInside": vehicles_inside_count,
        "inboundEntries": entries_count,
        "outboundExits": exits_count,
        "parking": {
            "totalSlots": total_slots,
            "occupiedSlots": occupied_slots,
            "availableSlots": available_slots,
            "occupancyRate": occupancy_rate,
        },
        "anpr": {
            "totalScans": total_scans,
            "averageConfidence": avg_conf,
            "allowedDecisions": allowed,
            "deniedDecisions": denied,
        },
        "cameras": {
            "total": total_cameras,
            "online": online_cameras,
            "degraded": degraded_cameras,
            "offline": offline_cameras,
        },
        "systemHealth": system_health,
    }


@router.get("/throughput")
async def get_hourly_throughput(
    time_filter: str = "TODAY",
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Collate mathematical 2-hour interval time bucketing for Inbound vs Outbound movements.
    """
    events = db.query(EntryExitEvent).filter(
        EntryExitEvent.organization_id == org_id,
    ).all()

    # Define 12 standard 2-hour buckets: 00:00 to 22:00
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
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Per-gate throughput, entries, and exits.
    """
    events = db.query(EntryExitEvent).filter(EntryExitEvent.organization_id == org_id).all()
    gates = {}
    for e in events:
        g = e.gate_name or "Main Gate Alpha"
        if g not in gates:
            gates[g] = {"gateName": g, "inbound": 0, "outbound": 0, "total": 0}
        if e.movement_type == "ENTRY":
            gates[g]["inbound"] += 1
        elif e.movement_type == "EXIT":
            gates[g]["outbound"] += 1
        gates[g]["total"] += 1

    return list(gates.values())
