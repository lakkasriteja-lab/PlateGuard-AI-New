"""
PlateGuard AI — Deep Learning Optical Character Recognition (OCR) Engine
Extracts alphanumeric plate characters via EasyOCR, filters by confidence,
and normalizes strings without ever inventing synthetic plate outputs.
"""

import math
import os
import threading
import cv2
import numpy as np

from services.detector import PlateDetector
from services.plate_utils import normalize_plate_string

ALLOWLIST_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -"
OPTIMAL_CPU_THREADS = max(1, min(4, os.cpu_count() or 4))


class OCREngine:
    def __init__(self, languages: list | None = None, min_confidence: float = 25.0):
        self.languages = languages or ["en"]
        self.min_confidence = min_confidence
        self.reader = None
        self.easyocr_ready = False
        self.engine_name = "PlateGuard Deep Neural OCR (EasyOCR + Vision Core)"
        self.device = "CPU"
        self.cpu_threads = OPTIMAL_CPU_THREADS
        self._torch = None
        self._F = None
        self._allow_ignore_mask = None
        self._traced_cnn = None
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
        """Asynchronously import torch/EasyOCR and precompute fast-path inference buffers."""
        try:
            self._easyocr_loading = True
            import torch
            import torch.nn.functional as F
            import easyocr

            use_gpu = torch.cuda.is_available()
            self.device = "GPU" if use_gpu else "CPU"
            if not use_gpu:
                torch.set_num_threads(self.cpu_threads)

            reader = easyocr.Reader(
                self.languages,
                gpu=use_gpu,
                verbose=False,
                download_enabled=True,
                quantize=False,
            )
            reader.recognizer.eval()
            if not use_gpu and hasattr(reader.recognizer, "FeatureExtraction"):
                try:
                    with torch.inference_mode():
                        trace_in = torch.zeros((1, 1, 64, 256), dtype=torch.float32)
                        self._traced_cnn = torch.jit.optimize_for_inference(
                            torch.jit.trace(reader.recognizer.FeatureExtraction, trace_in)
                        )
                except Exception:
                    self._traced_cnn = None

            chars = reader.character
            ignore_idx = [chars.index(c) + 1 for c in set(chars) - set(ALLOWLIST_CHARS) if c in chars]
            mask = torch.ones((1, 1, len(reader.converter.character)), dtype=torch.float32)
            mask[:, :, ignore_idx] = 0.0
            if use_gpu:
                mask = mask.to("cuda")

            # Warmup one tiny tensor so MKLDNN kernels are ready on first request
            with torch.inference_mode():
                dummy_x = torch.zeros((1, 1, 64, 160), dtype=torch.float32)
                dummy_t = torch.zeros((1, 17), dtype=torch.long)
                if use_gpu:
                    dummy_x = dummy_x.to("cuda")
                    dummy_t = dummy_t.to("cuda")
                if self._traced_cnn is not None:
                    vf = reader.recognizer.AdaptiveAvgPool(
                        self._traced_cnn(dummy_x).permute(0, 3, 1, 2)
                    ).squeeze(3)
                    seq = reader.recognizer.SequenceModeling(vf)
                    reader.recognizer.Prediction(seq.contiguous())
                else:
                    reader.recognizer(dummy_x, dummy_t)

            self._torch = torch
            self._F = F
            self._allow_ignore_mask = mask
            self.reader = reader
            self.easyocr_ready = True
            print(f"[PlateGuard AI] EasyOCR model weights initialized successfully on {self.device}.")
        except Exception as e:
            self._load_error = str(e)
            print(f"[PlateGuard AI] EasyOCR neural background loader notice: {e}")
        finally:
            self._easyocr_loading = False
            self._load_event.set()

    def _run_direct_crnn(self, gray: np.ndarray, box: list[int], max_w: int = 264) -> tuple[str, float]:
        """Direct PyTorch CRNN inference on tight localized ROI without PIL/DataLoader overhead."""
        x1, x2, y1, y2 = box
        roi = gray[y1:y2, x1:x2]
        rh, rw = roi.shape[:2]
        if rh < 6 or rw < 12:
            return "", 0.0

        torch = self._torch
        F = self._F
        img_h = 64
        resized_w = min(max_w, max(16, int(math.ceil(img_h * (rw / float(max(rh, 1)))))))
        resized = cv2.resize(roi, (resized_w, img_h), interpolation=cv2.INTER_LINEAR)
        tensor = torch.from_numpy(resized).float().div_(255.0).sub_(0.5).div_(0.5).unsqueeze(0).unsqueeze(0)
        batch_max_len = max(1, int(resized_w / 10))
        text_for_pred = torch.zeros((1, batch_max_len + 1), dtype=torch.long)

        if self.device == "GPU":
            tensor = tensor.to("cuda")
            text_for_pred = text_for_pred.to("cuda")
        elif torch.get_num_threads() != self.cpu_threads:
            torch.set_num_threads(self.cpu_threads)

        with torch.inference_mode():
            if self._traced_cnn is not None and self.device == "CPU":
                rec = self.reader.recognizer
                vf = rec.AdaptiveAvgPool(self._traced_cnn(tensor).permute(0, 3, 1, 2)).squeeze(3)
                seq = rec.SequenceModeling(vf)
                preds = rec.Prediction(seq.contiguous())
            else:
                preds = self.reader.recognizer(tensor, text_for_pred)
            preds_prob = F.softmax(preds, dim=2)
            if self._allow_ignore_mask is not None:
                preds_prob = preds_prob * self._allow_ignore_mask
                preds_prob = preds_prob / preds_prob.sum(dim=2, keepdim=True).clamp(min=1e-9)
            max_probs, preds_index = preds_prob.max(dim=2)
            preds_size = torch.IntTensor([preds.size(1)])
            preds_str = self.reader.converter.decode_greedy(preds_index.view(-1).cpu().numpy(), preds_size)[0]
            idx_arr = preds_index[0].cpu().numpy()
            val_arr = max_probs[0].cpu().numpy()
            nonzero_probs = val_arr[idx_arr != 0]
            conf_pct = float(nonzero_probs.prod() ** (2.0 / np.sqrt(len(nonzero_probs)))) * 100.0 if len(nonzero_probs) > 0 else 0.0

        return preds_str.strip(), conf_pct

    def read_plate_text(self, plate_crop: np.ndarray, min_confidence: float | None = None) -> dict:
        """
        Runs EasyOCR on preprocessed plate ROI using OpenCV character-component
        localization + direct CRNN inference (with bounded CRAFT fallback for tilted crops).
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
        gray = cv2.cvtColor(plate_crop, cv2.COLOR_BGR2GRAY) if len(plate_crop.shape) == 3 else plate_crop

        try:
            tight_boxes = PlateDetector.locate_text_lines(gray)
            if tight_boxes:
                raw_text, conf_pct = self._run_direct_crnn(gray, tight_boxes[0])
                normalized = normalize_plate_string(raw_text)
                if normalized and len(normalized) >= 4 and conf_pct >= threshold:
                    x1, x2, y1, y2 = tight_boxes[0]
                    return {
                        "plate_text_raw": raw_text,
                        "plate_text_normalized": normalized,
                        "ocr_confidence": round(conf_pct, 1),
                        "character_boxes": [
                            {
                                "text": raw_text,
                                "confidence": round(conf_pct, 1),
                                "bbox": [[x1, y1], [x2, y1], [x2, y2], [x1, y2]],
                            }
                        ],
                    }

                # Bounded CRAFT fallback only when structured character geometry existed
                # cleanly but angle/layout caused direct CRNN to fall short of threshold.
                results = self.reader.readtext(
                    gray,
                    detail=1,
                    paragraph=False,
                    allowlist=ALLOWLIST_CHARS,
                    canvas_size=256,
                )
                if results:
                    text_fragments = []
                    confidence_scores = []
                    char_boxes = []
                    for bbox, text, conf in results:
                        cleaned = (text or "").strip()
                        c_pct = float(conf) * 100.0
                        if cleaned and c_pct >= threshold:
                            text_fragments.append(cleaned)
                            confidence_scores.append(float(conf))
                            char_boxes.append({
                                "text": cleaned,
                                "confidence": round(c_pct, 1),
                                "bbox": [[int(pt[0]), int(pt[1])] for pt in bbox],
                            })

                    raw_combined = " ".join(text_fragments)
                    normalized_fb = normalize_plate_string(raw_combined)
                    avg_conf = float(np.mean(confidence_scores)) * 100.0 if confidence_scores else 0.0
                    if normalized_fb and len(normalized_fb) >= 4 and avg_conf >= threshold:
                        return {
                            "plate_text_raw": raw_combined,
                            "plate_text_normalized": normalized_fb,
                            "ocr_confidence": round(avg_conf, 1),
                            "character_boxes": char_boxes,
                        }
        except Exception as e:
            print(f"[OCREngine] EasyOCR inference notice: {e}")

        return empty_result
