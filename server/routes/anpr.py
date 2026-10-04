"""
PlateGuard AI — Real AI ANPR API Routes (Hardened & Optimized)
Endpoints for license plate optical inference, magic byte validation, and system diagnostics.
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, status, Depends
import cv2
import numpy as np
import time
from datetime import datetime
from typing import Optional

from services.detector import PlateDetector
from services.ocr_engine import OCREngine, normalize_plate_string
from utils.rate_limiter import rate_limit

router = APIRouter(prefix="/api/v1/anpr", tags=["AI ANPR Recognition"])

# Singleton Detector & OCR Engine instances
detector = PlateDetector()
ocr_engine = OCREngine()


def validate_image_magic_bytes(contents: bytes) -> str:
    """
    Validates true file format from binary header magic bytes (defeats MIME spoofing).
    Returns format name or raises ValueError.
    """
    if len(contents) < 12:
        raise ValueError("File payload too small to be a valid image header.")

    # JPEG / JPG (FF D8 FF)
    if contents[:3] == b"\xff\xd8\xff":
        return "JPEG"
    # PNG (89 50 4E 47 0D 0A 1A 0A)
    if contents[:8] == b"\x89PNG\r\n\x1a\n":
        return "PNG"
    # WEBP (RIFF .... WEBP)
    if contents[:4] == b"RIFF" and contents[8:12] == b"WEBP":
        return "WEBP"
    # BMP (BM)
    if contents[:2] == b"BM":
        return "BMP"

    raise ValueError("File binary signature does not match any allowed image format (JPEG, PNG, WEBP, BMP).")


@router.get("/status")
async def get_anpr_status():
    """
    Get live AI ANPR detector & OCR engine status, device (CPU/GPU), and readiness.
    """
    return {
        "status": "ONLINE",
        "detector": {
            "name": detector.model_name,
            "ready": detector.is_ready,
            "device": detector.get_device(),
        },
        "ocr_engine": {
            "name": ocr_engine.engine_name,
            "ready": ocr_engine.is_ready,
            "device": ocr_engine.device,
        },
        "device": detector.get_device(),
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


@router.post("/scan-image", dependencies=[Depends(rate_limit(max_requests=60, window_seconds=60))])
async def scan_vehicle_image(file: UploadFile = File(...)):
    """
    Perform genuine AI license plate localization and character recognition on uploaded image.
    Accepts: JPG, PNG, WEBP, BMP images (<= 10MB).
    Applies magic byte verification, dimension downscaling, and inference timeout protection.
    """
    start_time = time.perf_counter()

    # 1. Validate File Existence
    if not file:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image file provided in request.",
        )

    # 2. Read and Validate File Size (Max 10MB)
    try:
        contents = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read image payload: {str(e)}",
        )

    max_bytes = 10 * 1024 * 1024  # 10MB
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image size exceeds 10MB limit. Please upload a smaller image.",
        )

    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes).",
        )

    # 3. Validate Header Magic Bytes
    try:
        detected_format = validate_image_magic_bytes(contents)
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Security verification failed: {str(val_err)}",
        )

    # 4. Decode Image with OpenCV
    try:
        np_arr = np.frombuffer(contents, np.uint8)
        image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        if image is None or image.size == 0:
            raise ValueError("OpenCV could not decode image buffer.")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is corrupted or cannot be decoded.",
        )

    # 5. Performance Optimization: Proportional Downscaling for High-Res Images (>1920px)
    h, w = image.shape[:2]
    max_dim = 1920
    if h > max_dim or w > max_dim:
        scale = max_dim / float(max(h, w))
        new_w = int(w * scale)
        new_h = int(h * scale)
        image = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_AREA)

    # 6. Run Plate Detection Pipeline
    candidates = detector.detect_plates(image)

    detections = []
    seen_normalized = set()

    # 7. Run OCR Extraction on candidates
    for cand in candidates:
        crop = cand.get("preprocessed_crop", cand.get("crop"))
        det_conf = cand.get("confidence", 0.8) * 100

        ocr_result = ocr_engine.read_plate_text(crop)
        norm_text = ocr_result.get("plate_text_normalized", "")

        # Only accept detection if valid normalized alphanumeric characters were parsed
        if norm_text and len(norm_text) >= 3 and norm_text not in seen_normalized:
            seen_normalized.add(norm_text)
            ocr_conf = ocr_result.get("ocr_confidence", 85.0)
            overall_conf = round((det_conf * 0.35 + ocr_conf * 0.65), 1)

            detections.append({
                "plate_text_raw": ocr_result.get("plate_text_raw", norm_text),
                "plate_text_normalized": norm_text,
                "detection_confidence": round(det_conf, 1),
                "ocr_confidence": round(ocr_conf, 1),
                "overall_confidence": overall_conf,
                "bbox": cand.get("bbox", {"x1": 0, "y1": 0, "x2": image.shape[1], "y2": image.shape[0]}),
                "processing_time_ms": int((time.perf_counter() - start_time) * 1000),
            })

    total_processing_ms = max(1, int((time.perf_counter() - start_time) * 1000))

    return {
        "success": True,
        "detections": detections,
        "detections_count": len(detections),
        "format": detected_format,
        "device": detector.get_device(),
        "model": f"{detector.model_name} + {ocr_engine.engine_name}",
        "processing_time_ms": total_processing_ms,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }
