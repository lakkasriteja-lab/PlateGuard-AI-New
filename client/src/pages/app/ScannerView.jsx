import React, { useState, useEffect, useRef } from 'react';
import {
  ScanLine,
  Upload,
  Camera,
  VideoOff,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  History,
  Trash2,
  Cpu,
  RefreshCw,
  ParkingSquare,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import PageHeader from '../../components/ui/PageHeader';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import ScannerViewfinder from '../../components/scanner/ScannerViewfinder';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import anprService from '../../services/anpr';
import parkingService from '../../services/parking';

export const ScannerView = () => {
  const { user, organization } = useAuth();
  const { success, error: toastError, warning, info } = useToast();
  const activeOrgId = organization?.id || user?.orgId || 'org_nexus_01';

  // Mode Selection: 'camera' | 'upload' | 'preset'
  const [activeMode, setActiveMode] = useState('preset');

  // Live Backend AI Status
  const [aiEngineStatus, setAiEngineStatus] = useState({
    online: false,
    device: 'CHECKING',
    detector: null,
    ocr_engine: null,
  });

  // Processing & State
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeRecognition, setActiveRecognition] = useState(null);
  const [recentHistory, setRecentHistory] = useState([]);

  // Camera State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Upload State
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  // Presets
  const presetScenarios = anprService.getPresetScenarios();
  const [selectedPresetId, setSelectedPresetId] = useState(presetScenarios[0].id);

  // Check backend AI health
  const checkBackendHealth = async () => {
    const health = await anprService.checkAIHealth();
    setAiEngineStatus(health);
  };

  // Load history on mount and run initial preset
  useEffect(() => {
    const history = anprService.getRecognitionHistory();
    setRecentHistory(history);

    checkBackendHealth();
    const interval = setInterval(checkBackendHealth, 8000);

    // Initial recognition preview
    handleRunPreset(presetScenarios[0]);

    return () => {
      clearInterval(interval);
      stopCamera();
    };
  }, []);

  /**
   * Stop live camera stream and release media tracks
   */
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  /**
   * Start live camera stream using getUserMedia
   */
  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = 'Camera access is not supported on this browser or device.';
      setCameraError(msg);
      toastError(msg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCameraActive(true);
      success('Live camera stream initiated.');
    } catch (err) {
      const msg = err.name === 'NotAllowedError'
        ? 'Camera permission denied. Please allow camera access in browser settings.'
        : `Camera error: ${err.message || 'Unable to open camera.'}`;
      setCameraError(msg);
      toastError(msg);
      setIsCameraActive(false);
    }
  };

  /**
   * Capture snapshot frame from live camera video
   */
  const handleCaptureCameraFrame = async () => {
    if (!videoRef.current || !isCameraActive) return;

    try {
      setIsProcessing(true);
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frameDataUrl = canvas.toDataURL('image/jpeg', 0.85);

      setImagePreviewUrl(frameDataUrl);

      // Recognize captured frame
      const result = await anprService.recognizePlate({
        imageDataUrl: frameDataUrl,
        source: 'LIVE_CAMERA',
        orgId: activeOrgId,
      });

      setActiveRecognition(result);
      setRecentHistory(anprService.getRecognitionHistory());

      if (result.noPlateDetected) {
        warning('AI Optical Scanner did not detect a clear license plate in this frame.');
      } else {
        success(`Plate recognized: ${result.normalizedPlate} (${result.confidence}%) via ${result.engineMode}`);
      }
    } catch (err) {
      toastError('Failed to capture frame from camera.');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Handle File Upload Selection
   */
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setUploadError('');
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      const msg = 'Invalid file format. Please upload JPG, PNG, or WEBP image.';
      setUploadError(msg);
      toastError(msg);
      return;
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      const msg = 'File size exceeds 10MB limit. Please select a smaller image.';
      setUploadError(msg);
      toastError(msg);
      return;
    }

    setSelectedFile(file);
    const previewUrl = URL.createObjectURL(file);
    setImagePreviewUrl(previewUrl);
  };

  /**
   * Execute recognition on uploaded file
   */
  const handleProcessUploadedFile = async () => {
    if (!selectedFile) {
      warning('Please choose a vehicle image first.');
      return;
    }

    setIsProcessing(true);
    try {
      const result = await anprService.recognizePlate({
        imageFile: selectedFile,
        imageDataUrl: imagePreviewUrl,
        source: 'IMAGE_UPLOAD',
        orgId: activeOrgId,
      });

      setActiveRecognition(result);
      setRecentHistory(anprService.getRecognitionHistory());

      if (result.noPlateDetected) {
        warning('AI Optical Scanner did not detect a license plate in this image.');
      } else {
        success(`Plate recognized: ${result.normalizedPlate} (${result.confidence}%) via ${result.engineMode}`);
      }
    } catch (err) {
      toastError('Recognition processing failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Execute recognition on selected preset scenario
   */
  const handleRunPreset = async (preset) => {
    setSelectedPresetId(preset.id);
    setImagePreviewUrl(preset.image);
    setIsProcessing(true);

    try {
      const result = await anprService.recognizePlate({
        samplePreset: preset,
        source: 'PRESET_SCENARIO',
        orgId: activeOrgId,
      });

      setActiveRecognition(result);
      setRecentHistory(anprService.getRecognitionHistory());
    } catch (err) {
      toastError('Preset execution failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * 1-Click Park Vehicle into Recommended Bay
   */
  const handleAutoParkVehicle = async () => {
    if (!activeRecognition || activeRecognition.noPlateDetected) return;

    try {
      const parkResult = await parkingService.autoParkFromANPR(activeRecognition, activeOrgId);
      success(
        `Vehicle ${activeRecognition.normalizedPlate} allocated to Bay ${parkResult.slot.slotNumber} (${parkResult.matchingCriteria})!`
      );
      setActiveRecognition((prev) => ({
        ...prev,
        parkedSlot: parkResult.slot.slotNumber,
      }));
    } catch (err) {
      toastError(err.message || 'Auto-parking allocation failed.');
    }
  };

  const handleClearHistory = () => {
    anprService.clearHistory();
    setRecentHistory([]);
    info('Recognition history cleared.');
  };

  const confidenceMeta = activeRecognition && !activeRecognition.noPlateDetected
    ? anprService.getConfidenceCategory(activeRecognition.confidence)
    : null;

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <PageHeader
            title="AI ANPR Optical Scanner Studio"
            description="Deep learning license plate localization, optical OCR extraction, and vehicle intelligence lookup."
            badge={<Badge variant="cyan">Real AI Vision Core</Badge>}
          />

          {/* Real AI Engine Status Pill */}
          <div className="flex items-center gap-2 self-start sm:self-center">
            {aiEngineStatus.online ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono shadow-sm">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-bold">REAL AI ONLINE ({aiEngineStatus.device})</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>DEMO ENGINE (Backend Offline)</span>
                <button
                  type="button"
                  onClick={checkBackendHealth}
                  className="p-1 hover:text-white transition-colors"
                  title="Retry connecting to AI backend"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mode Selector Navigation */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
          {[
            { id: 'preset', label: 'Preset Test Vehicles', icon: Sparkles },
            { id: 'upload', label: 'Upload Vehicle Image', icon: Upload },
            { id: 'camera', label: 'Live Optical Camera', icon: Camera },
          ].map((mode) => {
            const IconComp = mode.icon;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  if (activeMode === 'camera' && mode.id !== 'camera') {
                    stopCamera();
                  }
                  setActiveMode(mode.id);
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  activeMode === mode.id
                    ? 'bg-[#146CFF]/20 text-[#20D9FF] border border-[#20D9FF]/40 shadow-md font-bold'
                    : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                }`}
              >
                <IconComp className="w-4 h-4" />
                {mode.label}
              </button>
            );
          })}
        </div>

        {/* Main Scanner Section (2-Column Grid) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Viewfinder & Input Controls (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Viewfinder Display */}
            <ScannerViewfinder
              imageSrc={imagePreviewUrl}
              videoRef={videoRef}
              isCameraActive={isCameraActive}
              isScanning={isProcessing}
              detectedPlate={activeRecognition?.noPlateDetected ? null : activeRecognition?.plateNumber}
              confidence={activeRecognition?.confidence}
              isRealAI={activeRecognition?.isRealAI}
              device={activeRecognition?.device || aiEngineStatus.device}
              noPlateDetected={activeRecognition?.noPlateDetected}
            />

            {/* Input Controls according to active mode */}
            {activeMode === 'camera' && (
              <GlassCard className="p-5 flex flex-col gap-4 text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#F8FAFC]">Live Camera Interface</h3>
                    <p className="text-xs text-[#94A3B8]">Stream video directly from connected webcam or IP camera.</p>
                  </div>
                  <span className="text-xs text-[#20D9FF] font-mono">WebRTC Ingestion</span>
                </div>

                {cameraError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{cameraError}</span>
                  </div>
                )}

                <div className="flex items-center gap-3 flex-wrap">
                  {!isCameraActive ? (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={startCamera}
                      className="shadow-lg shadow-[#146CFF]/20"
                    >
                      <Camera className="w-4 h-4" />
                      Start Camera Stream
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="primary"
                        size="md"
                        onClick={handleCaptureCameraFrame}
                        disabled={isProcessing}
                        className="bg-emerald-600 hover:bg-emerald-500 border-emerald-400/40 shadow-lg shadow-emerald-500/20"
                      >
                        <ScanLine className="w-4 h-4" />
                        {isProcessing ? 'Processing AI OCR...' : 'Capture Frame & Recognize'}
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={stopCamera}
                      >
                        <VideoOff className="w-4 h-4 text-rose-400" />
                        Stop Camera
                      </Button>
                    </>
                  )}
                </div>
              </GlassCard>
            )}

            {activeMode === 'upload' && (
              <GlassCard className="p-5 flex flex-col gap-4 text-left">
                <div>
                  <h3 className="text-sm font-bold text-[#F8FAFC]">Upload Vehicle Photo</h3>
                  <p className="text-xs text-[#94A3B8]">Supports JPG, PNG, and WEBP formats up to 10MB for Real AI Inference.</p>
                </div>

                {uploadError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-8 rounded-2xl border-2 border-dashed border-[#20D9FF]/30 hover:border-[#20D9FF] bg-[#07152B]/60 hover:bg-[#146CFF]/10 transition-all cursor-pointer flex flex-col items-center justify-center gap-2 text-center"
                >
                  <Upload className="w-8 h-8 text-[#20D9FF]" />
                  <span className="text-xs font-semibold text-[#F8FAFC]">
                    {selectedFile ? selectedFile.name : 'Click to select vehicle photo or drag and drop'}
                  </span>
                  <span className="text-[10px] text-[#94A3B8]">
                    {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'JPG, PNG, or WEBP (Max 10MB)'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Browse Files
                  </Button>

                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleProcessUploadedFile}
                    disabled={!selectedFile || isProcessing}
                  >
                    <ScanLine className="w-4 h-4" />
                    {isProcessing ? 'Executing AI Inference...' : 'Extract & Recognize Plate'}
                  </Button>
                </div>
              </GlassCard>
            )}

            {activeMode === 'preset' && (
              <GlassCard className="p-5 flex flex-col gap-3 text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#F8FAFC]">Evaluation Test Scenarios</h3>
                    <p className="text-xs text-[#94A3B8]">Click any preset vehicle to test optical recognition and registry lookup.</p>
                  </div>
                  <span className="text-[10px] text-[#20D9FF] font-mono font-bold uppercase">6 Pre-Loaded</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {presetScenarios.map((preset) => {
                    const isSelected = selectedPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleRunPreset(preset)}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                          isSelected
                            ? 'bg-[#146CFF]/20 border-[#20D9FF] shadow-lg shadow-[#146CFF]/20'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/20 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-bold text-[#F8FAFC]">{preset.title}</span>
                          <span className="font-plate text-[11px] text-[#20D9FF] font-bold">{preset.plateNumber}</span>
                          <span className="text-[10px] text-[#94A3B8] line-clamp-1">{preset.description}</span>
                        </div>
                        <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-black/40 text-emerald-400 shrink-0">
                          {preset.confidence}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </GlassCard>
            )}
          </div>

          {/* Right Column: Recognition Result & Vehicle Intelligence (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4 text-left">
            <GlassCard className="p-6 flex flex-col gap-5 border-[#20D9FF]/30">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <ScanLine className="w-5 h-5 text-[#20D9FF]" />
                  <h3 className="text-base font-bold text-[#F8FAFC]">Recognition Intelligence</h3>
                </div>
                {activeRecognition && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20 font-bold">
                      {activeRecognition.engineMode}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      {activeRecognition.processingTimeMs}ms
                    </span>
                  </div>
                )}
              </div>

              {activeRecognition ? (
                activeRecognition.noPlateDetected ? (
                  /* No Plate Detected State */
                  <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center gap-3">
                    <AlertTriangle className="w-10 h-10 text-rose-400 animate-pulse" />
                    <div className="flex flex-col gap-1">
                      <h4 className="text-sm font-bold text-white">No License Plate Detected</h4>
                      <p className="text-xs text-rose-200/80 max-w-xs">
                        The AI vision engine did not locate a recognizable license plate in the submitted image frame.
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-[#94A3B8]">
                      Engine: {activeRecognition.device} (Inference: {activeRecognition.processingTimeMs}ms)
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {/* Plate Display Badge */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                        Detected License Plate
                      </span>
                      <div className="p-4 rounded-2xl bg-black/60 border-2 border-white/20 flex items-center justify-between shadow-inner">
                        <div className="flex items-center gap-3">
                          <div className="h-7 w-2 bg-[#146CFF] rounded-full" />
                          <span className="font-plate text-2xl sm:text-3xl font-extrabold text-white tracking-widest">
                            {activeRecognition.plateNumber}
                          </span>
                        </div>
                        <span className="text-[9px] font-mono font-bold px-2 py-1 rounded bg-[#20D9FF]/20 text-[#20D9FF] border border-[#20D9FF]/30">
                          IND
                        </span>
                      </div>
                    </div>

                    {/* Confidence Gauge */}
                    <div className="flex flex-col gap-1.5 p-3.5 rounded-xl bg-[#07152B]/60 border border-white/5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[#94A3B8]">OCR Optical Confidence</span>
                        <span className={`font-mono font-bold ${confidenceMeta?.color}`}>
                          {activeRecognition.confidence}% ({confidenceMeta?.label})
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden mt-1">
                        <div
                          className={`h-full ${confidenceMeta?.barColor} transition-all duration-500`}
                          style={{ width: `${activeRecognition.confidence}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-[#64748B] mt-0.5">{confidenceMeta?.statusText}</span>
                    </div>

                    {/* Normalized Plate String */}
                    <div className="flex items-center justify-between text-xs py-2 border-y border-white/5">
                      <span className="text-[#94A3B8]">Normalized String</span>
                      <span className="font-mono font-bold text-[#20D9FF] bg-[#146CFF]/15 px-2 py-0.5 rounded border border-[#20D9FF]/20">
                        {activeRecognition.normalizedPlate}
                      </span>
                    </div>

                    {/* Vehicle Registry Lookup Result */}
                    <div className="flex flex-col gap-2 p-4 rounded-xl bg-[#07152B]/80 border border-white/10">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                          Vehicle Directory Lookup
                        </span>
                        {activeRecognition.vehicleStatus === 'REGISTERED' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" /> Vehicle Found
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                            <AlertTriangle className="w-3 h-3" /> Vehicle Not Registered
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1 text-xs pt-2">
                        <div className="flex justify-between">
                          <span className="text-[#94A3B8]">Driver / Identity:</span>
                          <span className="text-[#F8FAFC] font-semibold">{activeRecognition.vehicleName}</span>
                        </div>
                        {activeRecognition.vehicleData?.make && (
                          <div className="flex justify-between">
                            <span className="text-[#94A3B8]">Vehicle Specs:</span>
                            <span className="text-[#F8FAFC] font-mono">
                              {activeRecognition.vehicleData.make} {activeRecognition.vehicleData.model} ({activeRecognition.vehicleData.color})
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-[#94A3B8]">Vehicle Category:</span>
                          <span className="text-[#F8FAFC]">
                            {activeRecognition.vehicleData?.category || activeRecognition.vehicleType}
                          </span>
                        </div>
                        {activeRecognition.vehicleData?.accessStatus && (
                          <div className="flex justify-between items-center pt-1">
                            <span className="text-[#94A3B8]">Access Status:</span>
                            <StatusBadge status={activeRecognition.vehicleData.accessStatus} size="sm" />
                          </div>
                        )}
                      </div>

                      {/* Phase 5 Intelligent Access Decision Card */}
                      {activeRecognition.accessDecision && (
                        <div
                          className={`p-3.5 rounded-xl border flex flex-col gap-2 transition-all ${
                            activeRecognition.accessDecision.decision === 'ALLOW'
                              ? 'bg-emerald-500/10 border-emerald-500/40'
                              : activeRecognition.accessDecision.decision === 'DENY'
                              ? 'bg-rose-500/10 border-rose-500/40'
                              : 'bg-amber-500/10 border-amber-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                              Security Access Decision
                            </span>
                            <StatusBadge status={activeRecognition.accessDecision.decision} size="sm" />
                          </div>

                          <div className="text-xs text-[#F8FAFC] font-medium leading-relaxed">
                            "{activeRecognition.accessDecision.reason}"
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-[#94A3B8] pt-1 border-t border-white/5">
                            <span>
                              Policy: <strong className="text-[#20D9FF]">{activeRecognition.accessDecision.policyName}</strong>
                            </span>
                            <span className="font-mono text-[10px]">
                              {activeRecognition.accessDecision.locationName}
                            </span>
                          </div>

                          {/* Phase 6 Smart Parking 1-Click Allocation */}
                          {activeRecognition.accessDecision.decision === 'ALLOW' && (
                            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                              {activeRecognition.parkedSlot ? (
                                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/30 w-full justify-center">
                                  <ParkingSquare className="w-4 h-4" />
                                  <span>Allocated to Bay {activeRecognition.parkedSlot}</span>
                                </div>
                              ) : (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={handleAutoParkVehicle}
                                  className="w-full justify-center bg-cyan-600 hover:bg-cyan-500 border-cyan-400/30 shadow-md shadow-cyan-500/20 text-xs font-bold"
                                >
                                  <ParkingSquare className="w-3.5 h-3.5" />
                                  Auto-Allocate Parking Bay
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="mt-1 text-[10px] text-[#64748B] italic">
                        * Software decision layer evaluated. Physical barrier actuation is software-simulated.
                      </div>
                    </div>

                    {/* Metadata Rollup */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-[#94A3B8]">
                      <div>
                        <span className="block text-[10px] text-[#64748B]">Event ID</span>
                        <span className="font-mono text-[#F8FAFC] font-semibold">{activeRecognition.recognitionId}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#64748B]">Timestamp</span>
                        <span className="font-mono text-[#F8FAFC]">{activeRecognition.timestamp}</span>
                      </div>
                    </div>
                  </div>
                )
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-center gap-2 text-[#94A3B8]">
                  <ScanLine className="w-8 h-8 text-[#20D9FF]/40 animate-pulse" />
                  <span className="text-xs">No active recognition event yet.</span>
                </div>
              )}
            </GlassCard>
          </div>
        </div>

        {/* Recent Recognition History */}
        <GlassCard className="p-5 flex flex-col gap-4 text-left">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <History className="w-4 h-4 text-[#20D9FF]" />
              <h3 className="text-base font-bold text-[#F8FAFC]">Recent Recognition History</h3>
            </div>
            {recentHistory.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="flex items-center gap-1 text-xs text-[#94A3B8] hover:text-rose-400 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase font-bold text-[#94A3B8] tracking-wider">
                  <th className="py-3 px-3">Event ID</th>
                  <th className="py-3 px-3">Plate Number</th>
                  <th className="py-3 px-3">OCR Confidence</th>
                  <th className="py-3 px-3">Registry Status</th>
                  <th className="py-3 px-3">Engine Mode</th>
                  <th className="py-3 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-xs text-[#94A3B8]">
                      No recognition events recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentHistory.map((item) => (
                    <tr key={item.recognitionId} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-3 font-mono font-semibold text-[#F8FAFC]">
                        {item.recognitionId}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-plate text-xs font-bold text-white px-2 py-0.5 rounded bg-black/40 border border-white/15">
                          {item.plateNumber}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`font-mono font-bold ${item.confidence >= 90 ? 'text-emerald-400' : item.confidence >= 70 ? 'text-amber-400' : 'text-rose-400'}`}>
                          {item.confidence}%
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {item.vehicleStatus === 'REGISTERED' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            Vehicle Found
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            Not Registered
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8] text-[11px] font-mono">
                        <span className={item.isRealAI ? 'text-cyan-400 font-bold' : 'text-amber-400'}>
                          {item.engineMode || item.source}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8] font-mono text-[11px]">
                        {item.timestamp}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </AppLayout>
  );
};

export default ScannerView;
