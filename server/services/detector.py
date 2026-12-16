"""
PlateGuard AI — Real AI License Plate Detector & Preprocessing Engine
Utilizes YOLOv8 Deep Learning Detector + OpenCV Morphological Localization
(Bilateral filtering, CLAHE contrast enhancement, Sobel edge & contour validation).
"""

import os
import threading
import cv2
import numpy as np

from config import settings

VEHICLE_COCO_CLASS_IDS = {2, 3, 5, 7}  # car, motorcycle, bus, truck
OPTIMAL_CPU_THREADS = max(1, min(4, os.cpu_count() or 4))


class PlateDetector:
    def __init__(self, model_path: str | None = None):
        self.device = "cpu"
        self.cpu_threads = OPTIMAL_CPU_THREADS
        self.yolo_model = None
        self.yolo_ready = False
        self.opencv_ready = True
        self.model_name = "PlateGuard YOLOv8 + OpenCV Neural Vision Core"
        self.model_path = model_path or settings.YOLO_MODEL_PATH
        self._clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
        self._morph_rect = cv2.getStructuringElement(cv2.MORPH_RECT, (17, 3))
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

        if h < 48 or w < 140:
            scale = max(48.0 / max(h, 1), 140.0 / max(w, 1))
            gray = cv2.resize(gray, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_CUBIC)

        denoised = cv2.bilateralFilter(gray, 5, 50, 50)
        return self._clahe.apply(denoised)

    @staticmethod
    def _bbox_iou(box_a: dict, box_b: dict) -> float:
        ax1, ay1, ax2, ay2 = box_a["x1"], box_a["y1"], box_a["x2"], box_a["y2"]
        bx1, by1, bx2, by2 = box_b["x1"], box_b["y1"], box_b["x2"], box_b["y2"]
        ix1, iy1 = max(ax1, bx1), max(ay1, by1)
        ix2, iy2 = min(ax2, bx2), min(ay2, by2)
        iw, ih = max(0, ix2 - ix1), max(0, iy2 - iy1)
        inter = iw * ih
        if inter <= 0:
            return 0.0
        area_a = max(1, (ax2 - ax1) * (ay2 - ay1))
        area_b = max(1, (bx2 - bx1) * (by2 - by1))
        return inter / float(area_a + area_b - inter)

    @classmethod
    def _nms_candidates(cls, candidates: list, iou_threshold: float = 0.45, max_keep: int = 3) -> list:
        ordered = sorted(
            candidates,
            key=lambda c: (c["bbox"]["x2"] - c["bbox"]["x1"]) * (c["bbox"]["y2"] - c["bbox"]["y1"]),
            reverse=True,
        )
        kept = []
        for cand in ordered:
            if any(cls._bbox_iou(cand["bbox"], k["bbox"]) >= iou_threshold for k in kept):
                continue
            kept.append(cand)
            if len(kept) >= max_keep:
                break
        return kept

    @staticmethod
    def locate_text_lines(gray_crop: np.ndarray) -> list[list[int]]:
        """
        Morphological Blackhat/Tophat + Connected-Component character localization.
        Extracts tight [x1, x2, y1, y2] plate-text ROI(s) in ~1 ms without CRAFT,
        rejecting solid borders, side state badges, blank frames, and heavy blur.
        """
        if gray_crop is None or gray_crop.size == 0:
            return []
        gray = cv2.cvtColor(gray_crop, cv2.COLOR_BGR2GRAY) if len(gray_crop.shape) == 3 else gray_crop
        h, w = gray.shape[:2]
        if h < 12 or w < 30:
            return []

        k_stroke = max(11, (min(h, w) // 5) | 1)
        se = cv2.getStructuringElement(cv2.MORPH_RECT, (k_stroke, k_stroke))

        best_boxes: list[list[int]] = []
        best_score = 0
        for morph_op in (cv2.MORPH_BLACKHAT, cv2.MORPH_TOPHAT):
            feat_img = cv2.morphologyEx(gray, morph_op, se)
            if float(np.max(feat_img)) < 25.0:
                continue
            _, bw = cv2.threshold(feat_img, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            num_labels, _, stats, _ = cv2.connectedComponentsWithStats(bw, connectivity=8)
            char_boxes = []
            for idx in range(1, num_labels):
                x, y, cw, ch, area = stats[idx]
                if ch < max(8, int(h * 0.18)) or ch > int(h * 0.85):
                    continue
                if cw < 2 or cw > int(w * 0.45):
                    continue
                if (area / float(max(cw * ch, 1))) > 0.90 or cw > int(w * 0.65):
                    continue
                char_boxes.append((x, y, x + cw, y + ch))

            if len(char_boxes) >= 3:
                med_cy = float(np.median([(b[1] + b[3]) * 0.5 for b in char_boxes]))
                med_h = float(np.median([(b[3] - b[1]) for b in char_boxes]))
                aligned = [
                    b for b in char_boxes
                    if abs(((b[1] + b[3]) * 0.5) - med_cy) <= med_h * 0.75
                ]
                if len(aligned) >= 3 and len(aligned) > best_score:
                    best_score = len(aligned)
                    x1 = max(0, min(b[0] for b in aligned) - max(6, int(med_h * 0.22)))
                    y1 = max(0, min(b[1] for b in aligned) - max(5, int(med_h * 0.20)))
                    x2 = min(w, max(b[2] for b in aligned) + max(6, int(med_h * 0.22)))
                    y2 = min(h, max(b[3] for b in aligned) + max(5, int(med_h * 0.20)))
                    best_boxes = [[int(x1), int(x2), int(y1), int(y2)]]
                    if len(aligned) >= 5 and morph_op == cv2.MORPH_BLACKHAT:
                        # High-confidence dark-ink character row isolated; skip redundant Tophat pass
                        break
        return best_boxes

    def detect_plates_opencv(self, image: np.ndarray, gray: np.ndarray | None = None) -> list:
        """
        OpenCV Morphological Plate Localization:
        Sobel vertical edge gradients, morphological closing, and contour aspect
        ratio filtering (1.8 <= w/h <= 6.5) with IoU NMS deduplication.
        """
        if image is None or image.size == 0:
            return []

        h_img, w_img = image.shape[:2]
        if h_img < 10 or w_img < 10:
            return []

        if gray is None:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
        if float(np.std(gray)) < 4.0:
            return []

        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        sobelx = cv2.Sobel(blurred, cv2.CV_8U, 1, 0, ksize=3)

        closed = cv2.morphologyEx(sobelx, cv2.MORPH_CLOSE, self._morph_rect)
        _, thresh = cv2.threshold(closed, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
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

        return self._nms_candidates(candidates, iou_threshold=0.45, max_keep=3)

    def detect_plates(self, image: np.ndarray) -> list:
        """
        Executes YOLOv8 vehicle/plate detection on full-scene camera frames paired with
        OpenCV morphological contour validation and preprocessing. Compact already-cropped
        plate inputs bypass redundant full-vehicle COCO inference cleanly.
        """
        if image is None or image.size == 0:
            return []

        gray_check = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
        if float(np.std(gray_check)) < 4.0:
            return []

        h_img, w_img = image.shape[:2]
        aspect_img = w_img / float(max(h_img, 1))
        is_compact_plate_crop = h_img <= 240 and w_img <= 640 and 1.6 <= aspect_img <= 6.5
        plate_candidates = []

        self.wait_until_ready(timeout=5.0)
        if not is_compact_plate_crop and self.yolo_model is not None:
            try:
                results = self.yolo_model(image, imgsz=320, verbose=False, device=self.device)
                if self.device == "cpu":
                    import torch
                    if torch.get_num_threads() != self.cpu_threads:
                        torch.set_num_threads(self.cpu_threads)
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

        if not plate_candidates and is_compact_plate_crop:
            # Avoid running Sobel+Contour twice if compact crop is directly a plate ROI
            edges = cv2.Canny(gray_check, 60, 180)
            edge_density = float(np.count_nonzero(edges)) / max(edges.size, 1)
            if edge_density >= 0.015:
                plate_candidates.append({
                    "bbox": {"x1": 0, "y1": 0, "x2": w_img, "y2": h_img},
                    "confidence": 0.65,
                    "crop": image,
                    "preprocessed_crop": self.preprocess_plate_crop(image),
                })

        if not plate_candidates:
            plate_candidates = self.detect_plates_opencv(image, gray=gray_check)

        # Direct cropped-plate fallback only when significant edge gradient exists
        if not plate_candidates and not is_compact_plate_crop:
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
