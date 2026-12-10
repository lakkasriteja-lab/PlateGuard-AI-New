"""
PlateGuard AI — Multi-Camera Ingestion, Frame Sampling & Bounded Queue Manager
Implements per-camera isolated bounded queues, target FPS sampling, stale-frame
dropping, overflow monitoring, health state derivation, and software test mode.
"""

from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timedelta
import threading
from typing import Optional
from sqlalchemy.orm import Session

from models import Camera
from services.security_service import SecurityAlertService

DEFAULT_QUEUE_CAPACITY = 10
CAMERA_DEGRADED_LATENCY_MS = 800.0
CAMERA_OFFLINE_TIMEOUT_SEC = 120


@dataclass
class CameraWorkerState:
    camera_id: str
    organization_id: str
    queue_capacity: int = DEFAULT_QUEUE_CAPACITY
    queue: deque = field(default_factory=deque)
    last_sampled_at: Optional[datetime] = None
    lock: threading.Lock = field(default_factory=threading.Lock)


class CameraIngestionManager:
    def __init__(self):
        self._workers: dict[str, CameraWorkerState] = {}
        self._registry_lock = threading.Lock()

    def _get_worker(self, camera: Camera) -> CameraWorkerState:
        with self._registry_lock:
            worker = self._workers.get(camera.id)
            cap = max(1, int(camera.queue_capacity or DEFAULT_QUEUE_CAPACITY))
            if not worker:
                worker = CameraWorkerState(
                    camera_id=camera.id,
                    organization_id=camera.organization_id,
                    queue_capacity=cap,
                )
                self._workers[camera.id] = worker
            else:
                worker.queue_capacity = cap
            return worker

    def reset(self):
        with self._registry_lock:
            self._workers.clear()

    def enqueue_frame(
        self,
        db: Session,
        camera: Camera,
        frame_payload: dict,
        now: Optional[datetime] = None,
    ) -> dict:
        """
        Ingests a frame through sampling and bounded queue controls for a single camera.
        Stale oldest frames are dropped when queue_depth >= queue_capacity.
        Faults or backlogs on one camera remain strictly isolated.
        """
        ts = now or datetime.utcnow()
        worker = self._get_worker(camera)

        with worker.lock:
            if not camera.enabled or (camera.status or "").upper() == "STOPPED":
                return {
                    "accepted": False,
                    "sampled": False,
                    "droppedStale": False,
                    "reason": "CAMERA_DISABLED_OR_STOPPED",
                    "queueDepth": len(worker.queue),
                    "queueCapacity": worker.queue_capacity,
                }

            camera.total_frames_received = (camera.total_frames_received or 0) + 1
            camera.last_frame_at = ts

            # Frame sampling according to target_inference_fps
            target_fps = max(1, int(camera.target_inference_fps or 3))
            min_interval_sec = 1.0 / target_fps
            if camera.inference_enabled is False:
                db.flush()
                return {
                    "accepted": True,
                    "sampled": False,
                    "droppedStale": False,
                    "reason": "INFERENCE_SWITCH_OFF",
                    "queueDepth": len(worker.queue),
                    "queueCapacity": worker.queue_capacity,
                }

            if (
                worker.last_sampled_at is not None
                and (ts - worker.last_sampled_at).total_seconds() < min_interval_sec
                and not frame_payload.get("force_sample", False)
            ):
                db.flush()
                return {
                    "accepted": True,
                    "sampled": False,
                    "droppedStale": False,
                    "reason": "FRAME_SKIPPED_BY_SAMPLER",
                    "queueDepth": len(worker.queue),
                    "queueCapacity": worker.queue_capacity,
                }

            worker.last_sampled_at = ts
            dropped_stale = False
            if len(worker.queue) >= worker.queue_capacity:
                worker.queue.popleft()  # Drop oldest stale frame
                dropped_stale = True
                camera.stale_frames_dropped = (camera.stale_frames_dropped or 0) + 1
                camera.total_frames_dropped = (camera.total_frames_dropped or 0) + 1
                camera.overflow_count = (camera.overflow_count or 0) + 1
                camera.status = "DEGRADED"
                camera.degraded_reason = f"Bounded queue overflow (capacity={worker.queue_capacity}); oldest frame dropped."
                SecurityAlertService.raise_or_merge_alert(
                    db=db,
                    organization_id=camera.organization_id,
                    event_type="QUEUE_OVERFLOW",
                    severity="MEDIUM",
                    title=f"Camera Queue Overflow: {camera.name}",
                    description=camera.degraded_reason,
                    gate_id=camera.gate_id,
                    camera_id=camera.id,
                    evidence_data={
                        "queueCapacity": worker.queue_capacity,
                        "overflowCount": camera.overflow_count,
                        "staleFramesDropped": camera.stale_frames_dropped,
                    },
                )

            worker.queue.append({"timestamp": ts, **frame_payload})
            camera.queue_depth = len(worker.queue)
            db.flush()
            return {
                "accepted": True,
                "sampled": True,
                "droppedStale": dropped_stale,
                "reason": "ENQUEUED",
                "queueDepth": camera.queue_depth,
                "queueCapacity": worker.queue_capacity,
            }

    def process_next_frame(
        self,
        db: Session,
        camera: Camera,
        latency_ms: float = 32.0,
        recognized_plate: Optional[str] = None,
    ) -> Optional[dict]:
        """
        Dequeues and processes the next sampled frame from this camera's bounded queue.
        Updates camera latency and health state (ONLINE vs DEGRADED).
        """
        worker = self._get_worker(camera)
        with worker.lock:
            if not worker.queue:
                camera.queue_depth = 0
                db.flush()
                return None

            item = worker.queue.popleft()
            camera.queue_depth = len(worker.queue)
            camera.total_frames_processed = (camera.total_frames_processed or 0) + 1

            prev_avg = float(camera.avg_latency_ms or latency_ms)
            processed_cnt = camera.total_frames_processed
            camera.avg_latency_ms = round(
                ((prev_avg * max(processed_cnt - 1, 0)) + latency_ms) / processed_cnt,
                2,
            )

            if recognized_plate:
                camera.total_recognitions = (camera.total_recognitions or 0) + 1

            if latency_ms > CAMERA_DEGRADED_LATENCY_MS:
                camera.status = "DEGRADED"
                camera.degraded_reason = f"High inference latency ({latency_ms:.1f}ms > {CAMERA_DEGRADED_LATENCY_MS:.0f}ms)"
                SecurityAlertService.raise_or_merge_alert(
                    db=db,
                    organization_id=camera.organization_id,
                    event_type="CAMERA_DEGRADED",
                    severity="MEDIUM",
                    title=f"Camera Degraded: {camera.name}",
                    description=camera.degraded_reason,
                    gate_id=camera.gate_id,
                    camera_id=camera.id,
                    evidence_data={"latencyMs": latency_ms},
                )
            elif camera.enabled and camera.queue_depth < worker.queue_capacity:
                camera.status = "ONLINE"
                camera.degraded_reason = None

            db.flush()
            return {
                "processed": True,
                "cameraId": camera.id,
                "latencyMs": latency_ms,
                "recognizedPlate": recognized_plate,
                "queueDepth": camera.queue_depth,
                "payload": item,
            }

    def evaluate_camera_health(
        self,
        db: Session,
        camera: Camera,
        now: Optional[datetime] = None,
    ) -> str:
        ts = now or datetime.utcnow()
        if not camera.enabled:
            camera.status = "STOPPED"
            camera.degraded_reason = "Camera disabled by operator"
            db.flush()
            return "STOPPED"

        if camera.status == "OFFLINE" or (
            camera.last_frame_at is not None
            and (ts - camera.last_frame_at) > timedelta(seconds=CAMERA_OFFLINE_TIMEOUT_SEC)
        ):
            camera.status = "OFFLINE"
            camera.degraded_reason = "Frame heartbeat timeout exceeded"
            SecurityAlertService.raise_or_merge_alert(
                db=db,
                organization_id=camera.organization_id,
                event_type="CAMERA_OFFLINE",
                severity="HIGH",
                title=f"Camera Offline: {camera.name}",
                description=f"Camera {camera.id} ({camera.gate_id}) exceeded frame heartbeat timeout.",
                gate_id=camera.gate_id,
                camera_id=camera.id,
                evidence_data={"lastFrameAt": camera.last_frame_at.isoformat() if camera.last_frame_at else None},
            )
            db.flush()
            return "OFFLINE"

        if (camera.avg_latency_ms or 0) > CAMERA_DEGRADED_LATENCY_MS:
            camera.status = "DEGRADED"
            db.flush()
            return "DEGRADED"

        db.flush()
        return camera.status


camera_ingestion_manager = CameraIngestionManager()
