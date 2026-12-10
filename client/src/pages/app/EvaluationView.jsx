import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  FlaskConical,
  Play,
  Download,
  Cpu,
  Database,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Video,
  Clock,
  Activity,
  FileCode2,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import {
  PageHeader,
  Panel,
  MetricCard,
  Button,
  Select,
  Badge,
  EmptyState,
  LoadingState,
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../../components/ui';
import evaluationService from '../../services/evaluation';
import { useToast } from '../../context/ToastContext';

const STATUS_BADGE_VARIANT = {
  'Within reference': 'success',
  'Below reference': 'primary',
  'Above reference': 'warning',
  'Not measured': 'neutral',
  PASS: 'success',
  FAIL: 'danger',
  NOT_RUN: 'neutral',
};

const formatDiff = (diff, pct) => {
  if (diff === null || diff === undefined) return '—';
  const sign = diff > 0 ? '+' : '';
  const pctStr = pct !== null && pct !== undefined ? ` (${sign}${pct}%)` : '';
  return `${sign}${diff} ms${pctStr}`;
};

export const EvaluationView = () => {
  const { success, error: showError } = useToast();

  const [report, setReport] = useState(null);
  const [runs, setRuns] = useState([]);
  const [selectedRunId, setSelectedRunId] = useState('');
  const [profile, setProfile] = useState('standard');
  const [runTests, setRunTests] = useState(true);
  const [loading, setLoading] = useState(true);

  const [activeJob, setActiveJob] = useState(null);
  const [downloadingFormat, setDownloadingFormat] = useState(null);
  const pollTimerRef = useRef(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadEvaluationData = useCallback(
    async (specificRunId = null) => {
      setLoading(true);
      try {
        const [reportData, runList] = await Promise.all([
          specificRunId ? evaluationService.getRun(specificRunId) : evaluationService.getLatest(),
          evaluationService.listRuns(),
        ]);
        setReport(reportData);
        setRuns(Array.isArray(runList) ? runList : []);
        if (reportData?.run_id) {
          setSelectedRunId(reportData.run_id);
        }
      } catch (err) {
        showError(err.message || 'Failed to load IEEE evaluation data.');
      } finally {
        setLoading(false);
      }
    },
    [showError]
  );

  useEffect(() => {
    loadEvaluationData();
    return () => stopPolling();
  }, [loadEvaluationData, stopPolling]);

  const handleSelectRun = async (runId) => {
    if (!runId) return;
    setSelectedRunId(runId);
    await loadEvaluationData(runId);
  };

  const handleStartEvaluation = async () => {
    if (activeJob?.status === 'RUNNING') return;
    try {
      const started = await evaluationService.startRun({
        profile,
        run_tests: runTests,
      });
      const runId = started.run_id;
      setActiveJob({
        run_id: runId,
        status: 'RUNNING',
        stage: 'Initializing evaluation pipeline...',
        progress: 5,
      });
      success(`Started IEEE evaluation run (${profile} profile).`);

      stopPolling();
      pollTimerRef.current = setInterval(async () => {
        try {
          const st = await evaluationService.getStatus(runId);
          setActiveJob(st);
          if (st.status === 'COMPLETED') {
            stopPolling();
            await loadEvaluationData(runId);
            success(`Evaluation ${runId} completed.`);
          } else if (st.status === 'FAILED') {
            stopPolling();
            showError(st.error || 'Evaluation run failed.');
          }
        } catch (err) {
          stopPolling();
          showError(err.message || 'Lost connection while polling evaluation status.');
        }
      }, 1500);
    } catch (err) {
      showError(err.message || 'Unable to start evaluation run.');
    }
  };

  const handleDownload = async (format) => {
    if (!report?.run_id) return;
    setDownloadingFormat(format);
    try {
      const blobData = await evaluationService.downloadReport(report.run_id, format);
      const mimeMap = {
        json: 'application/json',
        csv: 'text/csv;charset=utf-8;',
        md: 'text/markdown;charset=utf-8;',
      };
      const blob = new Blob([blobData], { type: mimeMap[format] || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `plateguard_${report.run_id}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      success(`Downloaded ${format.toUpperCase()} evaluation report.`);
    } catch (err) {
      showError(err.message || `Failed to download ${format.toUpperCase()} report.`);
    } finally {
      setDownloadingFormat(null);
    }
  };

  const hasResult = Boolean(report?.available && report?.run_id);
  const env = report?.environment || {};
  const anpr = report?.anpr_pipeline || {};
  const backendOps = Object.entries(report?.backend_endpoints || {});
  const suites = report?.functional_suites?.suites || [];
  const suiteSummary = report?.functional_suites?.summary || { total: 0, passed: 0, failed: 0, skipped: 0 };
  const e2eSteps = report?.e2e_lifecycle?.steps || [];
  const reference = report?.reference || {};

  return (
    <AppLayout>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Research & IEEE Evaluation"
          description="Reproducible live benchmarks measuring ANPR inference, multi-tenant PostgreSQL P95 latency, end-to-end vehicle lifecycle, and 99 IEEE verification tests against published reference baselines."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-44">
                <Select
                  aria-label="Evaluation profile"
                  value={profile}
                  onChange={(e) => setProfile(e.target.value)}
                  options={[
                    { value: 'small', label: 'Small Smoke (6 / 15)' },
                    { value: 'standard', label: 'Standard IEEE (20 / 30)' },
                    { value: 'stress', label: 'Stress Trial (40 / 60)' },
                  ]}
                />
              </div>

              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-md cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={runTests}
                  onChange={(e) => setRunTests(e.target.checked)}
                  className="rounded border-[#94A3B8] text-[#0F766E] focus:ring-[#0F766E]"
                />
                Run 99 Pytest Suites
              </label>

              <Button
                onClick={handleStartEvaluation}
                loading={activeJob?.status === 'RUNNING'}
                icon={Play}
              >
                Run Evaluation
              </Button>
            </div>
          }
        />

        {activeJob && (
          <Panel className="p-4 border-[#99F6E4] bg-[#F0FDFA]/60">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-medium text-[#0F172A]">
                  <Activity className="w-4 h-4 text-[#0F766E]" />
                  <span>Run {activeJob.run_id}</span>
                  <Badge variant={activeJob.status === 'FAILED' ? 'danger' : activeJob.status === 'COMPLETED' ? 'success' : 'primary'}>
                    {activeJob.status}
                  </Badge>
                </div>
                <span className="font-mono-num text-[#334155]">{activeJob.progress ?? 0}%</span>
              </div>
              <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${activeJob.status === 'FAILED' ? 'bg-[#B91C1C]' : 'bg-[#0F766E]'}`}
                  style={{ width: `${activeJob.progress ?? 0}%` }}
                />
              </div>
              <p className="text-xs text-[#475569]">{activeJob.stage}</p>
            </div>
          </Panel>
        )}

        {loading ? (
          <LoadingState message="Loading latest evaluation measurements..." />
        ) : !hasResult ? (
          <div className="flex flex-col gap-5">
            <Panel className="p-6">
              <EmptyState
                icon={FlaskConical}
                title="No Saved Evaluation Run Yet"
                description="Execute a reproducible evaluation profile above to measure real YOLOv8 + EasyOCR inference latency, live PostgreSQL P95 timings, end-to-end vehicle lifecycle, and automated IEEE test suites."
                actionLabel="Run Standard Evaluation"
                onAction={handleStartEvaluation}
              />
            </Panel>

            {reference?.backend_p95 && (
              <Panel className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A]">Published IEEE Reference Baselines (Comparison Only)</h2>
                    <p className="text-xs text-[#64748B]">
                      Historical development machine values are shown strictly as comparison baselines, never as live telemetry.
                    </p>
                  </div>
                  <Badge variant="neutral">Baseline Only</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E6EC] rounded-md">
                    <div className="text-[#64748B]">AI Mean / Min / Max</div>
                    <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                      {reference.ai_mean_ms} ms / {reference.ai_min_ms} ms / {reference.ai_max_ms} ms
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E6EC] rounded-md">
                    <div className="text-[#64748B]">Plate Lookup P95 / Telemetry P95</div>
                    <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                      {reference.backend_p95['Plate lookup']} ms / {reference.backend_p95['Operational telemetry snapshot']} ms
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E6EC] rounded-md">
                    <div className="text-[#64748B]">Reference Test Coverage</div>
                    <div className="font-mono-num font-semibold text-[#0F172A] mt-1">
                      99 automated tests across 6 suites
                    </div>
                  </div>
                </div>
              </Panel>
            )}
          </div>
        ) : (
          <>
            {/* Run Toolbar */}
            <Panel className="p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-[#0F172A] font-mono-num">{report.run_id}</span>
                <Badge variant="primary">{report.profile?.toUpperCase()} PROFILE</Badge>
                <span className="text-[#64748B] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(report.timestamp).toLocaleString()}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {runs.length > 0 && (
                  <div className="w-60">
                    <Select
                      aria-label="Select saved evaluation run"
                      value={selectedRunId}
                      onChange={(e) => handleSelectRun(e.target.value)}
                      options={runs.map((r) => ({
                        value: r.run_id,
                        label: `${r.run_id} (${r.profile})`,
                      }))}
                    />
                  </div>
                )}

                <Button
                  variant="secondary"
                  size="sm"
                  icon={Download}
                  loading={downloadingFormat === 'json'}
                  onClick={() => handleDownload('json')}
                >
                  JSON
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Download}
                  loading={downloadingFormat === 'csv'}
                  onClick={() => handleDownload('csv')}
                >
                  CSV
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={FileCode2}
                  loading={downloadingFormat === 'md'}
                  onClick={() => handleDownload('md')}
                >
                  Markdown
                </Button>
              </div>
            </Panel>

            {/* Environment & Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="AI Compute Device"
                value={(env.device || 'CPU').toUpperCase()}
                subtext={`Python ${env.python || '—'} · ${anpr.valid_samples || 0} valid trials`}
                icon={Cpu}
                accent="teal"
              />
              <MetricCard
                title="AI Readiness & Latency"
                value={`${anpr.mean_ms ?? '—'} ms`}
                subtext={`YOLO:${env.yolo_ready ? 'OK' : 'OFF'} · CV:${env.opencv_ready ? 'OK' : 'OFF'} · OCR:${env.easyocr_ready ? 'OK' : 'OFF'}`}
                icon={Activity}
                accent={env.yolo_ready && env.opencv_ready && env.easyocr_ready ? 'success' : 'warning'}
              />
              <MetricCard
                title="PostgreSQL & Camera Mode"
                value={env.db_connected ? `${env.db_latency_ms} ms` : 'DISCONNECTED'}
                subtext={`${env.database || 'Database'} · Software Test Mode`}
                icon={Database}
                accent={env.db_connected ? 'success' : 'danger'}
              />
              <MetricCard
                title="Automated Verification"
                value={suiteSummary.total > 0 ? `${suiteSummary.passed}/${suiteSummary.total}` : report.e2e_lifecycle?.status || '—'}
                subtext={`Skipped: ${suiteSummary.skipped} · E2E Lifecycle: ${report.e2e_lifecycle?.status || '—'}`}
                icon={CheckCircle2}
                accent={
                  report.e2e_lifecycle?.status === 'PASS' && suiteSummary.failed === 0 && suiteSummary.skipped === 0
                    ? 'success'
                    : 'warning'
                }
              />
            </div>

            {/* AI Pipeline Latency Comparison */}
            <Panel className="overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">AI ANPR Pipeline Latency Comparison</h2>
                  <p className="text-xs text-[#64748B]">
                    Genuine YOLOv8 + OpenCV (Bilateral, CLAHE, Sobel) + EasyOCR trials ({anpr.valid_samples} valid image samples; server-side mean {anpr.server_inference_mean_ms} ms; P50 {anpr.p50_ms} ms / P95 {anpr.p95_ms} ms; blank-frame false-positive check: {anpr.blank_negative_rejected_cleanly ? 'Rejected cleanly' : 'Failed'}).
                  </p>
                </div>
                <Badge variant="outline">{anpr.plates_extracted}/{anpr.valid_samples} OCR Extracted</Badge>
              </div>
              <Table>
                <TableHeader>
                  <TableHead>Metric</TableHead>
                  <TableHead>IEEE Paper Reference</TableHead>
                  <TableHead>Actual Measured</TableHead>
                  <TableHead>Difference</TableHead>
                  <TableHead>Status</TableHead>
                </TableHeader>
                <TableBody>
                  {[
                    { label: 'Mean inference time', data: anpr.comparison?.mean },
                    { label: 'Minimum inference time', data: anpr.comparison?.min },
                    { label: 'Maximum inference time', data: anpr.comparison?.max },
                  ].map((row) => (
                    <TableRow key={row.label}>
                      <TableCell className="font-medium text-[#0F172A]">{row.label}</TableCell>
                      <TableCell className="font-mono-num text-[#475569]">
                        {row.data?.reference_ms !== undefined ? `${row.data.reference_ms} ms` : '—'}
                      </TableCell>
                      <TableCell className="font-mono-num font-semibold text-[#0F172A]">
                        {row.data?.actual_ms !== undefined ? `${row.data.actual_ms} ms` : '—'}
                      </TableCell>
                      <TableCell className="font-mono-num text-[#475569]">
                        {formatDiff(row.data?.diff_ms, row.data?.diff_pct)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE_VARIANT[row.data?.status] || 'neutral'}>
                          {row.data?.status || 'Not measured'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>

            {/* Backend P95 Comparison */}
            <Panel className="overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">Backend API P95 Latency Comparison (PostgreSQL)</h2>
                  <p className="text-xs text-[#64748B]">
                    Nearest-rank 95th percentile computed across repeated authenticated requests against isolated evaluation tenants in PostgreSQL.
                  </p>
                </div>
                <Badge variant="outline">{report.config?.api_trials || 0} trials / endpoint</Badge>
              </div>
              <Table>
                <TableHeader>
                  <TableHead>Operation</TableHead>
                  <TableHead>Requests (OK/Total)</TableHead>
                  <TableHead>IEEE Paper P95</TableHead>
                  <TableHead>Actual Client P95</TableHead>
                  <TableHead>Server P95</TableHead>
                  <TableHead>Diff vs Paper</TableHead>
                  <TableHead>Status</TableHead>
                </TableHeader>
                <TableBody>
                  {backendOps.map(([op, info]) => {
                    const cmp = info.comparison || {};
                    return (
                      <TableRow key={op}>
                        <TableCell className="font-medium text-[#0F172A]">{op}</TableCell>
                        <TableCell className="font-mono-num text-[#475569]">
                          {info.successful}/{info.requests}
                        </TableCell>
                        <TableCell className="font-mono-num text-[#475569]">{cmp.reference_ms} ms</TableCell>
                        <TableCell className="font-mono-num font-semibold text-[#0F172A]">{info.client_p95_ms} ms</TableCell>
                        <TableCell className="font-mono-num text-[#0F766E]">{info.server_p95_ms} ms</TableCell>
                        <TableCell className="font-mono-num text-[#475569]">{formatDiff(cmp.diff_ms, cmp.diff_pct)}</TableCell>
                        <TableCell>
                          <Badge variant={STATUS_BADGE_VARIANT[cmp.status] || 'neutral'}>
                            {cmp.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Panel>

            {/* Test Suites + End-to-End Lifecycle */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Panel className="overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A]">6 IEEE Verification Suites (99 Tests)</h2>
                    <p className="text-xs text-[#64748B]">
                      Passed: {suiteSummary.passed} · Failed: {suiteSummary.failed} · Skipped: {suiteSummary.skipped}
                    </p>
                  </div>
                  <Badge variant={suiteSummary.failed === 0 && suiteSummary.skipped === 0 && suiteSummary.total > 0 ? 'success' : 'neutral'}>
                    {suiteSummary.total > 0 ? `${suiteSummary.passed}/${suiteSummary.total} PASS` : 'SKIPPED IN RUN'}
                  </Badge>
                </div>
                <Table>
                  <TableHeader>
                    <TableHead>Suite</TableHead>
                    <TableHead>Paper Target</TableHead>
                    <TableHead>Executed</TableHead>
                    <TableHead>Pass / Fail / Skip</TableHead>
                    <TableHead>Outcome</TableHead>
                  </TableHeader>
                  <TableBody>
                    {suites.map((s) => (
                      <TableRow key={s.suite}>
                        <TableCell className="font-medium text-[#0F172A]">{s.suite}</TableCell>
                        <TableCell className="font-mono-num text-[#64748B]">{s.paper_expected}</TableCell>
                        <TableCell className="font-mono-num text-[#0F172A]">{s.total}</TableCell>
                        <TableCell className="font-mono-num text-[#475569]">
                          {s.passed} / {s.failed} / {s.skipped}
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATUS_BADGE_VARIANT[s.status] || 'neutral'}>{s.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Panel>

              <Panel className="overflow-hidden flex flex-col">
                <div className="px-5 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0F172A]">End-to-End Vehicle Lifecycle Probe</h2>
                    <p className="text-xs text-[#64748B]">
                      Multi-org PostgreSQL verification from vehicle registration to slot release & unified timeline.
                    </p>
                  </div>
                  <Badge variant={STATUS_BADGE_VARIANT[report.e2e_lifecycle?.status] || 'neutral'}>
                    {report.e2e_lifecycle?.status || 'UNKNOWN'}
                  </Badge>
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {e2eSteps.map((st, idx) => (
                    <div key={st.step} className="px-5 py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-num text-[#94A3B8] w-4">{idx + 1}.</span>
                        <span className="font-medium text-[#0F172A]">{st.step}</span>
                      </div>
                      {st.passed ? (
                        <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#B91C1C] font-medium">
                          <XCircle className="w-3.5 h-3.5" /> FAIL
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </Panel>
            </div>

            {/* Camera Test Mode & Scientific Limitations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Panel className="p-4 flex items-start gap-3">
                <div className="p-2 rounded-md bg-[#F1F5F9] border border-[#E2E6EC] text-[#334155] shrink-0">
                  <Video className="w-4 h-4" />
                </div>
                <div className="text-xs">
                  <div className="font-semibold text-[#0F172A] mb-1">Camera Ingestion Verification Mode</div>
                  <p className="text-[#475569] leading-relaxed">{report.camera_test_mode}</p>
                </div>
              </Panel>

              <Panel className="p-4 flex items-start gap-3">
                <div className="p-2 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="text-xs">
                  <div className="font-semibold text-[#0F172A] mb-1">Documented IEEE Research Limitations</div>
                  <ul className="list-disc pl-4 space-y-1 text-[#475569]">
                    {(report.limitations || []).map((lim) => (
                      <li key={lim}>{lim}</li>
                    ))}
                  </ul>
                </div>
              </Panel>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default EvaluationView;
