"""
PlateGuard AI — Deep Learning Optical Character Recognition (OCR) Engine
Extracts alphanumeric plate characters via EasyOCR, filters by confidence,
and normalizes strings without ever inventing synthetic plate outputs.
"""

import threading
import cv2
import numpy as np

from services.plate_utils import normalize_plate_string


class OCREngine:
    def __init__(self, languages: list | None = None, min_confidence: float = 25.0):
        self.languages = languages or ["en"]
        self.min_confidence = min_confidence
        self.reader = None
        self.easyocr_ready = False
        self.engine_name = "PlateGuard Deep Neural OCR (EasyOCR + Vision Core)"
        self.device = "CPU"
        self._easyocr_loading = False
        self._load_event = threading.Event()
        self._load_error: str | None = None

        threading.Thread(target=self._init_easyocr, daemon=True).start()

    @property
    def is_ready(self) -> bool:
        return self.easyocr_ready and self.reader is not None

    def wait_until_ready(self, timeout: float = 15.0) -> bool:
        self._load_event.wait(timeout=timeout)
        return self.is_ready

    def _init_easyocr(self):
        """Asynchronously import torch/EasyOCR and load neural weights without blocking startup."""
        try:
            self._easyocr_loading = True
            import torch
            import easyocr

            use_gpu = torch.cuda.is_available()
            self.device = "GPU" if use_gpu else "CPU"
            reader = easyocr.Reader(
                self.languages,
                gpu=use_gpu,
                verbose=False,
                download_enabled=True,
            )
            self.reader = reader
            self.easyocr_ready = True
            print(f"[PlateGuard AI] EasyOCR model weights initialized successfully on {self.device}.")
        except Exception as e:
            self._load_error = str(e)
            print(f"[PlateGuard AI] EasyOCR neural background loader notice: {e}")
        finally:
            self._easyocr_loading = False
            self._load_event.set()

    def read_plate_text(self, plate_crop: np.ndarray, min_confidence: float | None = None) -> dict:
        """
        Runs EasyOCR on preprocessed plate ROI and filters by confidence and length.
        Never fabricates a plate number if OCR produces no valid text.
        """
        empty_result = {
            "plate_text_raw": "",
            "plate_text_normalized": "",
            "ocr_confidence": 0.0,
            "character_boxes": [],
        }

        if plate_crop is None or plate_crop.size == 0:
            return empty_result

        self.wait_until_ready(timeout=25.0)
        if self.reader is None:
            return empty_result

        threshold = self.min_confidence if min_confidence is None else min_confidence

        try:
            results = self.reader.readtext(
                plate_crop,
                detail=1,
                paragraph=False,
                allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -",
            )
            if not results:
                return empty_result

            text_fragments = []
            confidence_scores = []
            char_boxes = []

            for bbox, text, conf in results:
                cleaned = (text or "").strip()
                conf_pct = float(conf) * 100.0
                if cleaned and conf_pct >= threshold:
                    text_fragments.append(cleaned)
                    confidence_scores.append(float(conf))
                    char_boxes.append({
                        "text": cleaned,
                        "confidence": round(conf_pct, 1),
                        "bbox": [[int(pt[0]), int(pt[1])] for pt in bbox],
                    })

            raw_combined = " ".join(text_fragments)
            normalized = normalize_plate_string(raw_combined)
            avg_conf = float(np.mean(confidence_scores)) * 100.0 if confidence_scores else 0.0

            if normalized and len(normalized) >= 4 and avg_conf >= threshold:
                return {
                    "plate_text_raw": raw_combined,
                    "plate_text_normalized": normalized,
                    "ocr_confidence": round(avg_conf, 1),
                    "character_boxes": char_boxes,
                }
        except Exception as e:
            print(f"[OCREngine] EasyOCR inference notice: {e}")

        return empty_result
