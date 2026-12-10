"""
PlateGuard AI — Real AI ANPR API Routes (Hardened & Connected to Vehicle Intelligence)
Endpoints for license plate optical inference, magic byte validation, history,
and integrated recognition -> vehicle lookup -> access decision workflow.
"""

from datetime import datetime
import time
from typing import Optional
import cv2
import numpy as np
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from database import get_db
from models import RecognitionEvent, User, Vehicle
from schemas import RecognitionEventResponse
from services.access_engine import AccessDecisionEngine
from services.detector import PlateDetector
from services.entry_exit_service import EntryExitService
from services.ocr_engine import OCREngine
from services.plate_utils import normalize_plate_string
from utils.auth import get_current_user, get_tenant_org_id
from utils.rate_limiter import rate_limit

router = APIRouter(prefix="/api/v1/anpr", tags=["AI ANPR Recognition"])

detector = PlateDetector()
ocr_engine = OCREngine()


def validate_image_magic_bytes(contents: bytes) -> str:
    """Validates true file format from binary header magic bytes."""
    if len(contents) < 12:
        raise ValueError("File payload too small to be a valid image header.")
    if contents[:3] == b"\xff\xd8\xff":
        return "JPEG"
    if contents[:8] == b"\x89PNG\r\n\x1a\n":
        return "PNG"
    if contents[:4] == b"RIFF" and contents[8:12] == b"WEBP":
        return "WEBP"
    if contents[:2] == b"BM":
        return "BMP"
    raise ValueError(
        "File binary signature does not match any allowed image format (JPEG, PNG, WEBP, BMP)."
    )


def _decode_and_downscale(contents: bytes) -> tuple[np.ndarray, str]:
    max_bytes = 10 * 1024 * 1024
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Image size exceeds 10MB limit. Please upload a smaller image.",
        )
    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes).",
        )

    try:
        detected_format = validate_image_magic_bytes(contents)
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Security verification failed: {str(val_err)}",
        )

    np_arr = np.frombuffer(contents, np.uint8)
    image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    if image is None or image.size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is corrupted or cannot be decoded.",
        )

    h, w = image.shape[:2]
    max_dim = 1920
    if h > max_dim or w > max_dim:
        scale = max_dim / float(max(h, w))
        image = cv2.resize(image, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

    return image, detected_format


def _run_anpr_pipeline(image: np.ndarray) -> tuple[list[dict], float]:
    t0 = time.perf_counter()
    candidates = detector.detect_plates(image)
    detections = []
    seen_normalized = set()

    for cand in candidates:
        crop = cand.get("preprocessed_crop", cand.get("crop"))
        det_conf = cand.get("confidence", 0.8) * 100
        ocr_result = ocr_engine.read_plate_text(crop)
        norm_text = ocr_result.get("plate_text_normalized", "")

        if norm_text and len(norm_text) >= 4 and norm_text not in seen_normalized:
            seen_normalized.add(norm_text)
            ocr_conf = ocr_result.get("ocr_confidence", 0.0)
            overall_conf = round((det_conf * 0.35 + ocr_conf * 0.65), 1)
            detections.append({
                "plate_text_raw": ocr_result.get("plate_text_raw", norm_text),
                "plate_text_normalized": norm_text,
                "detection_confidence": round(det_conf, 1),
                "ocr_confidence": round(ocr_conf, 1),
                "overall_confidence": overall_conf,
                "bbox": cand.get(
                    "bbox",
                    {"x1": 0, "y1": 0, "x2": image.shape[1], "y2": image.shape[0]},
                ),
                "processing_time_ms": round((time.perf_counter() - t0) * 1000, 2),
            })

    latency_ms = round((time.perf_counter() - t0) * 1000, 2)
    return detections, latency_ms


@router.get("/status")
async def get_anpr_status():
    """Live AI ANPR detector & OCR engine readiness and compute device."""
    detector.wait_until_ready(timeout=5.0)
    ocr_engine.wait_until_ready(timeout=10.0)
    return {
        "status": "ONLINE" if (detector.is_ready and ocr_engine.is_ready) else "INITIALIZING",
        "detector": {
            "name": detector.model_name,
            "ready": detector.is_ready,
            "yolo_ready": detector.yolo_ready,
            "opencv_ready": detector.opencv_ready,
            "device": detector.get_device(),
        },
        "ocr_engine": {
            "name": ocr_engine.engine_name,
            "ready": ocr_engine.is_ready,
            "easyocr_ready": ocr_engine.easyocr_ready,
            "device": ocr_engine.device,
        },
        "device": detector.get_device(),
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@router.post("/scan-image", dependencies=[Depends(rate_limit(max_requests=60, window_seconds=60))])
async def scan_vehicle_image(file: UploadFile = File(...)):
    """
    Perform genuine AI license plate localization and OCR on an uploaded image.
    Returns genuine no_plate_found=True with empty detections when no plate is found.
    """
    if not file:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No image file provided.")

    contents = await file.read()
    image, detected_format = _decode_and_downscale(contents)
    detections, latency_ms = _run_anpr_pipeline(image)

    return {
        "success": True,
        "detections": detections,
        "detections_count": len(detections),
        "no_plate_found": len(detections) == 0,
        "format": detected_format,
        "device": detector.get_device(),
        "model": f"{detector.model_name} + {ocr_engine.engine_name}",
        "processing_time_ms": max(1, int(round(latency_ms))),
        "inference_latency_ms": latency_ms,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@router.post("/scan-and-process", dependencies=[Depends(rate_limit(max_requests=60, window_seconds=60))])
async def scan_and_process_vehicle(
    file: UploadFile = File(...),
    gate_id: str = Form("MAIN_GATE"),
    gate_name: str = Form("Main Entrance Terminal"),
    lane: str = Form("Lane 1"),
    direction: str = Form("IN"),
    camera_id: Optional[str] = Form(None),
    auto_process_movement: bool = Form(False),
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Full vehicle-centric ANPR workflow:
    Optical Scan -> Persistence (RecognitionEvent) -> Registry Lookup ->
    Access Decision Engine -> Optional Entry/Exit Movement & Parking Allocation.
    """
    contents = await file.read()
    image, detected_format = _decode_and_downscale(contents)
    detections, latency_ms = _run_anpr_pipeline(image)

    if not detections:
        rec = RecognitionEvent(
            organization_id=org_id,
            camera_id=camera_id,
            gate_id=gate_id,
            plate_number="NO_PLATE_FOUND",
            normalized_plate="",
            detection_confidence=0.0,
            ocr_confidence=0.0,
            overall_confidence=0.0,
            inference_latency_ms=latency_ms,
            no_plate_found=True,
            device=detector.get_device(),
            source="IMAGE_UPLOAD",
            metadata_json={"format": detected_format},
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return {
            "success": True,
            "recognitionId": rec.id,
            "no_plate_found": True,
            "detections": [],
            "inference_latency_ms": latency_ms,
            "device": detector.get_device(),
            "vehicle": None,
            "accessDecision": None,
            "movementEvent": None,
        }

    primary = detections[0]
    norm_plate = primary["plate_text_normalized"]
    raw_plate = primary["plate_text_raw"] or norm_plate

    vehicle = (
        db.query(Vehicle)
        .filter(Vehicle.organization_id == org_id, Vehicle.normalized_plate == norm_plate)
        .first()
    )

    rec = RecognitionEvent(
        organization_id=org_id,
        vehicle_id=vehicle.id if vehicle else None,
        camera_id=camera_id,
        gate_id=gate_id,
        plate_number=raw_plate,
        normalized_plate=norm_plate,
        detection_confidence=primary["detection_confidence"],
        ocr_confidence=primary["ocr_confidence"],
        overall_confidence=primary["overall_confidence"],
        inference_latency_ms=latency_ms,
        no_plate_found=False,
        device=detector.get_device(),
        source="IMAGE_UPLOAD",
        metadata_json={"format": detected_format, "bbox": primary["bbox"]},
    )
    db.add(rec)

    if vehicle:
        vehicle.last_confidence = primary["overall_confidence"]
        vehicle.last_seen_at = datetime.utcnow()
        vehicle.last_camera_id = camera_id
        vehicle.recognition_metadata = {
            "lastRecognitionId": rec.id,
            "detectionConfidence": primary["detection_confidence"],
            "ocrConfidence": primary["ocr_confidence"],
            "inferenceLatencyMs": latency_ms,
            "device": detector.get_device(),
        }

    db.flush()

    movement_event = None
    access_event = None
    if auto_process_movement:
        if (direction or "IN").upper() == "OUT":
            try:
                movement_event = EntryExitService.record_exit(
                    db=db,
                    organization_id=org_id,
                    plate_number=raw_plate,
                    gate_id=gate_id,
                    gate_name=gate_name,
                    lane=lane,
                    camera_id=camera_id,
                    ocr_confidence=primary["overall_confidence"],
                    operator_id=current_user.id,
                    operator_name=current_user.name,
                )
            except LookupError:
                movement_event = None
        else:
            try:
                movement_event, _ = EntryExitService.record_entry(
                    db=db,
                    organization_id=org_id,
                    plate_number=raw_plate,
                    gate_id=gate_id,
                    gate_name=gate_name,
                    lane=lane,
                    camera_id=camera_id,
                    ocr_confidence=primary["overall_confidence"],
                    operator_id=current_user.id,
                    operator_name=current_user.name,
                )
            except ValueError:
                movement_event = None
    else:
        access_event = AccessDecisionEngine.evaluate(
            db=db,
            organization_id=org_id,
            plate_number=raw_plate,
            gate_id=gate_id,
            gate_lane=lane,
            camera_id=camera_id,
            ocr_confidence=primary["overall_confidence"],
            operator_id=current_user.id,
            operator_name=current_user.name,
        )
        db.commit()

    return {
        "success": True,
        "recognitionId": rec.id,
        "no_plate_found": False,
        "detections": detections,
        "inference_latency_ms": latency_ms,
        "device": detector.get_device(),
        "vehicle": vehicle,
        "accessDecision": access_event or (
            {
                "decision": movement_event.access_decision,
                "reason_message": movement_event.access_reason,
                "id": movement_event.access_event_id,
            }
            if movement_event
            else None
        ),
        "movementEvent": movement_event,
    }


@router.get("/history", response_model=list[RecognitionEventResponse])
async def list_recognition_history(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """Retrieve persisted ANPR recognition history scoped to active organization."""
    return (
        db.query(RecognitionEvent)
        .filter(RecognitionEvent.organization_id == org_id)
        .order_by(RecognitionEvent.timestamp.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
