"""
PlateGuard AI — Edge Camera Fleet & Ingestion Stream Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from database import get_db
from models import Camera, User
from schemas import CameraCreate, CameraUpdate, CameraResponse
from utils.auth import get_current_user, require_roles, get_tenant_org_id

router = APIRouter(prefix="/api/v1/cameras", tags=["Edge Camera Fleet & Streams"])


@router.get("", response_model=List[CameraResponse])
async def list_cameras(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List all edge camera sensors configured for the active organization.
    """
    cameras = db.query(Camera).filter(Camera.organization_id == org_id).all()
    return cameras


@router.get("/telemetry/summary")
async def get_camera_telemetry(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Aggregate real-time camera fleet health and streaming throughput metrics.
    """
    cameras = db.query(Camera).filter(Camera.organization_id == org_id).all()
    total = len(cameras)
    online = sum(1 for c in cameras if c.status == "ONLINE")
    offline = sum(1 for c in cameras if c.status == "OFFLINE")
    degraded = sum(1 for c in cameras if c.status == "DEGRADED")
    stopped = sum(1 for c in cameras if c.status == "STOPPED")
    
    total_frames = sum(c.total_frames_received for c in cameras)
    total_processed = sum(c.total_frames_processed for c in cameras)
    total_dropped = sum(c.total_frames_dropped for c in cameras)
    total_recs = sum(c.total_recognitions for c in cameras)
    avg_latency = round(sum(c.avg_latency_ms for c in cameras) / total, 1) if total > 0 else 0.0

    return {
        "totalCameras": total,
        "camerasOnline": online,
        "camerasOffline": offline,
        "camerasDegraded": degraded,
        "camerasStopped": stopped,
        "totalFramesReceived": total_frames,
        "totalFramesProcessed": total_processed,
        "totalFramesDropped": total_dropped,
        "totalRecognitions": total_recs,
        "averageInferenceLatency": avg_latency,
    }


@router.get("/{camera_id}", response_model=CameraResponse)
async def get_camera(
    camera_id: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Retrieve single camera sensor profile.
    """
    cam = db.query(Camera).filter(
        Camera.id == camera_id,
        Camera.organization_id == org_id,
    ).first()
    if not cam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Camera not found.")
    return cam


@router.post("", response_model=CameraResponse, status_code=status.HTTP_201_CREATED)
async def create_camera(
    req: CameraCreate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    """
    Register a new edge ANPR stream ingestion camera.
    """
    cam = Camera(
        organization_id=org_id,
        name=req.name,
        location=req.location,
        gate_id=req.gate_id,
        lane=req.lane,
        direction=req.direction,
        camera_type=req.camera_type,
        source_type=req.source_type,
        stream_url=req.stream_url,
        enabled=req.enabled,
        inference_enabled=req.inference_enabled,
        target_inference_fps=req.target_inference_fps,
        display_fps=req.display_fps,
        status="ONLINE",
    )
    db.add(cam)
    db.commit()
    db.refresh(cam)
    return cam


@router.put("/{camera_id}", response_model=CameraResponse)
async def update_camera(
    camera_id: str,
    req: CameraUpdate,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    """
    Update edge camera parameters (FPS, lane, stream status).
    """
    cam = db.query(Camera).filter(
        Camera.id == camera_id,
        Camera.organization_id == org_id,
    ).first()
    if not cam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Camera not found.")

    update_data = req.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(cam, field, value)

    db.commit()
    db.refresh(cam)
    return cam


@router.delete("/{camera_id}")
async def delete_camera(
    camera_id: str,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    """
    Deregister an edge camera sensor.
    """
    cam = db.query(Camera).filter(
        Camera.id == camera_id,
        Camera.organization_id == org_id,
    ).first()
    if not cam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Camera not found.")

    db.delete(cam)
    db.commit()
    return {"status": "DELETED", "id": camera_id}
