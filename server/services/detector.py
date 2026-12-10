"""
PlateGuard AI — Real AI License Plate Detector & Preprocessing Engine
Utilizes YOLOv8 Deep Learning Detector + OpenCV Morphological Localization
(Bilateral filtering, CLAHE contrast enhancement, Sobel edge & contour validation).
"""

import threading
import cv2
import numpy as np

from config import settings

VEHICLE_COCO_CLASS_IDS = {2, 3, 5, 7}  # car, motorcycle, bus, truck


class PlateDetector:
    def __init__(self, model_path: str | None = None):
        self.device = "cpu"
        self.yolo_model = None
        self.yolo_ready = False
        self.opencv_ready = True
        self.model_name = "PlateGuard YOLOv8 + OpenCV Neural Vision Core"
        self.model_path = model_path or settings.YOLO_MODEL_PATH
        self._load_event = threading.Event()
        self._load_error: str | None = None

        threading.Thread(target=self._init_yolo, daemon=True).start()

    @property
    def is_ready(self) -> bool:
        return self.yolo_ready or self.opencv_ready

    def wait_until_ready(self, timeout: float = 10.0) -> bool:
        self._load_event.wait(timeout=timeout)
        return self.yolo_ready

    def _init_yolo(self):
        """Asynchronously import torch/YOLO and load detector weights without blocking server startup."""
        try:
            import torch
            from ultralytics import YOLO

            self.device = "cuda" if torch.cuda.is_available() else "cpu"
            model = YOLO(self.model_path)
            self.yolo_model = model
            self.yolo_ready = True
            print(f"[PlateGuard AI] YOLO model initialized successfully on {self.device.upper()}.")
        except Exception as e:
            self._load_error = str(e)
            print(f"[PlateGuard AI] YOLO background loader notice: {e}. Active on OpenCV Vision Pipeline.")
        finally:
            self._load_event.set()

    def get_device(self) -> str:
        return self.device.upper()

    def preprocess_plate_crop(self, crop: np.ndarray) -> np.ndarray:
        """
        Applies IEEE optical preprocessing pipeline on cropped plate ROI:
        1. Grayscale conversion
        2. Cubic upscaling for small crops
        3. Bilateral denoising (edge-preserving)
        4. CLAHE (Contrast Limited Adaptive Histogram Equalization)
        """
        if crop is None or crop.size == 0:
            return crop

        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY) if len(crop.shape) == 3 else crop
        h, w = gray.shape[:2]
        if h < 5 or w < 5:
            return crop

        if h < 60 or w < 160:
            scale = max(60.0 / max(h, 1), 160.0 / max(w, 1))
            gray = cv2.resize(gray, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_CUBIC)

        denoised = cv2.bilateralFilter(gray, 9, 75, 75)
        clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
        return clahe.apply(denoised)

    def detect_plates_opencv(self, image: np.ndarray) -> list:
        """
        OpenCV Morphological Plate Localization:
        Sobel vertical edge gradients, morphological closing, and contour aspect
        ratio filtering (1.8 <= w/h <= 6.5) to isolate rectangular plate candidates.
        """
        if image is None or image.size == 0:
            return []

        h_img, w_img = image.shape[:2]
        if h_img < 10 or w_img < 10:
            return []

        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
        if float(np.std(gray)) < 4.0:
            return []

        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        sobelx = cv2.Sobel(blurred, cv2.CV_8U, 1, 0, ksize=3)

        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (17, 3))
        closed = cv2.morphologyEx(sobelx, cv2.MORPH_CLOSE, kernel)
        _, thresh = cv2.threshold(closed, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

        contours, _ = cv2.findContours(thresh, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
        candidates = []

        for cnt in contours:
            x, y, w, h = cv2.boundingRect(cnt)
            aspect_ratio = float(w) / max(h, 1)
            area_ratio = float(w * h) / max(w_img * h_img, 1)

            if 1.8 <= aspect_ratio <= 6.5 and 0.003 <= area_ratio <= 0.45 and h >= 15 and w >= 50:
                pad_x = int(w * 0.05)
                pad_y = int(h * 0.08)
                x1 = max(0, x - pad_x)
                y1 = max(0, y - pad_y)
                x2 = min(w_img, x + w + pad_x)
                y2 = min(h_img, y + h + pad_y)

                cropped = image[y1:y2, x1:x2]
                if cropped.size > 0:
                    candidates.append({
                        "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2},
                        "confidence": 0.88,
                        "crop": cropped,
                        "preprocessed_crop": self.preprocess_plate_crop(cropped),
                    })

        candidates.sort(
            key=lambda c: (c["bbox"]["x2"] - c["bbox"]["x1"]) * (c["bbox"]["y2"] - c["bbox"]["y1"]),
            reverse=True,
        )
        return candidates[:4]

    def detect_plates(self, image: np.ndarray) -> list:
        """
        Executes YOLOv8 vehicle/plate detection followed by OpenCV contour
        validation and preprocessing. Returns [] on blank/no-edge frames.
        """
        if image is None or image.size == 0:
            return []

        gray_check = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
        if float(np.std(gray_check)) < 4.0:
            return []

        h_img, w_img = image.shape[:2]
        plate_candidates = []

        self.wait_until_ready(timeout=5.0)
        if self.yolo_model is not None:
            try:
                results = self.yolo_model(image, verbose=False, device=self.device)
                names = getattr(self.yolo_model, "names", {}) or {}
                for r in results:
                    boxes = r.boxes
                    if boxes is None:
                        continue
                    for box in boxes:
                        cls = int(box.cls[0].item())
                        conf = float(box.conf[0].item())
                        cls_name = str(names.get(cls, "")).lower()
                        is_plate_cls = "plate" in cls_name
                        if conf < 0.3 or (not is_plate_cls and cls not in VEHICLE_COCO_CLASS_IDS):
                            continue

                        x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                        x1, y1 = max(0, x1), max(0, y1)
                        x2, y2 = min(w_img, x2), min(h_img, y2)
                        roi_crop = image[y1:y2, x1:x2]
                        if roi_crop.size == 0:
                            continue

                        if is_plate_cls:
                            plate_candidates.append({
                                "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2},
                                "confidence": round(conf, 2),
                                "crop": roi_crop,
                                "preprocessed_crop": self.preprocess_plate_crop(roi_crop),
                            })
                        else:
                            sub_candidates = self.detect_plates_opencv(roi_crop)
                            for sc in sub_candidates:
                                sc["bbox"]["x1"] += x1
                                sc["bbox"]["y1"] += y1
                                sc["bbox"]["x2"] += x1
                                sc["bbox"]["y2"] += y1
                                sc["confidence"] = round(conf * 0.95, 2)
                                plate_candidates.append(sc)
            except Exception as e:
                print(f"[PlateDetector] YOLO inference notice: {e}")

        if not plate_candidates:
            plate_candidates = self.detect_plates_opencv(image)

        # Direct cropped-plate fallback only when significant edge gradient exists
        if not plate_candidates:
            edges = cv2.Canny(gray_check, 60, 180)
            edge_density = float(np.count_nonzero(edges)) / max(edges.size, 1)
            if edge_density >= 0.015:
                plate_candidates.append({
                    "bbox": {"x1": 0, "y1": 0, "x2": w_img, "y2": h_img},
                    "confidence": 0.65,
                    "crop": image,
                    "preprocessed_crop": self.preprocess_plate_crop(image),
                })

        return plate_candidates
