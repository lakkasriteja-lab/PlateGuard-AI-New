import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Upload,
  ScanLine,
  ShieldCheck,
  ShieldX,
  AlertTriangle,
  Clock,
  Cpu,
  CheckCircle2,
  FileImage,
  X,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  Button,
  Select,
  StatusBadge,
  EmptyState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableEmpty,
} from '../../components/ui';
import anprService from '../../services/anpr';
import { ACCESS_LOCATIONS } from '../../services/access';
import { useToast } from '../../context/ToastContext';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT = /\.(jpe?g|png|webp|bmp)$/i;

export const ScannerView = () => {
  const { success, error: showError, warning } = useToast();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [gateId, setGateId] = useState('MAIN_GATE');
  const [direction, setDirection] = useState('IN');
  const [autoProcessMovement, setAutoProcessMovement] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [history, setHistory] = useState([]);

  const loadStatusAndHistory = useCallback(async () => {
    const [statusData, historyRows] = await Promise.all([
      anprService.checkAIHealth(),
      anprService.getHistory(20, 0).catch(() => []),
    ]);
    setAiStatus(statusData);
    setHistory(Array.isArray(historyRows) ? historyRows : []);
  }, []);

  useEffect(() => {
    loadStatusAndHistory();
  }, [loadStatusAndHistory]);

  const validateAndSelectFile = (file) => {
    if (!file) return;
    if (!ALLOWED_EXT.test(file.name) && !['image/jpeg', 'image/png', 'image/webp', 'image/bmp'].includes(file.type)) {
      showError('Unsupported image format. Allowed: JPEG, PNG, WEBP, BMP.');
      return;
    }
    if (file.size === 0) {
      showError('Selected file is empty (0 bytes).');
      return;
    }
    if (file.size > MAX_BYTES) {
      showError('File exceeds 10 MB size limit.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setScanResult(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) validateAndSelectFile(file);
  };

  const handleRunScan = async () => {
    if (!selectedFile) {
      showError('Please upload a vehicle image first.');
      return;
    }
    setScanning(true);
    try {
      const gateObj = ACCESS_LOCATIONS.find((g) => g.id === gateId) || ACCESS_LOCATIONS[0];
      const res = await anprService.scanAndProcess({
        imageFile: selectedFile,
        gateId,
        gateName: gateObj.name,
        lane: gateObj.lanes[0] || 'Lane 1',
        direction,
        autoProcessMovement,
      });
      setScanResult(res);
      if (res.no_plate_found) {
        warning('No license plate was detected in this image.');
      } else {
        const plate = res.detections?.[0]?.plate_text_normalized;
        success(`Recognized ${plate} in ${res.inference_latency_ms} ms`);
      }
      loadStatusAndHistory();
    } catch (err) {
      showError(err.message || 'ANPR scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setScanResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const primaryDetection = scanResult?.detections?.[0] || null;
  const accessDecision = scanResult?.accessDecision || null;
  const matchedVehicle = scanResult?.vehicle || null;

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="ANPR Recognition Workspace"
          description="YOLOv8 + OpenCV (Bilateral, CLAHE, Sobel) + EasyOCR pipeline connected directly to vehicle identity and access decisions."
          badge={
            <StatusBadge
              status={aiStatus?.online ? aiStatus.status : 'OFFLINE'}
              label={`AI ${aiStatus?.status || 'CHECKING'} (${aiStatus?.device || 'CPU'})`}
              size="sm"
            />
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Upload & Gate Context */}
          <Panel className="lg:col-span-5 p-4 flex flex-col gap-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-5 text-center transition-colors ${
                dragActive ? 'border-[#0F766E] bg-[#F0FDFA]' : 'border-[#CBD5E1] bg-[#F8FAFC]'
              }`}
            >
              {previewUrl ? (
                <div className="relative">
                  <img
                    src={previewUrl}
                    alt="Uploaded vehicle preview"
                    className="w-full max-h-60 object-contain rounded-md bg-white border border-[#E2E6EC]"
                  />
                  <button
                    type="button"
                    onClick={clearSelection}
                    aria-label="Remove image"
                    className="absolute top-2 right-2 p-1 rounded-md bg-white border border-[#CBD5E1] text-[#334155] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#475569]">
                    <span className="truncate">{selectedFile?.name}</span>
                    <span className="font-mono-num">{(selectedFile?.size / 1024).toFixed(1)} KB</span>
                  </div>
                </div>
              ) : (
                <div className="py-6 flex flex-col items-center gap-2">
                  <div className="p-3 rounded-lg bg-white border border-[#E2E6EC] text-[#0F766E]">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-[#0F172A]">Drop vehicle image here</p>
                  <p className="text-xs text-[#64748B]">JPEG, PNG, WEBP, or BMP · Max 10 MB</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1"
                  >
                    <FileImage className="w-3.5 h-3.5" />
                    Choose Image
                  </Button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.bmp,image/jpeg,image/png,image/webp,image/bmp"
                onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Gate Terminal"
                value={gateId}
                onChange={(e) => setGateId(e.target.value)}
                options={ACCESS_LOCATIONS.map((g) => ({ value: g.id, label: g.name }))}
              />
              <Select
                label="Movement Direction"
                value={direction}
                onChange={(e) => setDirection(e.target.value)}
                options={[
                  { value: 'IN', label: 'Inbound (Entry)' },
                  { value: 'OUT', label: 'Outbound (Exit)' },
                ]}
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoProcessMovement}
                onChange={(e) => setAutoProcessMovement(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#0F766E] focus:ring-[#0F766E]"
              />
              Automatically record Entry/Exit movement & parking slot on ALLOW
            </label>

            <Button
              variant="primary"
              size="lg"
              onClick={handleRunScan}
              disabled={!selectedFile || scanning}
              className="w-full"
            >
              <ScanLine className="w-4 h-4" />
              {scanning ? 'Running YOLOv8 + EasyOCR...' : 'Run Optical Recognition & Policy Check'}
            </Button>
          </Panel>

          {/* Right: Separated Optical Perception vs Vehicle Identity vs Access Decision */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {!scanResult ? (
              <Panel className="p-8 flex flex-col items-center justify-center text-center h-full min-h-[320px]">
                <EmptyState
                  icon={ScanLine}
                  title="Ready for Optical Inference"
                  description="Upload a vehicle or license plate image to inspect optical detection, normalized plate identity, access policy decision, and inference latency."
                  className="border-0 my-0"
                />
              </Panel>
            ) : scanResult.no_plate_found ? (
              <Panel className="p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#B45309]">
                    <AlertTriangle className="w-5 h-5" />
                    <h2 className="text-base font-semibold">No License Plate Detected</h2>
                  </div>
                  <span className="text-xs font-mono-num text-[#64748B]">
                    Latency: {scanResult.inference_latency_ms} ms ({scanResult.device})
                  </span>
                </div>
                <p className="text-sm text-[#475569]">
                  The YOLOv8 + OpenCV + EasyOCR pipeline found zero valid alphanumeric plate sequences in this frame. No plate number was invented or persisted as a match.
                </p>
              </Panel>
            ) : (
              <>
                {/* 1. Optical Perception Output */}
                <Panel className="p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      1. Optical Perception Output (AI Pipeline)
                    </span>
                    <span className="text-xs font-mono-num text-[#475569] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                      {scanResult.inference_latency_ms} ms · <Cpu className="w-3.5 h-3.5" /> {scanResult.device}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#64748B]">Normalized Plate</div>
                      <div className="text-2xl font-plate text-[#0F172A] mt-0.5 px-3 py-1 bg-[#F8FAFC] border border-[#CBD5E1] rounded inline-block">
                        {primaryDetection?.plate_text_normalized}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-right">
                      <div>
                        <div className="text-[11px] text-[#64748B]">Overall Conf</div>
                        <div className="text-base font-semibold font-mono-num text-[#0F172A]">
                          {primaryDetection?.overall_confidence}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#64748B]">OCR Conf</div>
                        <div className="text-base font-semibold font-mono-num text-[#0F172A]">
                          {primaryDetection?.ocr_confidence}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#64748B]">ROI Conf</div>
                        <div className="text-base font-semibold font-mono-num text-[#0F172A]">
                          {primaryDetection?.detection_confidence}%
                        </div>
                      </div>
                    </div>
                  </div>
                </Panel>

                {/* 2. Vehicle Identity Lookup */}
                <Panel className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      2. Organization Registry Identity
                    </span>
                    <StatusBadge
                      status={matchedVehicle ? matchedVehicle.classification : 'UNKNOWN'}
                      size="sm"
                    />
                  </div>
                  {matchedVehicle ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-[#64748B]">Owner</span>
                        <div className="font-semibold text-[#0F172A] mt-0.5">{matchedVehicle.owner_name}</div>
                      </div>
                      <div>
                        <span className="text-[#64748B]">Category / Type</span>
                        <div className="font-semibold text-[#0F172A] mt-0.5">
                          {matchedVehicle.category} · {matchedVehicle.vehicle_type}
                        </div>
                      </div>
                      <div>
                        <span className="text-[#64748B]">Access Status</span>
                        <div className="mt-0.5">
                          <StatusBadge status={matchedVehicle.access_status} size="sm" />
                        </div>
                      </div>
                      <div>
                        <span className="text-[#64748B]">Presence</span>
                        <div className="mt-0.5">
                          <StatusBadge status={matchedVehicle.presence_state || 'OUTSIDE'} size="sm" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#475569]">
                      Plate not found in the active organization&apos;s vehicle registry.
                    </p>
                  )}
                </Panel>

                {/* 3. Access Authorization Decision */}
                {accessDecision && (
                  <Panel
                    className={`p-4 flex flex-col gap-2 ${
                      accessDecision.decision === 'ALLOW'
                        ? 'border-[#BBF7D0] bg-[#F0FDF4]/50'
                        : 'border-[#FECACA] bg-[#FEF2F2]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {accessDecision.decision === 'ALLOW' ? (
                          <ShieldCheck className="w-5 h-5 text-[#15803D]" />
                        ) : (
                          <ShieldX className="w-5 h-5 text-[#B91C1C]" />
                        )}
                        <span className="text-sm font-semibold text-[#0F172A]">
                          3. Access Decision: {accessDecision.decision}
                        </span>
                      </div>
                      <StatusBadge status={accessDecision.decision} size="sm" />
                    </div>
                    <p className="text-xs text-[#334155]">
                      {accessDecision.reason_message || accessDecision.access_reason}
                    </p>
                    {scanResult.movementEvent && (
                      <div className="mt-1 pt-2 border-t border-[#E2E6EC] text-xs text-[#0F766E] flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Movement {scanResult.movementEvent.movement_type} recorded
                        {scanResult.movementEvent.slot_number
                          ? ` · Allocated Bay ${scanResult.movementEvent.slot_number}`
                          : ''}
                      </div>
                    )}
                  </Panel>
                )}
              </>
            )}
          </div>
        </div>

        {/* Persisted Recognition History Table */}
        <Panel className="p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0F172A]">Recent Recognition Telemetry</h2>
            <span className="text-xs text-[#64748B] font-mono-num">{history.length} recent records</span>
          </div>
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Plate</TableHead>
                <TableHead>Gate</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Latency</TableHead>
                <TableHead>Device</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Timestamp</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {history.length === 0 ? (
                <TableEmpty colSpan={7} message="No ANPR recognition scans recorded yet." />
              ) : (
                history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-plate text-xs">
                      {item.no_plate_found ? 'NO PLATE' : item.normalized_plate}
                    </TableCell>
                    <TableCell className="text-xs text-[#475569]">{item.gate_id}</TableCell>
                    <TableCell className="text-xs font-mono-num">
                      {item.no_plate_found ? '—' : `${item.overall_confidence.toFixed(1)}%`}
                    </TableCell>
                    <TableCell className="text-xs font-mono-num">
                      {item.inference_latency_ms.toFixed(1)} ms
                    </TableCell>
                    <TableCell className="text-xs font-mono-num">{item.device}</TableCell>
                    <TableCell>
                      <StatusBadge
                        status={item.no_plate_found ? 'NO_PLATE' : 'ACTIVE'}
                        label={item.no_plate_found ? 'NO PLATE' : 'DETECTED'}
                        size="sm"
                      />
                    </TableCell>
                    <TableCell className="text-xs text-[#64748B] font-mono-num">
                      {item.timestamp ? new Date(item.timestamp).toLocaleString() : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Panel>
      </div>
    </AppLayout>
  );
};

export default ScannerView;
