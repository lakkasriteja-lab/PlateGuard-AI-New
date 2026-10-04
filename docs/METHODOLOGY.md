# PlateGuard AI — Research Methodology & Technical Implementation

## 1. Abstract & Problem Definition

Automatic Number Plate Recognition (ANPR) and electronic vehicle access systems are critical components of modern urban physical security and intelligent transportation infrastructure. However, conventional access systems operate with disjointed silos: ANPR optical engines exist as independent edge appliances, parking systems run isolated ticket databases, and security teams triage incidents in disconnected loggers.

**PlateGuard AI** introduces a **unified vehicle-centric intelligence paradigm**. Rather than treating optical plate recognition as an isolated barrier event, the system anchors every operational domain—identity, access authorization, spatial parking allocation, movement history, security incident triage, and executive telemetry—to a single persistent vehicle identity across multi-tenant organizations.

---

## 2. Theoretical Framework & Perception Methodology

```
+-----------------------------------------------------------------------------------------------+
|                                    PERCEPTION PIPELINE STAGES                                 |
+-----------------------------------+-----------------------------------+-----------------------+
|  Stage 1: Vehicle & Plate Detect  |  Stage 2: Optical Enhancement     | Stage 3: Recognition  |
|  YOLOv8 Nano (Bounding BBox)      |  CLAHE + Bilateral Denoising      | EasyOCR Sequence CRNN |
+-----------------------------------+-----------------------------------+-----------------------+
```

### 2.1 License Plate Localization (YOLOv8)
The system leverages a compact, single-stage deep neural detector (`yolov8n.pt`) to locate vehicles and their corresponding license plate regions of interest (ROI). Single-stage detection provides optimal inference latency (<25ms on CPU) compared to multi-stage architectures, making it suitable for edge gateway environments.

### 2.2 Optical Preprocessing & Contrast Enhancement
License plates captured under ambient environmental lighting frequently suffer from non-uniform shadows, glare, and road grime. To maximize character recognition recall:
1. **Grayscale Conversion**: Eliminates chromatic noise.
2. **Bilateral Filtering**: Smooths localized texture noise while preserving sharp character edge gradients:
   $$I_{\text{filtered}}(x) = \frac{1}{W_p} \sum_{x_i \in \Omega} I(x_i) f_r(\|I(x_i) - I(x)\|) g_s(\|x_i - x\|)$$
3. **Contrast-Limited Adaptive Histogram Equalization (CLAHE)**: Operates on localized contextual tiles ($8 \times 8$), preventing over-amplification of background noise while boosting contrast around character strokes.
4. **Morphological Filtering & Edge Thresholding**: Sobel horizontal and vertical gradient operations accentuate rectangular character contours.

### 2.3 Deep Sequence Text Recognition (EasyOCR)
Preprocessed plate ROIs are fed into EasyOCR, utilizing:
- **CRAFT (Character Region Awareness for Text Detection)**: Identifies character bounding envelopes.
- **CRNN (Convolutional Recurrent Neural Network with CTC Loss)**: Translates character sequences into candidate strings with probability distributions.

### 2.4 Syntax Normalization & Post-Processing
Raw OCR candidate strings are normalized against Indian standard motor vehicle plate formats:
- Removing whitespace and non-alphanumeric artifacts.
- Character disambiguation (e.g., distinguishing `0` vs `O`, `1` vs `I`, `8` vs `B` based on syntactic character position).

---

## 3. Vehicle-Centric Domain Integration Architecture

```
                    +-----------------------------+
                    | Extracted Plate: TS09AB4821 |
                    +-----------------------------+
                                   |
                                   v
             +-------------------------------------------+
             | Tenant-Scoped Vehicle Registry Resolution |
             +-------------------------------------------+
                                   |
         +-------------------------+-------------------------+
         |                                                   |
         v                                                   v
+------------------+                               +------------------+
| Access Clearance |                               | Parking Engine   |
| Policy: PERMIT   |                               | Bay: A-04 (L1)   |
+------------------+                               +------------------+
         |                                                   |
         +-------------------------+-------------------------+
                                   |
                                   v
             +-------------------------------------------+
             | Chronological Vehicle Timeline Record     |
             | [09:15:22] Optical Scan @ North Gate      |
             | [09:15:23] Barrier Cleared (ALLOW)        |
             | [09:15:24] Bay A-04 Auto-Allocated        |
             | [09:15:24] Presence Marked "INSIDE"       |
             +-------------------------------------------+
```

### 3.1 State Machine Specifications
1. **Presence State Machine**:
   - `OUTSIDE` $\xrightarrow{\text{Verified Inbound Movement}}$ `INSIDE` (with active session timestamp).
   - `INSIDE` $\xrightarrow{\text{Outbound Movement}}$ `OUTSIDE` (duration computed; parking auto-released).
2. **Access Policy State Machine**:
   - Evaluates vehicle status (`REGISTERED`, `SUSPENDED`, `EXPIRED`, `BLACKLIST`, `WATCHLIST`).
   - `BLACKLIST` / `SUSPENDED` triggers instant barrier lockout and emits `SECURITY_EVENT`.
3. **Security Incident Lifecycle**:
   - `OPEN` $\rightarrow$ `ACKNOWLEDGED` $\rightarrow$ `INVESTIGATING` $\rightarrow$ `RESOLVED` / `DISMISSED`.

---

## 4. Multi-Tenant Boundary Isolation

Tenant isolation is mathematically enforced at the persistence layer. Every entity schema includes an immutable `organization_id` foreign key.

```sql
SELECT * FROM vehicles 
WHERE organization_id = 'org_nexus_01' 
  AND normalized_plate = 'TS09AB4821';
```

Cross-tenant access attempts are rejected with `HTTP 403 Forbidden`. Multi-tenant unit tests verify that identical license plate numbers registered in separate organizations remain completely isolated.

---

## 5. Security & Ingestion Hardening Mechanics

1. **Binary Magic Byte Header Inspection**: Prevents extension spoofing attacks by validating raw file headers (`FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `52 49 46 46` for WEBP, `42 4D` for BMP).
2. **Entity Size Limits**: Ingestion payloads >10MB are rejected with `HTTP 413`.
3. **Sliding-Window Rate Limiting**: In-memory thread-safe rate limiters throttle authentication endpoints (20 req/min) and vision inference endpoints (60 req/min).
4. **Correlation Tracing**: Middleware stamps all requests with `X-Request-ID` and logs structured request timings without leaking passwords or cryptographic secrets.

---

## 6. Empirical Performance Benchmarks (Audited)

Benchmark measurements conducted under local standard runtime environment:

| Operation / Subsystem | Measured Latency | Operational Target | Status |
| :--- | :---: | :---: | :---: |
| **Real AI ANPR Optical Scan** | **30.54 ms** avg | < 100 ms | **PASSED** |
| **Plate Database Lookup** | **19.94 ms** P95 | < 50 ms | **PASSED** |
| **Parking Inventory & Stats** | **17.53 ms** P95 | < 50 ms | **PASSED** |
| **Active Vehicles Inside Query** | **65.62 ms** P95 | < 100 ms | **PASSED** |
| **Camera Fleet Telemetry** | **14.52 ms** P95 | < 50 ms | **PASSED** |
| **Security Alerts Rollup** | **15.67 ms** P95 | < 50 ms | **PASSED** |
| **Operational Telemetry Snapshot** | **31.72 ms** P95 | < 50 ms | **PASSED** |
| **Bcrypt Password Hash** | **358.53 ms** | < 500 ms | **PASSED** |
| **Bcrypt Password Verify** | **402.80 ms** | < 500 ms | **PASSED** |
| **PyJWT Token Generation** | **6.95 ms** | < 10 ms | **PASSED** |

---

## 7. Limitations & Research Positioning

- **Research Scope**: PlateGuard AI does not claim that ANPR, object detection, or OCR are novel in isolation. The core research and engineering contribution is the **vehicle-centric integration architecture** that turns disparate perception models, access rules, parking allocation algorithms, and telemetry streams into a cohesive, persistent operational lifecycle.
- **Optical Conditions**: Environmental factors (extreme camera angles, severe weather, direct sunlight glare, or total darkness) can degrade optical confidence. While CLAHE preprocessing significantly enhances contrast, production night-time deployments require dedicated IR/night-vision illuminators.
