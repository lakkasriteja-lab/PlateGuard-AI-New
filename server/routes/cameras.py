"""
PlateGuard AI — Edge Camera Fleet & Multi-Camera Ingestion Routes
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import Camera, User
from schemas import CameraCreate, CameraResponse, CameraUpdate
from services.camera_ingestion import camera_ingestion_manager
from services.entry_exit_service import EntryExitService
from utils.auth import get_current_user, get_tenant_org_id, require_roles

router = APIRouter(prefix="/api/v1/cameras", tags=["Edge Camera Fleet & Streams"])


class CameraFrameIngestRequest(BaseModel):
    plate_number: Optional[str] = None
    latency_ms: float = 32.0
    force_sample: bool = False
    auto_process: bool = False


class CameraBurstRequest(BaseModel):
    frame_count: int = 15
    force_sample: bool = True


@router.get("", response_model=List[CameraResponse])
async def list_cameras(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    return db.query(Camera).filter(Camera.organization_id == org_id).all()


@router.get("/telemetry/summary")
async def get_camera_telemetry(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    cameras = db.query(Camera).filter(Camera.organization_id == org_id).all()
    total = len(cameras)
    online = sum(1 for c in cameras if c.status == "ONLINE")
    offline = sum(1 for c in cameras if c.status == "OFFLINE")
    degraded = sum(1 for c in cameras if c.status == "DEGRADED")
    stopped = sum(1 for c in cameras if c.status == "STOPPED")

    total_frames = sum(c.total_frames_received or 0 for c in cameras)
    total_processed = sum(c.total_frames_processed or 0 for c in cameras)
    total_dropped = sum(c.total_frames_dropped or 0 for c in cameras)
    total_overflows = sum(c.overflow_count or 0 for c in cameras)
    total_recs = sum(c.total_recognitions or 0 for c in cameras)
    avg_latency = round(sum(c.avg_latency_ms or 0.0 for c in cameras) / total, 1) if total > 0 else 0.0

    return {
        "totalCameras": total,
        "camerasOnline": online,
        "camerasOffline": offline,
        "camerasDegraded": degraded,
        "camerasStopped": stopped,
        "totalFramesReceived": total_frames,
        "totalFramesProcessed": total_processed,
        "totalFramesDropped": total_dropped,
        "totalOverflowEvents": total_overflows,
        "totalRecognitions": total_recs,
        "averageInferenceLatency": avg_latency,
    }


@router.get("/{camera_id}", response_model=CameraResponse)
async def get_camera(
    camera_id: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    cam = db.query(Camera).filter(Camera.id == camera_id, Camera.organization_id == org_id).first()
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
        queue_capacity=max(1, req.queue_capacity),
        status="ONLINE" if req.enabled else "STOPPED",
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
    cam = db.query(Camera).filter(Camera.id == camera_id, Camera.organization_id == org_id).first()
    if not cam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Camera not found.")

    update_data = req.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(cam, field, value)

    if "enabled" in update_data and not cam.enabled:
        cam.status = "STOPPED"
    elif "enabled" in update_data and cam.enabled and cam.status == "STOPPED":
        cam.status = "ONLINE"

    db.commit()
    db.refresh(cam)
    return cam


@router.post("/{camera_id}/ingest-frame")
async def ingest_camera_frame(
    camera_id: str,
    req: CameraFrameIngestRequest,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Software test mode for multi-camera ingestion:
    Applies frame sampling, bounded queue insertion, stale-frame dropping,
    and optional ANPR -> Entry/Exit pipeline processing.
    """
    cam = db.query(Camera).filter(Camera.id == camera_id, Camera.organization_id == org_id).first()
    if not cam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Camera not found.")

    enqueue_res = camera_ingestion_manager.enqueue_frame(
        db=db,
        camera=cam,
        frame_payload={
            "plate_number": req.plate_number,
            "latency_ms": req.latency_ms,
            "force_sample": req.force_sample,
        },
    )

    processed = None
    movement = None
    if enqueue_res["sampled"] and req.auto_process:
        processed = camera_ingestion_manager.process_next_frame(
            db=db,
            camera=cam,
            latency_ms=req.latency_ms,
            recognized_plate=req.plate_number,
        )
        if req.plate_number:
            try:
                if (cam.direction or "IN").upper() == "OUT":
                    movement = EntryExitService.record_exit(
                        db=db,
                        organization_id=org_id,
                        plate_number=req.plate_number,
                        gate_id=cam.gate_id,
                        gate_name=cam.location,
                        lane=cam.lane,
                        camera_id=cam.id,
                        operator_id=current_user.id,
                        operator_name=current_user.name,
                    )
                else:
                    movement, _ = EntryExitService.record_entry(
                        db=db,
                        organization_id=org_id,
                        plate_number=req.plate_number,
                        gate_id=cam.gate_id,
                        gate_name=cam.location,
                        lane=cam.lane,
                        camera_id=cam.id,
                        operator_id=current_user.id,
                        operator_name=current_user.name,
                    )
            except (ValueError, LookupError):
                movement = None

    db.commit()
    db.refresh(cam)
    return {
        "camera": CameraResponse.model_validate(cam),
        "ingest": enqueue_res,
        "processed": processed,
        "movementEventId": movement.id if movement else None,
    }


@router.post("/{camera_id}/simulate-burst")
async def simulate_camera_burst(
    camera_id: str,
    req: CameraBurstRequest,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Software test mode: push a burst of frames to verify bounded queue overflow & stale-frame dropping."""
    cam = db.query(Camera).filter(Camera.id == camera_id, Camera.organization_id == org_id).first()
    if not cam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Camera not found.")

    results = []
    for idx in range(max(1, min(req.frame_count, 100))):
        results.append(
            camera_ingestion_manager.enqueue_frame(
                db=db,
                camera=cam,
                frame_payload={"frame_seq": idx, "force_sample": req.force_sample},
            )
        )
    db.commit()
    db.refresh(cam)
    return {
        "cameraId": cam.id,
        "framesSubmitted": len(results),
        "droppedStaleCount": sum(1 for r in results if r["droppedStale"]),
        "queueDepth": cam.queue_depth,
        "queueCapacity": cam.queue_capacity,
        "status": cam.status,
    }


@router.delete("/{camera_id}")
async def delete_camera(
    camera_id: str,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(require_roles(["admin", "super_admin"])),
    db: Session = Depends(get_db),
):
    cam = db.query(Camera).filter(Camera.id == camera_id, Camera.organization_id == org_id).first()
    if not cam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Camera not found.")

    db.delete(cam)
    db.commit()
    return {"status": "DELETED", "id": camera_id}
