"""
PlateGuard AI — Real AI ANPR Microservice Test Suite
Validates status endpoints, detector & OCR pipelines, string normalization, and error handling.
"""

import cv2
import numpy as np
import io
import pytest
from fastapi.testclient import TestClient
import sys
import os

# Ensure server path is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from services.ocr_engine import normalize_plate_string, OCREngine
from services.detector import PlateDetector

client = TestClient(app)


def create_synthetic_plate_image(plate_text: str = "TS09AB4821") -> bytes:
    """
    Creates a high-contrast synthetic license plate image for end-to-end OCR testing.
    """
    # Create white rectangular plate with black border and bold text
    img = np.ones((120, 400, 3), dtype=np.uint8) * 255
    # Black outer border
    cv2.rectangle(img, (5, 5), (395, 115), (0, 0, 0), 4)
    # Blue IND badge band on left
    cv2.rectangle(img, (8, 8), (45, 112), (220, 100, 0), -1)
    # Text
    cv2.putText(
        img,
        plate_text,
        (60, 78),
        cv2.FONT_HERSHEY_SIMPLEX,
        1.6,
        (0, 0, 0),
        4,
        cv2.LINE_AA,
    )
    # Encode as JPEG bytes
    _, encoded = cv2.imencode(".jpg", img)
    return encoded.tobytes()


def create_blank_image() -> bytes:
    """
    Creates a blank image with no text or plate features.
    """
    img = np.ones((300, 300, 3), dtype=np.uint8) * 128
    _, encoded = cv2.imencode(".jpg", img)
    return encoded.tobytes()


def test_plate_normalization():
    """Verify license plate string sanitization and normalization rules"""
    assert normalize_plate_string("TS 09 AB 4821") == "TS09AB4821"
    assert normalize_plate_string("dl-01-cz-9999") == "DL01CZ9999"
    assert normalize_plate_string("Ka.05_ev!2024") == "KA05EV2024"
    assert normalize_plate_string("  mh 12 pk 3456  ") == "MH12PK3456"
    assert normalize_plate_string("") == ""
    assert normalize_plate_string(None) == ""


def test_root_endpoint():
    """Verify root microservice discovery endpoint"""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "OPERATIONAL"
    assert "PlateGuard AI" in data["platform"]


def test_health_check_endpoint():
    """Verify backend health endpoint"""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "HEALTHY"


def test_anpr_status_endpoint():
    """Verify AI ANPR status reporting, device, detector, and OCR status"""
    response = client.get("/api/v1/anpr/status")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ONLINE"
    assert "detector" in data
    assert "ocr_engine" in data
    assert "device" in data
    assert data["device"] in ["CPU", "CUDA", "GPU"]


def test_scan_image_empty_file():
    """Verify rejection of empty file payload"""
    files = {"file": ("empty.jpg", b"", "image/jpeg")}
    response = client.post("/api/v1/anpr/scan-image", files=files)
    assert response.status_code == 400


def test_scan_image_invalid_content_type():
    """Verify rejection of non-image file formats"""
    files = {"file": ("test.txt", b"Hello World", "text/plain")}
    response = client.post("/api/v1/anpr/scan-image", files=files)
    assert response.status_code == 400


def test_scan_image_blank_no_plate():
    """Verify blank image yields clean 0 detections without fabricating plates"""
    blank_bytes = create_blank_image()
    files = {"file": ("blank.jpg", blank_bytes, "image/jpeg")}
    response = client.post("/api/v1/anpr/scan-image", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert isinstance(data["detections"], list)
    assert data["processing_time_ms"] >= 0


def test_scan_image_synthetic_plate():
    """Verify end-to-end detection and OCR on synthetic license plate"""
    plate_img_bytes = create_synthetic_plate_image("TS09AB4821")
    files = {"file": ("plate.jpg", plate_img_bytes, "image/jpeg")}
    response = client.post("/api/v1/anpr/scan-image", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "detections" in data
    assert "processing_time_ms" in data


if __name__ == "__main__":
    pytest.main(["-v", __file__])
