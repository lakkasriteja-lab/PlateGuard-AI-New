import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Video,
  Camera,
  Play,
  Square,
  RefreshCw,
  Search,
  Filter,
  SlidersHorizontal,
  Plus,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Shield,
  ShieldCheck,
  ShieldAlert,
  ArrowRightLeft,
  LogIn,
  LogOut,
  Building2,
  Activity,
  Layers,
  Sparkles,
  Zap,
  Gauge,
  Tv,
  LayoutGrid,
  List,
  Upload,
  Cpu,
  Radio,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import PageHeader from '../../components/ui/PageHeader';
import GlassCard from '../../components/ui/GlassCard';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import MetricCard from '../../components/ui/MetricCard';
import EmptyState from '../../components/ui/EmptyState';
import LoadingState from '../../components/ui/LoadingState';
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../../components/ui/Table';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import camerasService, {
  CAMERA_TYPES,
  SOURCE_TYPES,
  DIRECTIONS,
} from '../../services/cameras';
import entryExitService from '../../services/entryExit';
import { normalizePlateString } from '../../services/vehicles';

export const CamerasView = () => {
  const { user, organization, isAdmin, isOperator } = useAuth();
  const { success, warning, error: toastError, info } = useToast();

  const activeOrgId = organization?.id || user?.orgId || 'org_nexus_01';
  const activeOrgName = organization?.name || user?.organization || 'Current Organization';

  // View Mode: 'grid' | 'table'
  const [viewMode, setViewMode] = useState('grid');

  // Core State
  const [cameras, setCameras] = useState([]);
  const [telemetry, setTelemetry] = useState({
    totalCameras: 0,
    camerasOnline: 0,
    camerasOffline: 0,
    camerasDegraded: 0,
    totalFramesReceived: 0,
    totalFramesProcessed: 0,
    totalFramesDropped: 0,
    averageInferenceLatency: 42,
    activeInferenceWorkers: 0,
    queueDepth: 0,
  });
  const [gates, setGates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterGate, setFilterGate] = useState('ALL');
  const [filterDirection, setFilterDirection] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [filterSource, setFilterSource] = useState('ALL');

  // Modals & Drawers State
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingCameraId, setEditingCameraId] = useState(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState(null);
  const [selectedCameraHealth, setSelectedCameraHealth] = useState(null);

  // Form State
  const initialFormState = {
    name: '',
    location: '',
    gateId: 'MAIN_GATE',
    lane: 'Lane 1 Inbound',
    direction: 'IN',
    cameraType: 'ENTRY',
    sourceType: 'SIMULATED',
    streamUrl: '',
    targetInferenceFps: 3,
    displayFps: 30,
    inferenceEnabled: true,
    enabled: true,
  };
  const [formData, setFormData] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live Test Ingestion State
  const [isIngestingTest, setIsIngestingTest] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Load Cameras & Telemetry
  const loadData = async () => {
    try {
      setIsLoading(true);
      const [fetchedCameras, fetchedTelemetry, fetchedGates] = await Promise.all([
        camerasService.getCameras(activeOrgId, {
          status: filterStatus,
          gateId: filterGate,
          direction: filterDirection,
          cameraType: filterType,
          sourceType: filterSource,
          search: searchQuery,
        }),
        camerasService.getCameraTelemetry(activeOrgId),
        entryExitService.getGates(activeOrgId),
      ]);

      // Enrich cameras with health
      const enriched = await Promise.all(
        fetchedCameras.map(async (c) => {
          const health = await camerasService.getCameraHealth(c.cameraId, activeOrgId);
          return { ...c, health };
        })
      );

      setCameras(enriched);
      setTelemetry(fetchedTelemetry);
      setGates(fetchedGates);

      if (selectedCamera) {
        const updatedSelected = enriched.find((c) => c.cameraId === selectedCamera.cameraId);
        if (updatedSelected) {
          setSelectedCamera(updatedSelected);
          setSelectedCameraHealth(updatedSelected.health);
        }
      }
    } catch (err) {
      console.error('Failed to load camera telemetry:', err);
      toastError('Failed to load edge camera streams and telemetry.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeOrgId, filterStatus, filterGate, filterDirection, filterType, filterSource]);

  // Open Add Camera Modal
  const handleOpenAddModal = () => {
    if (!isAdmin) {
      info('Access restricted: Only Administrators can configure new edge cameras.');
      return;
    }
    setEditingCameraId(null);
    setFormData({
      ...initialFormState,
      gateId: gates[0]?.gateId || 'MAIN_GATE',
    });
    setFormErrors({});
    setIsAddEditModalOpen(true);
  };

  // Open Edit Camera Modal
  const handleOpenEditModal = (camera, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) {
      info('Access restricted: Only Administrators can edit camera parameters.');
      return;
    }
    setEditingCameraId(camera.cameraId);
    setFormData({
      name: camera.name,
      location: camera.location,
      gateId: camera.gateId,
      lane: camera.lane,
      direction: camera.direction,
      cameraType: camera.cameraType,
      sourceType: camera.sourceType,
      streamUrl: camera.streamUrl,
      targetInferenceFps: camera.targetInferenceFps,
      displayFps: camera.displayFps,
      inferenceEnabled: camera.inferenceEnabled,
      enabled: camera.enabled,
    });
    setFormErrors({});
    setIsAddEditModalOpen(true);
  };

  // Open Camera Inspector Drawer
  const handleOpenInspector = async (camera) => {
    setSelectedCamera(camera);
    setSelectedCameraHealth(camera.health);
    setTestResult(null);
    setIsInspectorOpen(true);
  };

  // Handle Save Camera
  const handleSaveCamera = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormErrors({ name: 'Camera stream name is required.' });
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingCameraId) {
        await camerasService.updateCamera(editingCameraId, formData, activeOrgId);
        success(`Camera stream '${formData.name}' updated successfully.`);
      } else {
        await camerasService.createCamera(formData, activeOrgId);
        success(`Edge camera '${formData.name}' registered into organization cluster.`);
      }

      setIsAddEditModalOpen(false);
      setFormData(initialFormState);
      loadData();
    } catch (err) {
      toastError(err.message || 'Operation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Camera Stream (Start/Stop)
  const handleToggleStream = async (camera, e) => {
    if (e) e.stopPropagation();
    try {
      if (camera.status === 'ONLINE' || camera.status === 'DEGRADED') {
        await camerasService.stopCamera(camera.cameraId, activeOrgId);
        info(`Stopped video stream for ${camera.name}.`);
      } else {
        await camerasService.startCamera(camera.cameraId, activeOrgId);
        success(`Started live video stream for ${camera.name}.`);
      }
      loadData();
    } catch (err) {
      toastError(err.message || 'Failed to toggle stream.');
    }
  };

  // Delete Camera
  const handleDeleteCamera = async (camera, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;
    if (window.confirm(`Are you sure you want to remove edge camera '${camera.name}'?`)) {
      try {
        await camerasService.deleteCamera(camera.cameraId, activeOrgId);
        success(`Camera '${camera.name}' removed from cluster.`);
        if (selectedCamera?.cameraId === camera.cameraId) {
          setIsInspectorOpen(false);
        }
        loadData();
      } catch (err) {
        toastError(err.message || 'Failed to delete camera.');
      }
    }
  };

  // Test Ingestion on Selected Camera
  const handleTestIngestion = async (testPlate = 'TS 09 AB 4821') => {
    if (!selectedCamera) return;
    try {
      setIsIngestingTest(true);
      setTestResult(null);

      // Ingest test frame with preset
      const preset = {
        plateNumber: testPlate,
        confidence: 98.7,
        vehicleType: 'CAR',
      };

      await camerasService.ingestFrame(
        selectedCamera.cameraId,
        { samplePreset: preset },
        activeOrgId
      );

      // Process through Worker Unit
      const workerRes = await camerasService.processNextInferenceJob(activeOrgId);
      setTestResult(workerRes);
      success(`Inference processed for ${testPlate}. Event generated.`);
      loadData();
    } catch (err) {
      console.error('Test ingestion failed:', err);
      toastError('Test frame ingestion failed.');
    } finally {
      setIsIngestingTest(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 text-left">
        {/* =========================================================
            1. PAGE HEADER & PRIMARY CONTROLS
        ========================================================== */}
        <PageHeader
          title="Multi-Camera Edge Operations"
          subtitle={`High-throughput stream ingestion, controlled frame sampling, and edge ANPR inference for ${activeOrgName}`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl bg-white/5 p-1 border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  viewMode === 'grid'
                    ? 'bg-[#146CFF] text-white shadow-md shadow-[#146CFF]/30'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
                title="Surveillance Matrix Grid"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  viewMode === 'table'
                    ? 'bg-[#146CFF] text-white shadow-md shadow-[#146CFF]/30'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
                title="Detailed Roster Table"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">List</span>
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isLoading}
              className="border-white/10 text-[#94A3B8] hover:text-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Sync Feeds
            </Button>

            {isAdmin && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleOpenAddModal}
                className="shadow-lg shadow-[#146CFF]/20"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Edge Camera
              </Button>
            )}
          </div>
        </PageHeader>

        {/* =========================================================
            2. ENTERPRISE TELEMETRY RIBBON (4 KPIS)
        ========================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Cameras Online"
            value={`${telemetry.camerasOnline} / ${telemetry.totalCameras}`}
            subtitle="Operational Edge Streams"
            icon={Video}
            trend={{
              direction: 'up',
              value: `${telemetry.camerasDegraded} Degraded`,
              label: 'Real-time health monitor',
            }}
          />

          <MetricCard
            title="Avg Inference Latency"
            value={`${telemetry.averageInferenceLatency} ms`}
            subtitle="CPU YOLOv8 + OCR Pipeline"
            icon={Cpu}
            trend={{
              direction: 'neutral',
              value: 'Real AI',
              label: 'Neural inference engine',
            }}
          />

          <MetricCard
            title="Ingested Stream Frames"
            value={telemetry.totalFramesReceived.toLocaleString()}
            subtitle="Total Display Feed Frames"
            icon={Tv}
            trend={{
              direction: 'up',
              value: `${telemetry.totalFramesProcessed.toLocaleString()} Sampled`,
              label: 'Controlled FPS sampling',
            }}
          />

          <MetricCard
            title="Inference Queue"
            value={`${telemetry.queueDepth} Pending`}
            subtitle="Bounded Max Depth: 10"
            icon={Gauge}
            trend={{
              direction: telemetry.totalFramesDropped > 0 ? 'neutral' : 'up',
              value: `${telemetry.totalFramesDropped} Dropped`,
              label: 'Stale-frame drop strategy',
            }}
          />
        </div>

        {/* =========================================================
            3. FILTER & SEARCH CONTROL TOOLBAR
        ========================================================== */}
        <GlassCard className="p-4 flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            {/* Search Input (4 Cols) */}
            <div className="lg:col-span-4">
              <Input
                placeholder="Search camera name, gate, location, lane..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={Search}
                className="bg-[#07152B]"
              />
            </div>

            {/* Status Filter (2 Cols) */}
            <div className="lg:col-span-2">
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'ONLINE', label: 'Online' },
                  { value: 'DEGRADED', label: 'Degraded' },
                  { value: 'OFFLINE', label: 'Offline' },
                  { value: 'STOPPED', label: 'Stopped' },
                ]}
                className="bg-[#07152B]"
              />
            </div>

            {/* Gate Filter (2 Cols) */}
            <div className="lg:col-span-2">
              <Select
                value={filterGate}
                onChange={(e) => setFilterGate(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Gate Terminals' },
                  ...gates.map((g) => ({ value: g.gateId, label: g.name })),
                ]}
                className="bg-[#07152B]"
              />
            </div>

            {/* Direction Filter (2 Cols) */}
            <div className="lg:col-span-2">
              <Select
                value={filterDirection}
                onChange={(e) => setFilterDirection(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Directions' },
                  { value: 'IN', label: 'Inbound Only' },
                  { value: 'OUT', label: 'Outbound Only' },
                  { value: 'BOTH', label: 'Bi-Directional' },
                ]}
                className="bg-[#07152B]"
              />
            </div>

            {/* Source Type Filter (2 Cols) */}
            <div className="lg:col-span-2">
              <Select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Stream Sources' },
                  { value: 'RTSP', label: 'RTSP Stream' },
                  { value: 'WEBCAM', label: 'Webcam / USB' },
                  { value: 'SIMULATED', label: 'Simulated Feed' },
                  { value: 'HTTP_STREAM', label: 'HTTP Stream' },
                ]}
                className="bg-[#07152B]"
              />
            </div>
          </div>
        </GlassCard>

        {/* =========================================================
            4. SURVEILLANCE MATRIX (GRID VIEW)
        ========================================================== */}
        {isLoading ? (
          <LoadingState message="Connecting to Edge Camera Matrix & Ingestion Pipelines..." />
        ) : cameras.length === 0 ? (
          <EmptyState
            icon={Video}
            title="No Edge Cameras Found"
            description="No cameras match the current filter criteria or registry is empty."
            actionLabel={isAdmin ? '+ Add First Edge Camera' : undefined}
            onAction={isAdmin ? handleOpenAddModal : undefined}
          />
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {cameras.map((cam) => {
              const isOnline = cam.status === 'ONLINE';
              const isDegraded = cam.status === 'DEGRADED';
              const isStopped = cam.status === 'STOPPED';
              const h = cam.health || {};

              return (
                <GlassCard
                  key={cam.cameraId}
                  className="p-0 overflow-hidden flex flex-col justify-between group hover:border-[#20D9FF]/40 transition-all shadow-xl"
                >
                  {/* Stream Simulation Viewport Header */}
                  <div className="relative aspect-video w-full bg-[#050B14] overflow-hidden border-b border-white/10 flex flex-col justify-between p-3.5">
                    {/* Background Visualizer / Camera Grid Lines */}
                    <div className="absolute inset-0 bg-[radial-gradient(#146CFF_1px,transparent_1px)] [background-size:16px_16px] opacity-20" />

                    {/* HUD Top Strip */}
                    <div className="relative z-10 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={cam.status} size="sm" />
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-black/60 text-[#20D9FF] border border-white/10">
                          {cam.cameraId}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {cam.inferenceEnabled ? (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            AI ACTIVE ({cam.targetInferenceFps} FPS)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                            AI PAUSED
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Center Stream Reticle & Simulation Graphic */}
                    <div className="relative z-10 flex flex-col items-center justify-center my-auto text-center">
                      <div className="relative flex items-center justify-center">
                        <div
                          className={`w-16 h-16 rounded-full border-2 border-dashed flex items-center justify-center ${
                            isOnline
                              ? 'border-[#20D9FF]/40 animate-[spin_10s_linear_infinite]'
                              : isDegraded
                              ? 'border-amber-400/40'
                              : 'border-slate-700'
                          }`}
                        />
                        <Camera
                          className={`w-6 h-6 absolute ${
                            isOnline
                              ? 'text-[#20D9FF]'
                              : isDegraded
                              ? 'text-amber-400'
                              : 'text-slate-600'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-[#64748B] mt-2">
                        {cam.sourceType} STREAM • {cam.lane}
                      </span>
                    </div>

                    {/* HUD Bottom Strip: Live Telemetry Gauges */}
                    <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-[#94A3B8] bg-black/70 px-2.5 py-1 rounded-lg border border-white/5">
                      <span>Latency: <strong className="text-white">{h.inferenceLatencyMs || 42}ms</strong></span>
                      <span>Ingested: <strong className="text-white">{(h.framesReceived || 0).toLocaleString()}</strong></span>
                      <span>Queue: <strong className="text-white">{h.queueDepth || 0}</strong></span>
                    </div>
                  </div>

                  {/* Camera Details & Latest Recognition Card */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <h3 className="text-sm font-bold text-white group-hover:text-[#20D9FF] transition-colors">
                          {cam.name}
                        </h3>
                        <p className="text-xs text-[#94A3B8]">{cam.location}</p>
                      </div>

                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-white/5 text-[#CBD5E1] border border-white/5 whitespace-nowrap">
                        {cam.gateId}
                      </span>
                    </div>

                    {/* Latest Detected Plate Banner */}
                    <div className="p-2.5 rounded-xl bg-black/50 border border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center bg-black border border-white/20 rounded px-2 py-0.5 shadow-inner">
                          <span className="w-1 h-3 bg-[#146CFF] rounded-sm mr-1" />
                          <span className="font-plate text-[11px] font-bold text-white tracking-wider">
                            {h.latestPlate || 'NO PLATE'}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#64748B] font-mono">
                          {h.latestConfidence ? `${h.latestConfidence}% OCR` : 'Idle'}
                        </span>
                      </div>

                      <span className="text-[10px] font-mono text-emerald-400 font-bold">
                        {h.recognitionCount || 0} hits
                      </span>
                    </div>

                    {/* Action Bar */}
                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      <div className="flex items-center gap-1.5">
                        {/* Start / Stop Stream */}
                        <Button
                          variant={isOnline || isDegraded ? 'ghost' : 'outline'}
                          size="sm"
                          onClick={(e) => handleToggleStream(cam, e)}
                          className={`px-2.5 py-1 text-xs ${
                            isOnline || isDegraded
                              ? 'text-rose-400 hover:bg-rose-500/10'
                              : 'text-emerald-400 hover:bg-emerald-500/10 border-emerald-500/30'
                          }`}
                          title={isOnline ? 'Stop Ingestion' : 'Start Ingestion'}
                        >
                          {isOnline || isDegraded ? (
                            <>
                              <Square className="w-3 h-3 mr-1" /> Stop
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 mr-1" /> Start
                            </>
                          )}
                        </Button>

                        {/* Configure (Admin Only) */}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => handleOpenEditModal(cam, e)}
                            className="p-1.5 rounded-lg bg-white/5 text-[#94A3B8] hover:text-white hover:bg-white/10 border border-white/5 transition-colors"
                            title="Edit Camera Stream Configuration"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteCamera(cam, e)}
                            className="p-1.5 rounded-lg bg-white/5 text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/10 border border-white/5 transition-colors"
                            title="Delete Camera"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Inspector Drawer */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenInspector(cam)}
                        className="text-[#20D9FF] hover:bg-[#20D9FF]/10 text-xs px-2.5 py-1"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Inspect
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        ) : (
          /* =========================================================
              5. DETAILED ROSTER TABLE VIEW
          ========================================================== */
          <GlassCard className="p-0 overflow-hidden shadow-xl">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Camera ID & Stream</TableHead>
                  <TableHead>Gate & Lane</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>AI Engine</TableHead>
                  <TableHead>Target FPS</TableHead>
                  <TableHead>Latest Plate</TableHead>
                  <TableHead>Ingested / Dropped</TableHead>
                  <TableHead>Latency</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cameras.map((cam) => {
                  const h = cam.health || {};

                  return (
                    <TableRow key={cam.cameraId} className="group">
                      {/* Name & ID */}
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-white">{cam.name}</span>
                          <span className="text-[10px] font-mono text-[#20D9FF]">
                            {cam.cameraId} • {cam.sourceType}
                          </span>
                        </div>
                      </TableCell>

                      {/* Gate & Lane */}
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-xs text-[#CBD5E1] font-semibold">{cam.gateId}</span>
                          <span className="text-[10px] text-[#94A3B8]">{cam.lane}</span>
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <StatusBadge status={cam.status} size="sm" />
                      </TableCell>

                      {/* AI State */}
                      <TableCell>
                        {cam.inferenceEnabled ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            ACTIVE
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-slate-500">PAUSED</span>
                        )}
                      </TableCell>

                      {/* Target FPS */}
                      <TableCell>
                        <span className="font-mono text-xs text-white">
                          {cam.targetInferenceFps} FPS
                        </span>
                      </TableCell>

                      {/* Latest Plate */}
                      <TableCell>
                        {h.latestPlate ? (
                          <div className="flex items-center bg-black/70 border border-white/20 rounded px-2 py-0.5 inline-flex">
                            <span className="font-plate text-[11px] font-bold text-white">
                              {h.latestPlate}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-[#64748B]">—</span>
                        )}
                      </TableCell>

                      {/* Frames Received / Dropped */}
                      <TableCell>
                        <div className="flex flex-col text-xs font-mono">
                          <span className="text-[#CBD5E1]">{(h.framesReceived || 0).toLocaleString()} rcv</span>
                          <span className="text-[10px] text-amber-400/80">{h.framesDropped || 0} drop</span>
                        </div>
                      </TableCell>

                      {/* Latency */}
                      <TableCell>
                        <span className="font-mono text-xs text-white font-bold">
                          {h.inferenceLatencyMs || 42}ms
                        </span>
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenInspector(cam)}
                            className="text-[#20D9FF] hover:bg-[#20D9FF]/10 text-xs px-2"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>

                          {isAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => handleOpenEditModal(cam, e)}
                              className="text-white hover:bg-white/10 text-xs px-2"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </GlassCard>
        )}

        {/* =========================================================
            6. MODAL: CAMERA INSPECTOR & LIVE INGESTION TESTER
        ========================================================== */}
        <Modal
          isOpen={isInspectorOpen}
          onClose={() => setIsInspectorOpen(false)}
          title={`Camera Diagnostics & Telemetry — ${selectedCamera?.name || 'Camera'}`}
          subtitle={`Hardware parameters, live inference latency, queue depth & interactive frame injector for ${selectedCamera?.cameraId}`}
          size="lg"
        >
          {selectedCamera && (
            <div className="space-y-6 text-left">
              {/* Header Stream Bar */}
              <div className="p-4 rounded-2xl bg-[#07152B] border border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-black/80 border-2 border-[#20D9FF]/30 text-[#20D9FF]">
                    <Video className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{selectedCamera.name}</h4>
                    <span className="text-xs text-[#94A3B8] font-mono">{selectedCamera.streamUrl}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <StatusBadge status={selectedCamera.status} size="md" />
                </div>
              </div>

              {/* Real-Time Telemetry Gauges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <span className="text-[10px] text-[#64748B] uppercase block">Inference Latency</span>
                  <span className="font-mono text-base font-bold text-white">
                    {selectedCameraHealth?.inferenceLatencyMs || 42} ms
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <span className="text-[10px] text-[#64748B] uppercase block">Frames Processed</span>
                  <span className="font-mono text-base font-bold text-emerald-400">
                    {(selectedCameraHealth?.framesProcessed || 0).toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <span className="text-[10px] text-[#64748B] uppercase block">Stale Dropped</span>
                  <span className="font-mono text-base font-bold text-amber-400">
                    {selectedCameraHealth?.framesDropped || 0}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                  <span className="text-[10px] text-[#64748B] uppercase block">Total Recognitions</span>
                  <span className="font-mono text-base font-bold text-[#20D9FF]">
                    {selectedCameraHealth?.recognitionCount || 0}
                  </span>
                </div>
              </div>

              {/* Interactive Ingestion Pipeline Tester */}
              <div className="p-4 rounded-xl bg-[#0D1D36] border border-[#20D9FF]/30 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#20D9FF]" />
                    <h5 className="text-xs font-bold uppercase tracking-wider text-white">
                      Live Ingestion & ANPR Pipeline Injector
                    </h5>
                  </div>
                  <span className="text-[10px] text-[#20D9FF] font-mono">End-to-End Test Unit</span>
                </div>

                <p className="text-xs text-[#94A3B8]">
                  Simulate a vehicle passing in front of this edge camera. The frame will enter the
                  bounded inference queue, process through the Real AI ANPR engine, evaluate zero-trust
                  access policies, and log the gate movement with deduplication.
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleTestIngestion('TS 09 AB 4821')}
                    disabled={isIngestingTest}
                  >
                    {isIngestingTest ? 'Processing Inference...' : 'Inject TS 09 AB 4821 (Staff)'}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTestIngestion('KA 05 EV 2024')}
                    disabled={isIngestingTest}
                  >
                    Inject KA 05 EV 2024 (EV VIP)
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTestIngestion('DL 01 CZ 9999')}
                    disabled={isIngestingTest}
                    className="border-rose-500/30 text-rose-400 hover:bg-rose-500/10"
                  >
                    Inject DL 01 CZ 9999 (Watchlist)
                  </Button>
                </div>

                {/* Test Execution Result */}
                {testResult && (
                  <div className="p-3 rounded-xl bg-black/60 border border-emerald-500/30 space-y-2 mt-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-emerald-400">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Pipeline Successfully Executed
                      </span>
                      <span className="font-mono text-[10px]">
                        Job: {testResult.job?.jobId}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                      <div>
                        <span className="text-[#64748B] block">Detected Plate:</span>
                        <strong className="text-white font-plate">{testResult.recognitionResult?.plateNumber}</strong>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Confidence:</span>
                        <strong className="text-emerald-400 font-mono">{testResult.recognitionResult?.confidence}%</strong>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Access Decision:</span>
                        <strong className="text-[#20D9FF]">{testResult.pipelineResult?.accessDecision?.decision || 'N/A'}</strong>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Gate Movement Event:</span>
                        <strong className="font-mono text-amber-300">{testResult.pipelineResult?.movementEvent?.eventId || 'Filtered/Deduplicated'}</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>

        {/* =========================================================
            7. MODAL: ADD / EDIT EDGE CAMERA (ADMIN ONLY)
        ========================================================== */}
        <Modal
          isOpen={isAddEditModalOpen}
          onClose={() => setIsAddEditModalOpen(false)}
          title={editingCameraId ? 'Configure Edge Camera Stream' : 'Register New Edge Camera Stream'}
          subtitle="Configure camera hardware parameters, gate linkage, direction, and inference sampling frequency"
          size="md"
        >
          <form onSubmit={handleSaveCamera} className="space-y-4 text-left">
            {/* Camera Name */}
            <Input
              label="Camera Stream Name"
              placeholder="e.g. Main Entrance Primary ANPR (Lane 1)"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              error={formErrors.name}
              required
            />

            {/* Location Description */}
            <Input
              label="Physical Location Description"
              placeholder="e.g. Gate Alpha — Campus North Inbound Corridor"
              value={formData.location}
              onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
            />

            {/* Row 1: Gate Assignment & Lane */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Terminal Gate Linkage"
                value={formData.gateId}
                onChange={(e) => setFormData((prev) => ({ ...prev, gateId: e.target.value }))}
                options={gates.map((g) => ({ value: g.gateId, label: g.name }))}
                required
              />

              <Input
                label="Assigned Lane / Bay"
                placeholder="e.g. Lane 1 Inbound"
                value={formData.lane}
                onChange={(e) => setFormData((prev) => ({ ...prev, lane: e.target.value }))}
              />
            </div>

            {/* Row 2: Direction & Camera Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Movement Direction"
                value={formData.direction}
                onChange={(e) => setFormData((prev) => ({ ...prev, direction: e.target.value }))}
                options={[
                  { value: 'IN', label: 'INBOUND (Entry Gate)' },
                  { value: 'OUT', label: 'OUTBOUND (Exit Gate)' },
                  { value: 'BOTH', label: 'BI-DIRECTIONAL (Both)' },
                  { value: 'UNKNOWN', label: 'UNKNOWN / SECURITY' },
                ]}
              />

              <Select
                label="Camera Purpose Type"
                value={formData.cameraType}
                onChange={(e) => setFormData((prev) => ({ ...prev, cameraType: e.target.value }))}
                options={[
                  { value: 'ENTRY', label: 'Entry Access Terminal' },
                  { value: 'EXIT', label: 'Exit Clearance Terminal' },
                  { value: 'PARKING', label: 'Smart Parking Grid Monitor' },
                  { value: 'SECURITY', label: 'Security & Surveillance' },
                  { value: 'MULTI_DIRECTION', label: 'Multi-Direction Logistics' },
                ]}
              />
            </div>

            {/* Row 3: Source Type & RTSP Stream URL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Stream Ingestion Source"
                value={formData.sourceType}
                onChange={(e) => setFormData((prev) => ({ ...prev, sourceType: e.target.value }))}
                options={[
                  { value: 'SIMULATED', label: 'Simulated Feed (Testing)' },
                  { value: 'WEBCAM', label: 'Webcam / USB Camera' },
                  { value: 'RTSP', label: 'RTSP Network Stream' },
                  { value: 'HTTP_STREAM', label: 'HTTP / MJPEG Stream' },
                  { value: 'VIDEO_FILE', label: 'Video File Ingestion' },
                ]}
              />

              <Input
                label="RTSP / Network Stream URL"
                placeholder="rtsp://10.0.0.100:554/live"
                value={formData.streamUrl}
                onChange={(e) => setFormData((prev) => ({ ...prev, streamUrl: e.target.value }))}
              />
            </div>

            {/* Target Inference FPS Slider (Controlled Sampling) */}
            <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-white">Target AI Inference Rate</label>
                <span className="font-mono text-sm font-bold text-[#20D9FF]">
                  {formData.targetInferenceFps} FPS
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="15"
                step="1"
                value={formData.targetInferenceFps}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, targetInferenceFps: Number(e.target.value) }))
                }
                className="w-full accent-[#146CFF]"
              />
              <span className="text-[10px] text-[#64748B] block">
                Controlled frame sampling rate sent to YOLOv8+OCR queue. Decoupled from 30 FPS display feed.
              </span>
            </div>

            {/* Toggle Inference Switch */}
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.inferenceEnabled}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, inferenceEnabled: e.target.checked }))
                }
                className="rounded text-[#146CFF]"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white">Enable Real-Time AI ANPR Inference</span>
                <span className="text-[10px] text-[#94A3B8]">
                  Automatically detect license plates on sampled frames.
                </span>
              </div>
            </label>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setIsAddEditModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : editingCameraId ? 'Save Configuration' : 'Register Camera'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppLayout>
  );
};

export default CamerasView;
