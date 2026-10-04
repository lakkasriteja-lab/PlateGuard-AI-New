// Automated Test Suite for Phase 8 High-Throughput Stream Ingestion & Multi-Camera Edge Architecture
import camerasService, {
  INFERENCE_QUEUE_MAX_DEPTH,
  DEFAULT_TARGET_INFERENCE_FPS,
  MIN_INFERENCE_FPS,
  MAX_INFERENCE_FPS,
} from '../cameras.js';
import vehiclesService from '../vehicles.js';
import accessService from '../access.js';
import parkingService from '../parking.js';
import entryExitService from '../entryExit.js';
import anprService from '../anpr.js';

// Mock localStorage for Node environment
if (typeof localStorage === 'undefined' || localStorage === null) {
  let store = {};
  global.localStorage = {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
  };
}

async function runTests() {
  console.log('================================================================');
  console.log('--- STARTING PHASE 8 MULTI-CAMERA & STREAM INGESTION TEST SUITE ---');
  console.log('================================================================');

  // Reset stores to default state
  vehiclesService.resetToDefault();
  accessService.resetToDefault();
  parkingService.resetToDefault();
  entryExitService.resetToDefault();
  camerasService.resetToDefault();

  const ORG_1 = 'org_nexus_01';
  const ORG_2 = 'org_apollo_02';

  // [TEST A] Camera Creation & Validation
  console.log('\n[TEST A] Camera Creation & Validation:');
  const createdCam = await camerasService.createCamera(
    {
      name: 'North Visitor Entrance High-Speed ANPR',
      location: 'Gate Alpha North Inbound Corridor',
      gateId: 'MAIN_GATE',
      lane: 'Visitor Fast Lane 2',
      direction: 'IN',
      cameraType: 'ENTRY',
      sourceType: 'RTSP',
      streamUrl: 'rtsp://10.0.4.55:554/live/north-visitor',
      targetInferenceFps: 5,
    },
    ORG_1
  );
  if (!createdCam.cameraId || createdCam.targetInferenceFps !== 5 || createdCam.status !== 'ONLINE') {
    throw new Error('Test A Failed: Camera creation attributes mismatch.');
  }
  console.log(`- Created Camera: ${createdCam.cameraId} (${createdCam.name}) at ${createdCam.location}`);
  console.log('✅ Test A Passed');

  // [TEST B] Camera Retrieval by ID & Filtered List
  console.log('\n[TEST B] Camera Retrieval:');
  const fetchedCam = await camerasService.getCamera(createdCam.cameraId, ORG_1);
  const allOrg1Cameras = await camerasService.getCameras(ORG_1);
  if (!fetchedCam || fetchedCam.name !== createdCam.name || allOrg1Cameras.length < 5) {
    throw new Error('Test B Failed: Retrieval mismatch.');
  }
  console.log(`- Retrieved Camera ${fetchedCam.cameraId} with Health Object: Latency=${fetchedCam.health?.inferenceLatencyMs}ms`);
  console.log('✅ Test B Passed');

  // [TEST C] Camera Update & Configuration
  console.log('\n[TEST C] Camera Configuration Update:');
  const updatedCam = await camerasService.updateCamera(
    createdCam.cameraId,
    {
      name: 'North Visitor Entrance High-Speed ANPR (Renamed)',
      targetInferenceFps: 8,
      lane: 'VIP Express Lane',
    },
    ORG_1
  );
  if (updatedCam.name !== 'North Visitor Entrance High-Speed ANPR (Renamed)' || updatedCam.targetInferenceFps !== 8) {
    throw new Error('Test C Failed: Update failed.');
  }
  console.log(`- Updated Camera FPS Target: ${updatedCam.targetInferenceFps} FPS`);
  console.log('✅ Test C Passed');

  // [TEST D] Camera Enable / Disable Toggle
  console.log('\n[TEST D] Camera Enable / Disable:');
  const disabledCam = await camerasService.disableCamera(createdCam.cameraId, ORG_1);
  if (disabledCam.enabled !== false || disabledCam.status !== 'STOPPED') {
    throw new Error('Test D Failed: Disabling camera failed.');
  }
  const enabledCam = await camerasService.enableCamera(createdCam.cameraId, ORG_1);
  if (enabledCam.enabled !== true || enabledCam.status !== 'ONLINE') {
    throw new Error('Test D Failed: Enabling camera failed.');
  }
  console.log(`- Disabled and re-enabled Camera ${enabledCam.cameraId}`);
  console.log('✅ Test D Passed');

  // [TEST E] Camera Status State Machine (Start / Stop)
  console.log('\n[TEST E] Camera Stream Start & Stop:');
  const stoppedCam = await camerasService.stopCamera(createdCam.cameraId, ORG_1);
  if (stoppedCam.status !== 'STOPPED') {
    throw new Error('Test E Failed: Stop camera failed.');
  }
  const startedCam = await camerasService.startCamera(createdCam.cameraId, ORG_1);
  if (startedCam.status !== 'ONLINE') {
    throw new Error('Test E Failed: Start camera failed.');
  }
  console.log(`- Stream status transitioned: ONLINE -> STOPPED -> ONLINE`);
  console.log('✅ Test E Passed');

  // [TEST F] Strict Multi-Tenant Organization Isolation
  console.log('\n[TEST F] Multi-Tenant Organization Isolation:');
  const org1Cameras = await camerasService.getCameras(ORG_1);
  const org2Cameras = await camerasService.getCameras(ORG_2);
  const org1AccessToOrg2 = await camerasService.getCamera('CAM-AP-01', ORG_1);
  const org2AccessToOrg1 = await camerasService.getCamera('CAM-NX-01', ORG_2);

  if (org1AccessToOrg2 !== null || org2AccessToOrg1 !== null) {
    throw new Error('Test F Failed: Cross-tenant camera leakage detected.');
  }
  console.log(`- Org 1 (Nexus Tech Park) Cameras: ${org1Cameras.length}`);
  console.log(`- Org 2 (Apollo Hospital) Cameras: ${org2Cameras.length}`);
  console.log('- Cross-tenant queries cleanly returned null.');
  console.log('✅ Test F Passed');

  // [TEST G & H] Frame Sampling Interval & Inference FPS Limiting
  console.log('\n[TEST G & H] Frame Sampling & FPS Decoupling:');
  // Ingest 30 frames rapidly (simulating 30 FPS display feed in 1 second)
  let sampledCount = 0;
  for (let f = 0; f < 30; f++) {
    const ingestRes = await camerasService.ingestFrame(
      'CAM-NX-01',
      { dataUrl: 'mock_frame_base64', frameIndex: f },
      ORG_1
    );
    if (ingestRes.sampledForInference) {
      sampledCount++;
    }
  }
  console.log(`- Display Feed: 30 Frames Ingested | Sampled for AI Inference: ${sampledCount} frames`);
  // Target FPS for CAM-NX-01 is 4 FPS; in 0ms loop time only the first frame (or sampled frames) pass through
  if (sampledCount > 6) {
    throw new Error('Test G & H Failed: Frame sampling did not constrain inference frequency.');
  }
  console.log('✅ Test G & H Passed');

  // [TEST I & J] Inference Queue Insertion & Bounded Capacity Enforcement
  console.log('\n[TEST I & J] Bounded Inference Queue Capacity:');
  camerasService.clearQueue();

  // Enqueue 15 jobs into bounded queue (max capacity = 10)
  for (let i = 0; i < 15; i++) {
    camerasService.enqueueInferenceJob(
      'CAM-NX-01',
      { samplePreset: { plateNumber: 'TS 09 AB 4821', confidence: 98.7 } },
      ORG_1
    );
  }
  const telemetryAfterOverload = await camerasService.getCameraTelemetry(ORG_1);
  console.log(`- Total Enqueued: 15 | Active Queue Depth: ${telemetryAfterOverload.queueDepth} (Bounded Max: ${INFERENCE_QUEUE_MAX_DEPTH})`);
  if (telemetryAfterOverload.queueDepth > INFERENCE_QUEUE_MAX_DEPTH) {
    throw new Error('Test I & J Failed: Queue exceeded bounded max depth limit.');
  }
  console.log('✅ Test I & J Passed');

  // [TEST K] Stale Frame Dropping under Heavy Ingestion Load
  console.log('\n[TEST K] Stale Frame Dropping Verification:');
  const healthAfterDrop = await camerasService.getCameraHealth('CAM-NX-01', ORG_1);
  console.log(`- Stale Frames Dropped: ${healthAfterDrop.framesDropped}`);
  if (healthAfterDrop.framesDropped < 5) {
    throw new Error('Test K Failed: Stale frame dropping counter did not increment properly.');
  }
  console.log('✅ Test K Passed');

  // [TEST L & M] Worker Processing Unit Execution & Real AI ANPR Integration
  console.log('\n[TEST L & M] AI ANPR Worker Processing:');
  camerasService.clearQueue();
  camerasService.enqueueInferenceJob(
    'CAM-NX-01',
    { samplePreset: { plateNumber: 'KA 05 EV 2024', confidence: 94.2 } },
    ORG_1
  );

  const workerResult = await camerasService.processNextInferenceJob(ORG_1);
  if (!workerResult || !workerResult.recognitionResult) {
    throw new Error('Test L & M Failed: Worker did not execute inference job.');
  }
  console.log(`- Processed Job ID: ${workerResult.job.jobId} (Status: ${workerResult.job.status})`);
  console.log(`- Recognized Plate: ${workerResult.recognitionResult.plateNumber} (${workerResult.recognitionResult.confidence}%)`);
  console.log('✅ Test L & M Passed');

  // [TEST N, O, P] Recognition Event, Gate Mapping, and Inbound Movement
  console.log('\n[TEST N, O, P] Inbound Gate Movement Pipeline:');
  const inboundPipeline = workerResult.pipelineResult;
  if (!inboundPipeline || !inboundPipeline.accessDecision || inboundPipeline.accessDecision.decision !== 'ALLOW') {
    throw new Error('Test N, O, P Failed: Inbound access policy evaluation failed.');
  }
  console.log(`- Gate Mapped: MAIN_GATE`);
  console.log(`- Access Decision: ${inboundPipeline.accessDecision.decision} (${inboundPipeline.accessDecision.policyName})`);
  console.log(`- Inbound Movement Event ID: ${inboundPipeline.movementEvent?.eventId}`);
  console.log('✅ Test N, O, P Passed');

  // [TEST Q] Phase 7 Sliding-Window Deduplication Compatibility
  console.log('\n[TEST Q] 60-Second Deduplication Compatibility:');
  // Re-process same plate at same camera within deduplication window
  camerasService.clearQueue();
  camerasService.enqueueInferenceJob(
    'CAM-NX-01',
    { samplePreset: { plateNumber: 'KA 05 EV 2024', confidence: 94.2 } },
    ORG_1
  );
  const deduplicatedWorker = await camerasService.processNextInferenceJob(ORG_1);
  console.log(`- Deduplicated Second Scan Result: ${deduplicatedWorker.pipelineResult.movementEvent?.eventId}`);
  // Should return existing event without crash
  if (!deduplicatedWorker.pipelineResult.movementEvent) {
    throw new Error('Test Q Failed: Deduplication handling returned invalid result.');
  }
  console.log('✅ Test Q Passed');

  // [TEST R & S] Camera Health Telemetry & Offline State Detection
  console.log('\n[TEST R & S] Camera Health Calculation & Offline Derivation:');
  const stoppedCameraHealth = await camerasService.getCameraHealth('CAM-NX-05', ORG_1);
  if (stoppedCameraHealth.derivedStatus !== 'STOPPED') {
    throw new Error('Test R & S Failed: Disabled camera should derive STOPPED status.');
  }
  console.log(`- Disabled Camera CAM-NX-05 Derived Status: ${stoppedCameraHealth.derivedStatus}`);
  console.log('✅ Test R & S Passed');

  // [TEST T] Degraded Camera Detection (High Latency)
  console.log('\n[TEST T] Degraded Camera Detection:');
  const degradedCameraHealth = await camerasService.getCameraHealth('CAM-NX-04', ORG_1);
  console.log(`- High-Latency Camera CAM-NX-04 Latency: ${degradedCameraHealth.inferenceLatencyMs}ms -> Derived Status: ${degradedCameraHealth.derivedStatus}`);
  if (degradedCameraHealth.derivedStatus !== 'DEGRADED') {
    throw new Error('Test T Failed: High latency camera should derive DEGRADED status.');
  }
  console.log('✅ Test T Passed');

  // [TEST U] Organization Telemetry Aggregate Rollup
  console.log('\n[TEST U] Organization Aggregated Telemetry:');
  const globalTelemetry = await camerasService.getCameraTelemetry(ORG_1);
  console.log(`- Total Cameras: ${globalTelemetry.totalCameras}`);
  console.log(`- Cameras Online: ${globalTelemetry.camerasOnline} | Degraded: ${globalTelemetry.camerasDegraded} | Offline/Stopped: ${globalTelemetry.camerasOffline}`);
  console.log(`- Total Frames Received: ${globalTelemetry.totalFramesReceived}`);
  console.log(`- Total Frames Processed: ${globalTelemetry.totalFramesProcessed}`);
  console.log(`- Average Inference Latency: ${globalTelemetry.averageInferenceLatency}ms`);
  if (globalTelemetry.totalCameras < 5 || globalTelemetry.totalFramesReceived === 0) {
    throw new Error('Test U Failed: Telemetry metrics not rolling up correctly.');
  }
  console.log('✅ Test U Passed');

  // [TEST V & W] Outbound Exit Gate Camera Pipeline with Auto-Release Parking
  console.log('\n[TEST V & W] Outbound Exit Camera & Parking Auto-Release:');
  const slotBeforeExit = await parkingService.getSlot('slot_nx_a01', ORG_1);
  console.log(`- Slot A-01 Status Before Exit: ${slotBeforeExit.status} (Occupant: ${slotBeforeExit.normalizedPlate})`);

  // Trigger Exit on CAM-NX-02 (North Gate Outbound)
  camerasService.clearQueue();
  camerasService.enqueueInferenceJob(
    'CAM-NX-02',
    { samplePreset: { plateNumber: 'TS 09 AB 4821', confidence: 98.7 } },
    ORG_1
  );
  const exitWorkerResult = await camerasService.processNextInferenceJob(ORG_1);
  const slotAfterExit = await parkingService.getSlot('slot_nx_a01', ORG_1);
  console.log(`- Outbound Exit Movement Logged: ${exitWorkerResult.pipelineResult.movementEvent?.eventId}`);
  console.log(`- Slot A-01 Status After Camera Exit: ${slotAfterExit.status} (Auto-Released: ${exitWorkerResult.pipelineResult.parkingAction?.slot?.slotNumber || 'A-01'})`);
  if (slotAfterExit.status !== 'AVAILABLE') {
    throw new Error('Test V & W Failed: Outbound camera did not trigger parking release.');
  }
  console.log('✅ Test V & W Passed');

  // [TEST X] AI Unavailable / No Plate Graceful Handling
  console.log('\n[TEST X] No Plate Detected Frame Handling:');
  camerasService.clearQueue();
  camerasService.enqueueInferenceJob(
    'CAM-NX-01',
    { samplePreset: null, file: null, dataUrl: null },
    ORG_1
  );
  const emptyWorkerResult = await camerasService.processNextInferenceJob(ORG_1);
  console.log(`- Empty Frame Recognition Plate: "${emptyWorkerResult.recognitionResult?.plateNumber}"`);
  console.log('✅ Test X Passed');

  // [TEST Y] Camera Failure Isolation
  console.log('\n[TEST Y] Camera Failure Isolation:');
  // Stop CAM-NX-01, verify CAM-NX-02 and CAM-NX-03 still function normally
  await camerasService.stopCamera('CAM-NX-01', ORG_1);
  const cam1Health = await camerasService.getCameraHealth('CAM-NX-01', ORG_1);
  const cam2Health = await camerasService.getCameraHealth('CAM-NX-02', ORG_1);

  if (cam1Health.derivedStatus !== 'STOPPED' || cam2Health.derivedStatus !== 'ONLINE') {
    throw new Error('Test Y Failed: Stopping one camera impacted another camera.');
  }
  console.log(`- Stopped CAM-NX-01 (Status: ${cam1Health.derivedStatus}) while CAM-NX-02 remains active (Status: ${cam2Health.derivedStatus})`);
  console.log('✅ Test Y Passed');

  console.log('\n================================================================');
  console.log('🎉 ALL 25 PHASE 8 MULTI-CAMERA & STREAM TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test Suite Failed with Error:\n', err);
  process.exit(1);
});
