/**
 * PlateGuard AI — High-Throughput Stream Ingestion & Multi-Camera Edge Architecture Service
 *
 * Implements:
 * - Multi-tenant Camera Entity Registry & Health State Machine
 * - Decoupled Display FPS vs Target Inference FPS Frame Sampling
 * - Bounded Inference Queue with Stale-Frame Dropping to prevent CPU overload
 * - Controlled AI ANPR Worker execution (using Phase 5A Real AI YOLOv8 + EasyOCR)
 * - Automatic pipeline integration: Camera -> ANPR -> Vehicle Lookup -> Access Policy -> Entry/Exit -> Parking
 * - Deterministic Camera Health & Organization Telemetry Rollup
 * - Multi-Tenant Organization Isolation (org_nexus_01 vs org_apollo_02)
 */

import vehiclesService, { normalizePlateString } from './vehicles.js';
import accessService from './access.js';
import entryExitService from './entryExit.js';
import parkingService from './parking.js';
import anprService from './anpr.js';

// Configuration Defaults
export const INFERENCE_QUEUE_MAX_DEPTH = 10; // Maximum queued jobs before dropping stale frames
export const DEFAULT_TARGET_INFERENCE_FPS = 3; // Safe default for CPU laptops (3 FPS)
export const MIN_INFERENCE_FPS = 1;
export const MAX_INFERENCE_FPS = 15;
export const CAMERA_OFFLINE_TIMEOUT_MS = 120 * 1000; // 2 minutes without frames => OFFLINE
export const CAMERA_DEGRADED_LATENCY_THRESHOLD_MS = 800; // > 800ms latency => DEGRADED

// Supported Camera Enums
export const CAMERA_TYPES = ['ENTRY', 'EXIT', 'PARKING', 'SECURITY', 'MULTI_DIRECTION'];
export const SOURCE_TYPES = ['WEBCAM', 'VIDEO_FILE', 'RTSP', 'HTTP_STREAM', 'SIMULATED'];
export const CAMERA_STATUSES = ['ONLINE', 'OFFLINE', 'DEGRADED', 'STARTING', 'STOPPED'];
export const DIRECTIONS = ['IN', 'OUT', 'BOTH', 'UNKNOWN'];

// Initial Pre-seeded Edge Cameras
export const DEFAULT_CAMERAS = [
  // Org 1: Nexus Tech Park (org_nexus_01)
  {
    cameraId: 'CAM-NX-01',
    organizationId: 'org_nexus_01',
    name: 'Main Gate Inbound Primary ANPR (Lane 1)',
    location: 'Gate Alpha — Primary Campus Entrance',
    gateId: 'MAIN_GATE',
    lane: 'Lane 1 Inbound',
    direction: 'IN',
    cameraType: 'ENTRY',
    sourceType: 'SIMULATED',
    streamUrl: 'rtsp://edge-gateway.nexus.internal:554/live/gate-alpha-inbound',
    status: 'ONLINE',
    enabled: true,
    inferenceEnabled: true,
    targetInferenceFps: 4,
    displayFps: 30,
    createdAt: '2026-09-01T08:00:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  {
    cameraId: 'CAM-NX-02',
    organizationId: 'org_nexus_01',
    name: 'North Staff Terminal Outbound (Lane 4)',
    location: 'Gate Bravo — North Parking Deck Exit',
    gateId: 'NORTH_GATE',
    lane: 'Lane 4 Outbound',
    direction: 'OUT',
    cameraType: 'EXIT',
    sourceType: 'SIMULATED',
    streamUrl: 'rtsp://edge-gateway.nexus.internal:554/live/gate-bravo-outbound',
    status: 'ONLINE',
    enabled: true,
    inferenceEnabled: true,
    targetInferenceFps: 3,
    displayFps: 30,
    createdAt: '2026-09-01T08:30:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  {
    cameraId: 'CAM-NX-03',
    organizationId: 'org_nexus_01',
    name: 'Staff Express Lane ANPR Fast-Track',
    location: 'Gate Charlie — Employee VIP Corridor',
    gateId: 'STAFF_GATE',
    lane: 'Express Lane 1',
    direction: 'IN',
    cameraType: 'ENTRY',
    sourceType: 'SIMULATED',
    streamUrl: 'rtsp://edge-gateway.nexus.internal:554/live/staff-express',
    status: 'ONLINE',
    enabled: true,
    inferenceEnabled: true,
    targetInferenceFps: 5,
    displayFps: 30,
    createdAt: '2026-09-02T09:00:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  {
    cameraId: 'CAM-NX-04',
    organizationId: 'org_nexus_01',
    name: 'Service & Logistics Loading Dock ANPR',
    location: 'Gate Delta — Heavy Logistics Depot',
    gateId: 'SERVICE_GATE',
    lane: 'Dock Lane 1',
    direction: 'BOTH',
    cameraType: 'MULTI_DIRECTION',
    sourceType: 'SIMULATED',
    streamUrl: 'rtsp://edge-gateway.nexus.internal:554/live/logistics-dock',
    status: 'DEGRADED',
    enabled: true,
    inferenceEnabled: true,
    targetInferenceFps: 2,
    displayFps: 25,
    createdAt: '2026-09-03T11:15:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  {
    cameraId: 'CAM-NX-05',
    organizationId: 'org_nexus_01',
    name: 'Campus Perimeter Security West Tower',
    location: 'West Perimeter Fence Perimeter',
    gateId: 'EMERGENCY_GATE',
    lane: 'Priority Rapid Lane',
    direction: 'UNKNOWN',
    cameraType: 'SECURITY',
    sourceType: 'SIMULATED',
    streamUrl: 'rtsp://edge-gateway.nexus.internal:554/live/west-perimeter',
    status: 'STOPPED',
    enabled: false,
    inferenceEnabled: false,
    targetInferenceFps: 1,
    displayFps: 15,
    createdAt: '2026-09-04T14:20:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  // Org 2: Apollo Hospital (org_apollo_02)
  {
    cameraId: 'CAM-AP-01',
    organizationId: 'org_apollo_02',
    name: 'Apollo Trauma Emergency Entrance ANPR',
    location: 'Emergency Wing Trauma Center',
    gateId: 'APOLLO_EMERGENCY_GATE',
    lane: 'Trauma Bay Fast Lane',
    direction: 'IN',
    cameraType: 'ENTRY',
    sourceType: 'SIMULATED',
    streamUrl: 'rtsp://edge-apollo.internal:554/live/trauma-entry',
    status: 'ONLINE',
    enabled: true,
    inferenceEnabled: true,
    targetInferenceFps: 4,
    displayFps: 30,
    createdAt: '2026-09-05T07:45:00.000Z',
    updatedAt: new Date().toISOString(),
  },
];

// Pre-seeded Camera Health Telemetry
const DEFAULT_CAMERA_HEALTH = {
  'CAM-NX-01': {
    lastFrameAt: new Date(Date.now() - 2 * 1000).toISOString(),
    lastInferenceAt: new Date(Date.now() - 4 * 1000).toISOString(),
    inferenceLatencyMs: 42,
    framesReceived: 14250,
    framesProcessed: 1420,
    framesDropped: 12,
    recognitionCount: 38,
    errorCount: 0,
    uptime: 86400,
    queueDepth: 1,
    latestPlate: 'TS09AB4821',
    latestConfidence: 98.7,
  },
  'CAM-NX-02': {
    lastFrameAt: new Date(Date.now() - 3 * 1000).toISOString(),
    lastInferenceAt: new Date(Date.now() - 6 * 1000).toISOString(),
    inferenceLatencyMs: 48,
    framesReceived: 12800,
    framesProcessed: 960,
    framesDropped: 4,
    recognitionCount: 24,
    errorCount: 0,
    uptime: 72000,
    queueDepth: 0,
    latestPlate: 'MH12PK3456',
    latestConfidence: 95.8,
  },
  'CAM-NX-03': {
    lastFrameAt: new Date(Date.now() - 1 * 1000).toISOString(),
    lastInferenceAt: new Date(Date.now() - 3 * 1000).toISOString(),
    inferenceLatencyMs: 38,
    framesReceived: 18400,
    framesProcessed: 1840,
    framesDropped: 0,
    recognitionCount: 42,
    errorCount: 0,
    uptime: 90000,
    queueDepth: 0,
    latestPlate: 'KA05EV2024',
    latestConfidence: 94.2,
  },
  'CAM-NX-04': {
    lastFrameAt: new Date(Date.now() - 5 * 1000).toISOString(),
    lastInferenceAt: new Date(Date.now() - 12 * 1000).toISOString(),
    inferenceLatencyMs: 920, // High latency => DEGRADED
    framesReceived: 9800,
    framesProcessed: 540,
    framesDropped: 68,
    recognitionCount: 14,
    errorCount: 3,
    uptime: 43200,
    queueDepth: 4,
    latestPlate: 'DL01CZ9999',
    latestConfidence: 96.2,
  },
  'CAM-NX-05': {
    lastFrameAt: null,
    lastInferenceAt: null,
    inferenceLatencyMs: 0,
    framesReceived: 0,
    framesProcessed: 0,
    framesDropped: 0,
    recognitionCount: 0,
    errorCount: 0,
    uptime: 0,
    queueDepth: 0,
    latestPlate: null,
    latestConfidence: 0,
  },
  'CAM-AP-01': {
    lastFrameAt: new Date(Date.now() - 2 * 1000).toISOString(),
    lastInferenceAt: new Date(Date.now() - 5 * 1000).toISOString(),
    inferenceLatencyMs: 36,
    framesReceived: 11200,
    framesProcessed: 890,
    framesDropped: 2,
    recognitionCount: 19,
    errorCount: 0,
    uptime: 64000,
    queueDepth: 0,
    latestPlate: 'TS07EM1000',
    latestConfidence: 98.9,
  },
};

// Storage Keys
const STORAGE_KEYS = {
  CAMERAS: 'plateguard_edge_cameras',
  HEALTH: 'plateguard_camera_health',
  QUEUE: 'plateguard_inference_queue',
};

// Internal In-Memory State for Real-Time Streaming & Queue Management
let inMemoryInferenceQueue = [];
let activeWorkersCount = 0;

// Storage Helpers
const getStoredCameras = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.CAMERAS);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem(STORAGE_KEYS.CAMERAS, JSON.stringify(DEFAULT_CAMERAS));
  return DEFAULT_CAMERAS;
};

const getStoredHealth = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.HEALTH);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }
  localStorage.setItem(STORAGE_KEYS.HEALTH, JSON.stringify(DEFAULT_CAMERA_HEALTH));
  return DEFAULT_CAMERA_HEALTH;
};

const saveCameras = (cameras) => {
  localStorage.setItem(STORAGE_KEYS.CAMERAS, JSON.stringify(cameras));
};

const saveHealth = (health) => {
  localStorage.setItem(STORAGE_KEYS.HEALTH, JSON.stringify(health));
};

export const camerasService = {
  /**
   * 1. Get all cameras for an organization with optional filtering
   */
  getCameras: async (organizationId, filters = {}) => {
    const orgId = organizationId || 'org_nexus_01';
    let cameras = getStoredCameras().filter((c) => c.organizationId === orgId);

    if (filters.status && filters.status !== 'ALL') {
      cameras = cameras.filter((c) => c.status === filters.status);
    }
    if (filters.gateId && filters.gateId !== 'ALL') {
      cameras = cameras.filter((c) => c.gateId === filters.gateId);
    }
    if (filters.direction && filters.direction !== 'ALL') {
      cameras = cameras.filter((c) => c.direction === filters.direction);
    }
    if (filters.cameraType && filters.cameraType !== 'ALL') {
      cameras = cameras.filter((c) => c.cameraType === filters.cameraType);
    }
    if (filters.sourceType && filters.sourceType !== 'ALL') {
      cameras = cameras.filter((c) => c.sourceType === filters.sourceType);
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toUpperCase();
      cameras = cameras.filter(
        (c) =>
          c.name.toUpperCase().includes(q) ||
          c.cameraId.toUpperCase().includes(q) ||
          c.location.toUpperCase().includes(q) ||
          c.gateId.toUpperCase().includes(q) ||
          c.lane.toUpperCase().includes(q)
      );
    }

    return cameras;
  },

  /**
   * 2. Get a single camera by ID (organization-scoped)
   */
  getCamera: async (cameraId, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const camera = getStoredCameras().find(
      (c) => c.cameraId === cameraId && c.organizationId === orgId
    );
    if (!camera) return null;

    const health = await camerasService.getCameraHealth(cameraId, orgId);
    return { ...camera, health };
  },

  /**
   * 3. Create a new Edge Camera (Admin Only)
   */
  createCamera: async (data, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    if (!data.name || !data.name.trim()) {
      throw new Error('Camera name is required.');
    }
    if (!data.gateId) {
      throw new Error('Gate assignment is required for operational camera.');
    }

    const targetFps = Math.max(
      MIN_INFERENCE_FPS,
      Math.min(MAX_INFERENCE_FPS, Number(data.targetInferenceFps) || DEFAULT_TARGET_INFERENCE_FPS)
    );

    const cameraId = data.cameraId || `CAM-${orgId === 'org_apollo_02' ? 'AP' : 'NX'}-${Date.now().toString().slice(-4)}`;
    const now = new Date().toISOString();

    const newCamera = {
      cameraId,
      organizationId: orgId,
      name: data.name.trim(),
      location: data.location?.trim() || 'Facility Perimeter Gate',
      gateId: data.gateId,
      lane: data.lane?.trim() || 'Lane 1',
      direction: data.direction || 'IN',
      cameraType: data.cameraType || 'ENTRY',
      sourceType: data.sourceType || 'SIMULATED',
      streamUrl: data.streamUrl?.trim() || `rtsp://edge-gateway.internal:554/live/${cameraId.toLowerCase()}`,
      status: 'ONLINE',
      enabled: data.enabled !== false,
      inferenceEnabled: data.inferenceEnabled !== false,
      targetInferenceFps: targetFps,
      displayFps: Number(data.displayFps) || 30,
      createdAt: now,
      updatedAt: now,
    };

    const cameras = getStoredCameras();
    const updatedCameras = [...cameras, newCamera];
    saveCameras(updatedCameras);

    // Initialize health tracker
    const healthStore = getStoredHealth();
    healthStore[cameraId] = {
      lastFrameAt: now,
      lastInferenceAt: null,
      inferenceLatencyMs: 0,
      framesReceived: 0,
      framesProcessed: 0,
      framesDropped: 0,
      recognitionCount: 0,
      errorCount: 0,
      uptime: 0,
      queueDepth: 0,
      latestPlate: null,
      latestConfidence: 0,
    };
    saveHealth(healthStore);

    return newCamera;
  },

  /**
   * 4. Update Camera Configuration (Admin Only)
   */
  updateCamera: async (cameraId, data, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const cameras = getStoredCameras();
    const index = cameras.findIndex(
      (c) => c.cameraId === cameraId && c.organizationId === orgId
    );

    if (index === -1) {
      throw new Error(`Camera '${cameraId}' not found in organization.`);
    }

    const existing = cameras[index];
    const targetFps = data.targetInferenceFps !== undefined
      ? Math.max(MIN_INFERENCE_FPS, Math.min(MAX_INFERENCE_FPS, Number(data.targetInferenceFps)))
      : existing.targetInferenceFps;

    const updatedCamera = {
      ...existing,
      name: data.name !== undefined ? data.name.trim() : existing.name,
      location: data.location !== undefined ? data.location.trim() : existing.location,
      gateId: data.gateId || existing.gateId,
      lane: data.lane !== undefined ? data.lane.trim() : existing.lane,
      direction: data.direction || existing.direction,
      cameraType: data.cameraType || existing.cameraType,
      sourceType: data.sourceType || existing.sourceType,
      streamUrl: data.streamUrl !== undefined ? data.streamUrl.trim() : existing.streamUrl,
      status: data.status || existing.status,
      enabled: data.enabled !== undefined ? Boolean(data.enabled) : existing.enabled,
      inferenceEnabled: data.inferenceEnabled !== undefined ? Boolean(data.inferenceEnabled) : existing.inferenceEnabled,
      targetInferenceFps: targetFps,
      displayFps: data.displayFps !== undefined ? Number(data.displayFps) : existing.displayFps,
      updatedAt: new Date().toISOString(),
    };

    cameras[index] = updatedCamera;
    saveCameras(cameras);
    return updatedCamera;
  },

  /**
   * 5. Delete Camera (Admin Only)
   */
  deleteCamera: async (cameraId, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const cameras = getStoredCameras();
    const filtered = cameras.filter(
      (c) => !(c.cameraId === cameraId && c.organizationId === orgId)
    );

    if (filtered.length === cameras.length) {
      throw new Error(`Camera '${cameraId}' not found in organization.`);
    }

    saveCameras(filtered);
    const healthStore = getStoredHealth();
    delete healthStore[cameraId];
    saveHealth(healthStore);
    return { success: true, cameraId };
  },

  /**
   * 6. Enable / Disable Camera
   */
  enableCamera: async (cameraId, organizationId) => {
    return camerasService.updateCamera(cameraId, { enabled: true, status: 'ONLINE' }, organizationId);
  },

  disableCamera: async (cameraId, organizationId) => {
    return camerasService.updateCamera(
      cameraId,
      { enabled: false, inferenceEnabled: false, status: 'STOPPED' },
      organizationId
    );
  },

  /**
   * 7. Start / Stop Camera Stream Ingestion (Admin or Operator)
   */
  startCamera: async (cameraId, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const camera = await camerasService.getCamera(cameraId, orgId);
    if (!camera) throw new Error(`Camera '${cameraId}' not found.`);
    if (!camera.enabled) throw new Error(`Cannot start disabled camera '${cameraId}'. Enable it first.`);

    return camerasService.updateCamera(cameraId, { status: 'ONLINE' }, orgId);
  },

  stopCamera: async (cameraId, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    return camerasService.updateCamera(cameraId, { status: 'STOPPED' }, orgId);
  },

  /**
   * 8. Ingest Video Frame with Controlled Inference Sampling
   * Decouples natural display frame rate (e.g. 30 FPS) from target AI inference rate (e.g. 3 FPS).
   */
  ingestFrame: async (cameraId, frameData, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const cameras = getStoredCameras();
    const camera = cameras.find((c) => c.cameraId === cameraId && c.organizationId === orgId);

    if (!camera || !camera.enabled || camera.status === 'STOPPED') {
      return { status: 'IGNORED', reason: 'Camera inactive or disabled' };
    }

    const now = Date.now();
    const healthStore = getStoredHealth();
    const health = healthStore[cameraId] || {
      lastFrameAt: null,
      lastInferenceAt: null,
      inferenceLatencyMs: 0,
      framesReceived: 0,
      framesProcessed: 0,
      framesDropped: 0,
      recognitionCount: 0,
      errorCount: 0,
      uptime: 0,
      queueDepth: 0,
    };

    // Increment raw frame ingestion counter
    health.framesReceived = (health.framesReceived || 0) + 1;
    health.lastFrameAt = new Date(now).toISOString();

    // Evaluate Frame Sampling Interval (ms = 1000 / targetInferenceFps)
    const targetFps = camera.targetInferenceFps || DEFAULT_TARGET_INFERENCE_FPS;
    const samplingIntervalMs = Math.round(1000 / targetFps);

    const lastSampledTime = health.lastSampledAt
      ? new Date(health.lastSampledAt).getTime()
      : (health.lastInferenceAt ? new Date(health.lastInferenceAt).getTime() : 0);

    const shouldSampleForInference = camera.inferenceEnabled && (now - lastSampledTime >= samplingIntervalMs);

    let queueResult = null;
    if (shouldSampleForInference && frameData) {
      health.lastSampledAt = new Date(now).toISOString();
      queueResult = camerasService.enqueueInferenceJob(cameraId, frameData, orgId);
    }

    health.queueDepth = inMemoryInferenceQueue.filter((j) => j.cameraId === cameraId).length;
    healthStore[cameraId] = health;
    saveHealth(healthStore);

    return {
      status: 'INGESTED',
      sampledForInference: shouldSampleForInference,
      queueResult,
      framesReceived: health.framesReceived,
    };
  },

  /**
   * 9. Bounded Inference Queue Management with Stale-Frame Dropping Strategy
   * Drops stale/older frames when queue depth exceeds threshold to prevent CPU/memory overload.
   */
  enqueueInferenceJob: (cameraId, frameData, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const cameraQueue = inMemoryInferenceQueue.filter(
      (j) => j.cameraId === cameraId && j.organizationId === orgId
    );

    let droppedJob = null;
    if (cameraQueue.length >= INFERENCE_QUEUE_MAX_DEPTH) {
      // Stale frame dropping: Drop oldest pending frame for this camera
      const oldestIndex = inMemoryInferenceQueue.findIndex(
        (j) => j.cameraId === cameraId && j.organizationId === orgId && j.status === 'QUEUED'
      );
      if (oldestIndex !== -1) {
        droppedJob = inMemoryInferenceQueue.splice(oldestIndex, 1)[0];
        droppedJob.status = 'DROPPED';

        // Update dropped counter
        const healthStore = getStoredHealth();
        if (healthStore[cameraId]) {
          healthStore[cameraId].framesDropped = (healthStore[cameraId].framesDropped || 0) + 1;
          saveHealth(healthStore);
        }
      }
    }

    const job = {
      jobId: `JOB-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      organizationId: orgId,
      cameraId,
      timestamp: new Date().toISOString(),
      frameData,
      priority: 'NORMAL',
      status: 'QUEUED',
    };

    inMemoryInferenceQueue.push(job);
    return { job, droppedJob, currentQueueDepth: inMemoryInferenceQueue.length };
  },

  /**
   * 10. Worker Unit: Process Next Inference Job via Real AI ANPR Engine
   */
  processNextInferenceJob: async (organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const jobIndex = inMemoryInferenceQueue.findIndex(
      (j) => j.organizationId === orgId && j.status === 'QUEUED'
    );

    if (jobIndex === -1) {
      return null;
    }

    const job = inMemoryInferenceQueue.splice(jobIndex, 1)[0];
    job.status = 'PROCESSING';
    activeWorkersCount++;

    const startTime = Date.now();
    let recognitionResult = null;
    let pipelineResult = null;

    try {
      const camera = await camerasService.getCamera(job.cameraId, orgId);

      // Invoke Real AI ANPR Engine (Phase 5A)
      recognitionResult = await anprService.recognizePlate({
        imageFile: job.frameData?.file || null,
        imageDataUrl: job.frameData?.dataUrl || null,
        samplePreset: job.frameData?.samplePreset || null,
        source: `CAMERA_${job.cameraId}`,
        organizationId: orgId,
        locationId: camera?.gateId || 'MAIN_GATE',
      });

      const latencyMs = Math.max(1, Date.now() - startTime);
      job.status = 'COMPLETED';

      // Update Camera Health & Telemetry
      const healthStore = getStoredHealth();
      const health = healthStore[job.cameraId] || {};
      health.lastInferenceAt = new Date().toISOString();
      health.inferenceLatencyMs = latencyMs;
      health.framesProcessed = (health.framesProcessed || 0) + 1;

      if (recognitionResult && recognitionResult.plateNumber && recognitionResult.plateNumber !== 'NO PLATE DETECTED') {
        health.recognitionCount = (health.recognitionCount || 0) + 1;
        health.latestPlate = recognitionResult.plateNumber;
        health.latestConfidence = recognitionResult.confidence || 95.0;

        // Process End-to-End Pipeline
        pipelineResult = await camerasService.processRecognitionPipeline(
          camera,
          recognitionResult,
          orgId
        );
      }

      healthStore[job.cameraId] = health;
      saveHealth(healthStore);
    } catch (err) {
      job.status = 'FAILED';
      job.error = err.message;
      const healthStore = getStoredHealth();
      if (healthStore[job.cameraId]) {
        healthStore[job.cameraId].errorCount = (healthStore[job.cameraId].errorCount || 0) + 1;
        saveHealth(healthStore);
      }
    } finally {
      activeWorkersCount = Math.max(0, activeWorkersCount - 1);
    }

    return { job, recognitionResult, pipelineResult };
  },

  /**
   * 11. End-to-End Recognition Pipeline Integration
   * Maps camera recognition -> vehicle lookup -> access policy -> entry/exit movement with Phase 7 deduplication
   */
  processRecognitionPipeline: async (camera, recognitionResult, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const plate = recognitionResult.plateNumber;
    const normalized = normalizePlateString(plate);

    if (!normalized || plate === 'NO PLATE DETECTED') {
      return { status: 'NO_PLATE' };
    }

    // 1. Vehicle Lookup
    const vehicle = await vehiclesService.lookupByPlate(normalized, orgId);

    // 2. Zero-Trust Access Evaluation (Phase 5)
    const accessDecision = await accessService.evaluateAccess({
      plate: plate,
      vehicle,
      organizationId: orgId,
      locationId: camera.gateId,
      direction: camera.direction === 'OUT' ? 'OUTBOUND' : 'INBOUND',
      source: `CAMERA_${camera.cameraId}`,
    });

    // 3. Movement Processing (Phase 7 with 60s deduplication)
    let movementEvent = null;
    let parkingAction = null;

    if (camera.direction === 'OUT') {
      // Outbound Exit Movement
      const exitResult = await entryExitService.recordExit(
        {
          plate: normalized,
          gateId: camera.gateId,
          source: `CAMERA_${camera.cameraId}`,
          confidence: recognitionResult.confidence,
          notes: `Automated outbound clearance logged by camera ${camera.name}`,
        },
        orgId
      );
      movementEvent = exitResult.event;
      parkingAction = exitResult.releasedParking;
    } else {
      // Inbound Entry Movement (Candidate for entry if access decision ALLOWs)
      if (accessDecision.decision === 'ALLOW') {
        movementEvent = await entryExitService.recordEntry(
          {
            plate: normalized,
            gateId: camera.gateId,
            source: `CAMERA_${camera.cameraId}`,
            confidence: recognitionResult.confidence,
            accessDecision,
            notes: `Automated inbound clearance logged by camera ${camera.name}`,
          },
          orgId
        );
      }
    }

    return {
      vehicle,
      accessDecision,
      movementEvent,
      parkingAction,
    };
  },

  /**
   * 12. Get Deterministic Camera Health Status
   */
  getCameraHealth: async (cameraId, organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const healthStore = getStoredHealth();
    const camera = getStoredCameras().find((c) => c.cameraId === cameraId && c.organizationId === orgId);

    if (!camera) return null;

    const health = healthStore[cameraId] || {
      lastFrameAt: null,
      lastInferenceAt: null,
      inferenceLatencyMs: 0,
      framesReceived: 0,
      framesProcessed: 0,
      framesDropped: 0,
      recognitionCount: 0,
      errorCount: 0,
      uptime: 0,
      queueDepth: 0,
      latestPlate: null,
      latestConfidence: 0,
    };

    // Derive deterministic status
    let derivedStatus = camera.status;
    if (!camera.enabled || camera.status === 'STOPPED') {
      derivedStatus = 'STOPPED';
    } else if (health.lastFrameAt) {
      const timeSinceLastFrame = Date.now() - new Date(health.lastFrameAt).getTime();
      if (timeSinceLastFrame > CAMERA_OFFLINE_TIMEOUT_MS) {
        derivedStatus = 'OFFLINE';
      } else if (health.inferenceLatencyMs > CAMERA_DEGRADED_LATENCY_THRESHOLD_MS || health.errorCount > 5) {
        derivedStatus = 'DEGRADED';
      } else {
        derivedStatus = 'ONLINE';
      }
    } else {
      derivedStatus = camera.status || 'OFFLINE';
    }

    return {
      ...health,
      derivedStatus,
      queueDepth: inMemoryInferenceQueue.filter((j) => j.cameraId === cameraId).length,
    };
  },

  /**
   * 13. Aggregate Organization-Level Telemetry Rollup (for Phase 8 & Phase 9)
   */
  getCameraTelemetry: async (organizationId) => {
    const orgId = organizationId || 'org_nexus_01';
    const cameras = await camerasService.getCameras(orgId);
    const healthStore = getStoredHealth();

    let camerasOnline = 0;
    let camerasOffline = 0;
    let camerasDegraded = 0;
    let totalFramesReceived = 0;
    let totalFramesProcessed = 0;
    let totalFramesDropped = 0;
    let totalRecognitions = 0;
    let totalLatency = 0;
    let latencyCount = 0;

    for (const cam of cameras) {
      const h = healthStore[cam.cameraId] || {};
      totalFramesReceived += h.framesReceived || 0;
      totalFramesProcessed += h.framesProcessed || 0;
      totalFramesDropped += h.framesDropped || 0;
      totalRecognitions += h.recognitionCount || 0;

      if (h.inferenceLatencyMs > 0) {
        totalLatency += h.inferenceLatencyMs;
        latencyCount++;
      }

      if (cam.status === 'ONLINE') camerasOnline++;
      else if (cam.status === 'DEGRADED') camerasDegraded++;
      else camerasOffline++;
    }

    const averageInferenceLatency = latencyCount > 0 ? Math.round(totalLatency / latencyCount) : 42;

    return {
      totalCameras: cameras.length,
      camerasOnline,
      camerasOffline,
      camerasDegraded,
      totalFramesReceived,
      totalFramesProcessed,
      totalFramesDropped,
      totalRecognitions,
      averageInferenceLatency,
      activeInferenceWorkers: activeWorkersCount,
      queueDepth: inMemoryInferenceQueue.filter((j) => j.organizationId === orgId).length,
    };
  },

  /**
   * 14. Clear In-Memory Queue (Testing Utility)
   */
  clearQueue: () => {
    inMemoryInferenceQueue = [];
    activeWorkersCount = 0;
  },

  /**
   * 15. Reset Store to Defaults (Testing Utility)
   */
  resetToDefault: () => {
    localStorage.setItem(STORAGE_KEYS.CAMERAS, JSON.stringify(DEFAULT_CAMERAS));
    localStorage.setItem(STORAGE_KEYS.HEALTH, JSON.stringify(DEFAULT_CAMERA_HEALTH));
    camerasService.clearQueue();
  },
};

export default camerasService;
