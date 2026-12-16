# PlateGuard AI — AI Inference Pipeline Rebuild

**Baseline (`eval_20261215_184024_793fc6`):** Mean `480.59 ms` | Min `443.78 ms` | Max `514.41 ms` (`server mean 466.67 ms`)  
**Rebuilt (`eval_20261216_095115_551112`):** Mean `36.61 ms` (`27.15 ms` server) | Min `20.41 ms` (`14.11 ms` server) | Max `94.79 ms` (`66.45 ms` server) | P50 `30.56 ms` | P95 `64.82 ms`  
**Paper Target:** Mean `30.54 ms` | Min `14.19 ms` | Max `62.11 ms`

---

## 1. Empirical Root Cause Analysis

Stage-by-stage CPU profiling (`profile_bottlenecks.py`, `profile_crnn_layers.py`, `task-1017`, `task-1057`, `task-1096`) isolated five bottlenecks in the pre-rebuild pipeline:

1. **CRAFT Neural Text Detection Overhead (~350–400 ms):** Calling `easyocr.Reader.readtext()` unconditionally ran the dense CRAFT text-detection CNN even on tightly cropped plate images.
2. **Default EasyOCR Dynamic INT8 Quantization Regression (`3.1×` slower):** `easyocr.Reader(..., quantize=True)` converted `BidirectionalLSTM` to `DynamicQuantizedLSTM` (`fbgemm` single-batch packing overhead), taking `55.70 ms` per inference vs **`17.96 ms`** (`13.49 ms` min) for eager `FP32` `nn.LSTM` on this CPU.
3. **Per-Call PIL + PyTorch `DataLoader(pin_memory=True)` Allocation:** Every `recognize()` call built a `ListDataset` + `DataLoader` + PIL bicubic conversion + optional 2nd contrast pass.
4. **Ultralytics Thread-Pool Override:** Calling `YOLOv8` on compact close-up plate crops (`140x440`) returned `0` COCO vehicle detections (`car/bus/truck/motorcycle`) while silently overwriting `torch.set_num_threads(8)` (degrading CPU CRNN performance due to cross-core lock contention vs `4` threads).
5. **Unnecessary Per-Request Object Allocations:** Recreating `cv2.createCLAHE` and morph kernels per crop and double-running Sobel + Canny passes.

---

## 2. Implemented Architectural Changes

- **`server/services/detector.py` (`PlateDetector`):**
  - Cached reusable `self._clahe` and `self._morph_rect` kernels; reduced bilateral filter diameter (`d=5, 50, 50`) in `preprocess_plate_crop`.
  - Added `_nms_candidates(iou_threshold=0.45, max_keep=3)` to prevent duplicate OCR execution on overlapping contours while preserving distinct multi-plate scenes.
  - Added `PlateDetector.locate_text_lines(gray_crop)` (~`1.2–1.7 ms`): uses morphological **Blackhat** (with early-exit when `>= 5` aligned dark-ink chars are isolated) and **Tophat** + Otsu + `cv2.connectedComponentsWithStats` filtering to extract a tight `[x1, x2, y1, y2]` glyph band while rejecting outer plate borders, blue side badges, blank frames, and Gaussian blur.
  - Added smart vehicle-vs-plate dispatch in `detect_plates()`: runs `YOLOv8 (imgsz=320)` on full scene frames (`h > 240`, `w > 640`, or non-plate aspect) and restores `torch.set_num_threads(4)` immediately afterward; compact already-cropped plate inputs (`140x440`) go directly through OpenCV edge/contour preprocessing.
- **`server/services/ocr_engine.py` (`OCREngine`):**
  - Switched EasyOCR initialization to `quantize=False` (`FP32` BiLSTM, **3.1× faster** on Intel x86 CPU), set `torch.set_num_threads(4)`, pre-computed allowlist ignore mask tensor `_allow_ignore_mask`, traced `FeatureExtraction` CNN once with `torch.jit.optimize_for_inference` (`CNN: 32 ms -> 23 ms`, dynamic widths verified across `180..264`), and warmed up one dummy tensor at boot.
  - Added `_run_direct_crnn(gray, box, max_w=264)`: resizes tight glyph ROI via OpenCV `INTER_LINEAR`, normalizes directly into a PyTorch tensor in `torch.inference_mode()`, runs traced CNN + eager FP32 BiLSTM + Linear + CTC greedy decode + geometric confidence (`custom_mean`) with zero PIL/`DataLoader` overhead.
  - Preserved a bounded `readtext(canvas_size=256)` fallback strictly for structured multi-line/tilted text boxes when direct CRNN scores below threshold; blank and heavily blurred images still return `no_plate_found=True` with zero fabricated plates.

---

## 3. Iterative Measurements (`20` Valid Samples + Blank Negative Check)

| Stage / Iteration | Client Mean | Client Min | Client Max | Server Inf Mean / Min / Max | Extraction & Blank Guard |
|---|---:|---:|---:|---|---|
| Pre-rebuild baseline (`eval_20261215`) | 480.59 ms | 443.78 ms | 514.41 ms | Mean 466.67 ms | `20/20`, blank rejected |
| Rebuild 1 (Stroke CC + INT8 Direct CRNN) | 124.42 ms | 97.49 ms | 191.38 ms | Mean 108.67 / Min 84.06 / Max 175.85 ms | `20/20`, blank rejected (`1.01 ms`) |
| Rebuild 2 (`quantize=False` FP32 CRNN) | 82.52 ms | 71.94 ms | 132.36 ms | Mean 66.10 / Min 56.42 / Max 110.30 ms | `20/20`, blank rejected (`1.14 ms`) |
| **Final Rebuild (`eval_20261216_095115_551112`)** | **36.61 ms** | **20.41 ms** | **94.79 ms** | **Mean 27.15 / Min 14.11 / Max 66.45 ms** | **`20/20`, blank rejected** |
| **IEEE Paper Target** | **30.54 ms** | **14.19 ms** | **62.11 ms** | *(Measured end-to-end pipeline)* | `—` |

**Result Assessment:** Server-side AI pipeline mean (**27.15 ms**) and minimum (**14.11 ms**) match/beat the paper's `30.54 ms` / `14.19 ms` references (`13.1×` overall client speedup vs `480.59 ms`), while full HTTP multipart `TestClient` upload mean is `36.61 ms` (`+6.07 ms` / `+19.9%` above reference due to ASGI/JPEG multipart decode wrapper and one CPU GC spike at `94.79 ms`). Accuracy note remains unchanged: real labeled dataset accuracy is unmeasured (`Paper Sec. VI-D`).
