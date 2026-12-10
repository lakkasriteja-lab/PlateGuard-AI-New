import React, { useState, useEffect, useCallback } from 'react';
import { Video, Plus, RefreshCw, Play, Zap, Power, Trash2 } from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  MetricCard,
  Button,
  Input,
  Select,
  StatusBadge,
  Modal,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../../components/ui';
import camerasService from '../../services/cameras';
import { ACCESS_LOCATIONS } from '../../services/access';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const CamerasView = () => {
  const { isAdmin } = useAuth();
  const { success, error: showError, warning } = useToast();

  const [cameras, setCameras] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    location: 'Main Entrance',
    gateId: 'MAIN_GATE',
    lane: 'Lane 1',
    direction: 'IN',
    sourceType: 'SIMULATED',
    streamUrl: 'software://test-stream',
    targetInferenceFps: 3,
    queueCapacity: 10,
  });

  const [testModal, setTestModal] = useState({ open: false, camera: null, plateNumber: '', latencyMs: 32 });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [camRows, sumData] = await Promise.all([
        camerasService.getCameras(),
        camerasService.getTelemetrySummary(),
      ]);
      setCameras(Array.isArray(camRows) ? camRows : []);
      setSummary(sumData);
    } catch (err) {
      showError(err.message || 'Failed to load camera fleet.');
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await camerasService.createCamera(form);
      success(`Camera "${form.name}" registered.`);
      setCreateOpen(false);
      setForm((prev) => ({ ...prev, name: '' }));
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to create camera.');
    }
  };

  const handleToggleInference = async (cam) => {
    try {
      await camerasService.updateCamera(cam.id, { inference_enabled: !cam.inference_enabled });
      success(`Inference ${!cam.inference_enabled ? 'enabled' : 'paused'} for ${cam.name}`);
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to update camera.');
    }
  };

  const handleToggleEnabled = async (cam) => {
    try {
      await camerasService.updateCamera(cam.id, { enabled: !cam.enabled });
      success(`Camera ${!cam.enabled ? 'enabled' : 'stopped'}: ${cam.name}`);
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to toggle camera.');
    }
  };

  const handleIngestTest = async (e) => {
    e.preventDefault();
    if (!testModal.camera) return;
    try {
      const res = await camerasService.ingestTestFrame(testModal.camera.id, {
        plateNumber: testModal.plateNumber || null,
        latencyMs: Number(testModal.latencyMs || 32),
        forceSample: true,
        autoProcess: true,
      });
      if (res.ingest?.droppedStale) {
        warning('Queue overflow: oldest stale frame dropped.');
      } else {
        success(`Frame processed through ${testModal.camera.name} queue.`);
      }
      setTestModal({ open: false, camera: null, plateNumber: '', latencyMs: 32 });
      await loadData();
    } catch (err) {
      showError(err.message || 'Test frame ingestion failed.');
    }
  };

  const handleSimulateBurst = async (cam) => {
    try {
      const res = await camerasService.simulateBurst(cam.id, cam.queue_capacity + 5);
      warning(
        `Burst test (${res.framesSubmitted} frames): ${res.droppedStaleCount} stale frames dropped at queue cap ${res.queueCapacity}.`
      );
      await loadData();
    } catch (err) {
      showError(err.message || 'Burst simulation failed.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await camerasService.deleteCamera(deleteTarget.id);
      success(`Removed camera ${deleteTarget.name}`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showError(err.message || 'Failed to delete camera.');
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Multi-Camera Fleet & Ingestion"
          description="Bounded per-camera queues, target FPS frame sampling, stale-frame dropping, and software test mode (physical RTSP noted as future validation)."
          actions={
            <>
              <Button variant="secondary" size="md" onClick={loadData}>
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </Button>
              {isAdmin && (
                <Button variant="primary" size="md" onClick={() => setCreateOpen(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  Register Camera
                </Button>
              )}
            </>
          }
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <MetricCard title="Total Cameras" value={summary?.totalCameras ?? 0} accent="neutral" />
          <MetricCard title="Online" value={summary?.camerasOnline ?? 0} accent="success" />
          <MetricCard title="Degraded" value={summary?.camerasDegraded ?? 0} accent="warning" />
          <MetricCard title="Offline / Stopped" value={(summary?.camerasOffline ?? 0) + (summary?.camerasStopped ?? 0)} accent="danger" />
          <MetricCard title="Frames Processed" value={summary?.totalFramesProcessed ?? 0} accent="teal" />
          <MetricCard title="Stale Drops" value={summary?.totalFramesDropped ?? 0} accent="neutral" />
        </div>

        {loading ? (
          <LoadingState skeletonRows={4} message="Loading camera telemetry..." />
        ) : cameras.length === 0 ? (
          <EmptyState
            icon={Video}
            title="No Cameras Registered"
            description="Register gate or lane cameras to configure target inference FPS, bounded queue capacities, and run software ingestion tests."
            action={
              isAdmin && (
                <Button variant="primary" size="md" onClick={() => setCreateOpen(true)}>
                  <Plus className="w-3.5 h-3.5" />
                  Register First Camera
                </Button>
              )
            }
          />
        ) : (
          <Panel className="overflow-hidden">
            <Table containerClassName="border-0 rounded-none">
              <TableHeader>
                <tr>
                  <TableHead>Camera Identity</TableHead>
                  <TableHead>Gate / Lane / Dir</TableHead>
                  <TableHead>Stream Source</TableHead>
                  <TableHead>Inference Rate</TableHead>
                  <TableHead>Queue Util</TableHead>
                  <TableHead>Health</TableHead>
                  <TableHead className="text-right">Controls (Test Mode)</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {cameras.map((cam) => (
                  <TableRow key={cam.id}>
                    <TableCell>
                      <div className="font-semibold text-xs text-[#0F172A]">{cam.name}</div>
                      <div className="text-[11px] text-[#64748B]">{cam.location}</div>
                    </TableCell>
                    <TableCell className="text-xs text-[#334155]">
                      {cam.gate_id} · {cam.lane} ({cam.direction})
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-[#0F172A]">{cam.source_type}</div>
                      <div className="text-[11px] text-[#64748B] font-mono-num max-w-[180px] truncate">
                        {cam.stream_url}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-mono-num">
                      {cam.target_inference_fps} FPS · {cam.inference_enabled ? 'ON' : 'PAUSED'}
                    </TableCell>
                    <TableCell className="text-xs font-mono-num">
                      {cam.queue_depth ?? 0} / {cam.queue_capacity ?? 10}
                      {(cam.stale_frames_dropped ?? 0) > 0 && (
                        <span className="block text-[10px] text-[#B45309]">
                          {cam.stale_frames_dropped} stale dropped
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={cam.status} size="sm" />
                      {cam.last_frame_at && (
                        <div className="text-[10px] text-[#64748B] font-mono-num mt-0.5">
                          {new Date(cam.last_frame_at).toLocaleTimeString()}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setTestModal({ open: true, camera: cam, plateNumber: '', latencyMs: 32 })}
                        >
                          <Play className="w-3 h-3" />
                          Test Frame
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSimulateBurst(cam)}
                          title="Simulate Queue Burst"
                        >
                          <Zap className="w-3.5 h-3.5" />
                        </Button>
                        {isAdmin && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleInference(cam)}
                              title="Toggle Inference Switch"
                            >
                              {cam.inference_enabled ? 'Pause AI' : 'Resume AI'}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleEnabled(cam)}
                              title="Enable / Stop Camera"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteTarget(cam)}
                              className="text-[#B91C1C]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}

        {/* Register Camera Modal */}
        <Modal
          isOpen={createOpen}
          onClose={() => setCreateOpen(false)}
          title="Register Edge Camera"
          size="md"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button variant="primary" size="sm" onClick={handleCreate}>Register Camera</Button>
            </>
          }
        >
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="Camera Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Main Gate Inbound ANPR"
                required
              />
            </div>
            <Input
              label="Physical Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
            <Select
              label="Gate"
              value={form.gateId}
              onChange={(e) => setForm({ ...form, gateId: e.target.value })}
              options={ACCESS_LOCATIONS.map((g) => ({ value: g.id, label: g.name }))}
            />
            <Input
              label="Lane"
              value={form.lane}
              onChange={(e) => setForm({ ...form, lane: e.target.value })}
            />
            <Select
              label="Direction"
              value={form.direction}
              onChange={(e) => setForm({ ...form, direction: e.target.value })}
              options={['IN', 'OUT', 'BOTH']}
            />
            <Select
              label="Source Type"
              value={form.sourceType}
              onChange={(e) => setForm({ ...form, sourceType: e.target.value })}
              options={['SIMULATED', 'RTSP', 'WEBCAM', 'VIDEO_FILE']}
            />
            <Input
              label="Stream Source / URL"
              value={form.streamUrl}
              onChange={(e) => setForm({ ...form, streamUrl: e.target.value })}
            />
            <Input
              label="Target Inference FPS"
              type="number"
              min={1}
              max={15}
              value={form.targetInferenceFps}
              onChange={(e) => setForm({ ...form, targetInferenceFps: e.target.value })}
            />
            <Input
              label="Queue Capacity"
              type="number"
              min={1}
              max={100}
              value={form.queueCapacity}
              onChange={(e) => setForm({ ...form, queueCapacity: e.target.value })}
            />
          </form>
        </Modal>

        {/* Software Test Mode Frame Modal */}
        <Modal
          isOpen={testModal.open}
          onClose={() => setTestModal({ open: false, camera: null, plateNumber: '', latencyMs: 32 })}
          title={`Software Test Frame — ${testModal.camera?.name || ''}`}
          size="sm"
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setTestModal({ open: false, camera: null, plateNumber: '', latencyMs: 32 })}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleIngestTest}>Ingest Frame</Button>
            </>
          }
        >
          <form onSubmit={handleIngestTest} className="flex flex-col gap-3">
            <Input
              label="Test Plate Payload (Optional)"
              value={testModal.plateNumber}
              onChange={(e) => setTestModal({ ...testModal, plateNumber: e.target.value })}
              placeholder="e.g. TS 09 AB 4821"
            />
            <Input
              label="Simulated Inference Latency (ms)"
              type="number"
              min={1}
              max={5000}
              value={testModal.latencyMs}
              onChange={(e) => setTestModal({ ...testModal, latencyMs: e.target.value })}
              helperText="Latencies > 800 ms trigger DEGRADED camera health and alert."
            />
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          title="Remove Camera"
          message={`Remove camera "${deleteTarget?.name}" from this organization?`}
          confirmLabel="Remove Camera"
        />
      </div>
    </AppLayout>
  );
};

export default CamerasView;
