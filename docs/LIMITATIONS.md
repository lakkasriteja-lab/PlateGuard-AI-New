# PlateGuard AI — System Limitations & Constraints

To maintain strict scientific and engineering integrity, this document outlines the operational boundaries, environmental constraints, and architectural limitations of the PlateGuard AI platform.

---

## 1. Optical Perception & Environmental Constraints

1. **Illumination & Ambient Lighting**:
   - While OpenCV CLAHE (Contrast-Limited Adaptive Histogram Equalization) and bilateral filtering significantly enhance low-contrast frames, the system does not magically solve extreme pitch-black or high-glare lighting conditions.
   - **Production Requirement**: Real-world 24/7 outdoor deployments require physical cameras equipped with infrared (IR) strobe illuminators or dedicated ANPR optical sensors.

2. **Camera Angles & Perspective Distortion**:
   - Optical accuracy is optimal when camera angles are within $\pm 30^\circ$ of horizontal and vertical incident angles relative to the license plate plane.
   - Extreme wide-angle fish-eye distortion or acute vertical angles (>45°) reduce EasyOCR character detection recall.

3. **Plate Occlusion & Physical Degradation**:
   - Severely damaged, mud-covered, obscured, or non-standard decorative fonts may produce partial character dropouts or misclassifications.
   - The regex normalizer flags non-conforming character strings but cannot reconstruct entirely missing plate characters without multi-frame temporal consensus.

---

## 2. Infrastructure & Deployment Scope

1. **Edge Hardware & Physical Gateways**:
   - The edge-readiness architecture (bounded ingestion queues, decoupled camera workers, and thread-safe neural singletons) is designed for edge gateways (e.g., NVIDIA Jetson Orin or industrial IPCs).
   - However, physical edge device deployment, on-site RTSP camera network wiring, and physical relay barrier hardware integration were not physically installed in this software development phase.

2. **Distributed In-Memory Rate Limiting**:
   - The sliding-window rate limiter currently runs as an in-memory thread-safe structure within the FastAPI process.
   - In a distributed multi-node cluster behind a load balancer, rate limits operate per-process. A shared distributed cache (e.g., Redis) would be required for unified cross-cluster rate limiting.

3. **Database Schema Initialization**:
   - Schema generation is managed via SQLAlchemy ORM metadata initialization (`Base.metadata.create_all`).
   - The platform does not currently incorporate automated forward/rollback database migrations (e.g., Alembic), which would be recommended for future long-term schema evolution.

---

## 3. Performance & Benchmark Environment

1. **Hardware Specificity**:
   - Latency measurements (ANPR: 30.54ms, API P95s: 14.52ms - 65.62ms) reflect empirical execution on standard local workstation hardware (x86_64 CPU).
   - Inference latencies will vary on lower-power edge devices (e.g., Raspberry Pi) or accelerate substantially when dedicated CUDA GPUs are attached.

2. **Synthetic & Sample Testing Assets**:
   - Test suites utilize real neural inference on sample vehicle images and synthetic plate matrices. Real-world continuous 100-camera streaming workloads will require dedicated network bandwidth provisioning.
