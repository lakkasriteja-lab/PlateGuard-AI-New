import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Camera,
  Scan,
  Cpu,
  ShieldCheck,
  Zap,
  Receipt,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Layers,
  Server,
  Database,
  ArrowDown,
} from 'lucide-react';

import PageLayout from '../components/layout/PageLayout';
import Container from '../components/ui/Container';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import GlassCard from '../components/ui/GlassCard';

export const HowItWorks = () => {
  const [activeStep, setActiveStep] = useState(0);

  const workflowSteps = [
    {
      step: '01',
      title: 'Optical Frame Capture',
      subtitle: 'Real-time IP camera or upload trigger',
      icon: Camera,
      badge: 'Edge Ingestion',
      description:
        'When a vehicle enters the gate corridor, the optical sensor or high-definition ONVIF/RTSP camera captures a high-resolution frame under 20 milliseconds.',
      details: [
        'Hardware-agnostic stream ingestion (RTSP, ONVIF, HTTP MJPEG, or File Upload)',
        'Built-in motion detection reduces idle compute cycles',
        'Automatic exposure adjustment for night vision and sun glare',
      ],
      codeSnippet: `// Step 1: Optical Frame Stream Ingestion
const frame = await cameraStream.captureFrame({
  format: 'RGB',
  resolution: '1920x1080',
  timestamp: Date.now()
});`,
    },
    {
      step: '02',
      title: 'Neural Plate Localization',
      subtitle: 'YOLO deep learning bounding box',
      icon: Scan,
      badge: 'Deep Learning',
      description:
        'Our customized YOLO neural network identifies the exact spatial coordinates of the license plate regardless of vehicle angle, height, or dirt accumulation.',
      details: [
        'Sub-pixel bounding box localization with ±45° tilt compensation',
        'Multi-plate handling for complex traffic lanes',
        'Perspective warping normalizes distorted plate geometries',
      ],
      codeSnippet: `// Step 2: Plate Localization
const detections = await yoloModel.detectPlates(frame, {
  confidenceThreshold: 0.85,
  nmsIou: 0.45
});
// Crop and perspective rectify
const plateCrop = rectifyPlate(frame, detections[0].bbox);`,
    },
    {
      step: '03',
      title: 'OCR & Character Extraction',
      subtitle: 'High-confidence text decoding',
      icon: Cpu,
      badge: 'Optical Character Recognition',
      description:
        'Specialized optical character recognition parses embossed, standard, and high-security registration plates (HSRP) with confidence scoring.',
      details: [
        'Support for Indian state codes (TS, AP, KA, MH, DL, TN, etc.) and international layouts',
        'Confidence score computed for each individual alphanumeric character',
        'Fallback manual correction editor for obscured or non-standard plates',
      ],
      codeSnippet: `// Step 3: OCR Text Extraction
const { plateText, confidence } = await anprOCR.recognize(plateCrop);
console.log('Recognized Plate:', plateText); // 'TS 09 AB 4821'
console.log('Model Confidence:', confidence); // 99.4%`,
    },
    {
      step: '04',
      title: 'RBAC Authorization Decision',
      subtitle: 'Zero-trust whitelist & blacklist verification',
      icon: ShieldCheck,
      badge: 'Policy Engine',
      description:
        'The tenant-isolated policy engine checks the extracted plate against active whitelist, blacklist, and visitor databases in less than 10 milliseconds.',
      details: [
        'Whitelist match: Immediate barrier open authorization',
        'Blacklist match: Barrier lockout + immediate security alarm and push alert',
        'Visitor match: Automatic parking slot allocation and digital pass generation',
      ],
      codeSnippet: `// Step 4: Access Decision Engine
const decision = await rbacEngine.verifyVehicle({
  orgId: currentTenant.id,
  plateNumber: plateText,
  gateId: 'gate_alpha_north'
});
// Returns { status: 'AUTHORIZED', zone: 'Zone B', slot: 'B-14' }`,
    },
    {
      step: '05',
      title: 'Smart Barrier & Slot Allocation',
      subtitle: 'Sub-second barrier actuation & 2D slot update',
      icon: Zap,
      badge: 'Hardware Automation',
      description:
        'The access barrier raises automatically via dry-contact or network relay. The designated 2D parking slot is immediately marked occupied on the live dashboard.',
      details: [
        'Hardware relay actuation in < 300ms',
        'Real-time WebSocket broadcast updates parking availability matrix',
        'Digital LED board displays allocated slot number (e.g., "Park in B-14")',
      ],
      codeSnippet: `// Step 5: Barrier Relay Actuation
await gateHardware.openBarrier({
  gateId: 'gate_alpha',
  timeoutSec: 15,
  assignedSlot: decision.slot
});`,
    },
    {
      step: '06',
      title: 'Automated Checkout & Digital Billing',
      subtitle: 'Instant duration calculation & digital receipts',
      icon: Receipt,
      badge: 'Smart Billing',
      description:
        'Upon exit, the system matches the entry timestamp, calculates elapsed parking duration, applies the vehicle-type tariff, and generates an itemized digital receipt with QR verification.',
      details: [
        'Precise duration calculation down to the second',
        'Itemized tariff with configurable base hours, hourly rates, and grace periods',
        'Paperless digital receipt with UPI / Fastag payment status and cryptographic QR code',
      ],
      codeSnippet: `// Step 6: Automated Checkout Billing
const invoice = await billingEngine.calculateExitFee({
  sessionId: activeSession.id,
  paymentMode: 'FASTAG_UPI',
  exitTime: Date.now()
});
// Generates receipt PDF / SMS / WhatsApp ticket`,
    },
  ];

  const currentStepData = workflowSteps[activeStep];
  const StepIcon = currentStepData.icon;

  return (
    <PageLayout>
      <div className="flex flex-col gap-20 py-12 md:py-20">
        {/* =========================================================
            HERO
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="flex flex-col items-center text-center max-w-3xl mx-auto gap-6">
              <Badge variant="cyan" className="px-4 py-1.5 text-xs font-bold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                END-TO-END WORKFLOW ARCHITECTURE
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC]">
                How PlateGuard AI{' '}
                <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                  Powers Modern Gates
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed">
                From high-speed camera optical ingestion to neural OCR text extraction and automated digital billing, explore the complete step-by-step pipeline.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <Link to="/app/scanner">
                  <Button variant="primary" size="lg" className="shadow-xl shadow-[#146CFF]/30">
                    Test the Pipeline in ANPR Studio
                    <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                  </Button>
                </Link>
                <Link to="/features">
                  <Button variant="secondary" size="lg">
                    View Technical Features
                  </Button>
                </Link>
              </div>
            </div>
          </Container>
        </section>

        {/* =========================================================
            INTERACTIVE WORKFLOW STEPPER
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            {/* Step Selector Horizontal Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-10">
              {workflowSteps.map((s, idx) => {
                const IconC = s.icon;
                const isSelected = activeStep === idx;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all text-center focus:outline-none ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#146CFF]/30 to-[#0D1D36] border-[#20D9FF] shadow-lg shadow-[#146CFF]/20 scale-105'
                        : 'bg-[#0D1D36]/60 border-white/10 hover:border-white/20 text-[#94A3B8]'
                    }`}
                  >
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                        isSelected ? 'bg-[#20D9FF] text-[#07152B]' : 'bg-white/10 text-[#94A3B8]'
                      }`}
                    >
                      Step {s.step}
                    </span>
                    <IconC className={`w-5 h-5 ${isSelected ? 'text-[#20D9FF]' : 'text-[#94A3B8]'}`} />
                    <span className="text-xs font-semibold text-[#F8FAFC] line-clamp-1">{s.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Step Showcase Card */}
            <GlassCard className="p-8 sm:p-12 border-[#20D9FF]/30 bg-[#0D1D36]/90 shadow-2xl relative overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                {/* Left detail */}
                <div className="lg:col-span-6 flex flex-col gap-6">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl font-extrabold font-mono text-[#20D9FF]">
                      {currentStepData.step}
                    </span>
                    <Badge variant="cyan" className="text-xs font-bold uppercase">
                      {currentStepData.badge}
                    </Badge>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
                    {currentStepData.title}
                  </h2>

                  <p className="text-sm font-semibold text-[#20D9FF] uppercase tracking-wider">
                    {currentStepData.subtitle}
                  </p>

                  <p className="text-base text-[#94A3B8] leading-relaxed">
                    {currentStepData.description}
                  </p>

                  <div className="space-y-3 pt-2">
                    {currentStepData.details.map((d) => (
                      <div key={d} className="flex items-start gap-3 text-sm text-[#F8FAFC]">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 flex items-center gap-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setActiveStep((prev) => (prev > 0 ? prev - 1 : workflowSteps.length - 1))}
                    >
                      ← Previous Step
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setActiveStep((prev) => (prev < workflowSteps.length - 1 ? prev + 1 : 0))}
                    >
                      Next Step →
                    </Button>
                  </div>
                </div>

                {/* Right Code / Telemetry Card */}
                <div className="lg:col-span-6">
                  <div className="rounded-2xl border border-white/10 bg-[#07152B] p-6 shadow-2xl flex flex-col gap-4 font-mono text-xs">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3 text-[11px] text-[#94A3B8]">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                        <span className="w-3 h-3 rounded-full bg-amber-500/80" />
                        <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                        <span className="ml-2 font-sans font-semibold text-[#F8FAFC]">
                          Pipeline Execution Snippet
                        </span>
                      </div>
                      <span className="text-[#20D9FF]">Step {currentStepData.step}/06</span>
                    </div>

                    <pre className="text-emerald-400 overflow-x-auto p-2 leading-relaxed whitespace-pre font-mono">
                      <code>{currentStepData.codeSnippet}</code>
                    </pre>

                    <div className="border-t border-white/10 pt-3 flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <span>Latency: ~38ms</span>
                      <span className="text-emerald-400 font-semibold">● Output Verified</span>
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          </Container>
        </section>

        {/* =========================================================
            ARCHITECTURE HIGHLIGHT
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="blue" className="mb-3 text-xs font-bold uppercase">
                System Topology
              </Badge>
              <h2 className="text-3xl font-extrabold text-[#F8FAFC]">
                Flexible Edge & Cloud Deployment
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
              <GlassCard className="p-8 border-white/10 flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#146CFF]/20 to-[#0D1D36] border border-[#20D9FF]/30 flex items-center justify-center text-[#20D9FF]">
                  <Camera className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-[#F8FAFC]">1. Edge Ingestion Layer</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  IP CCTV cameras, gate sensors, and optical scanners connected via local ONVIF/RTSP streams or edge micro-servers.
                </p>
              </GlassCard>

              <GlassCard className="p-8 border-[#20D9FF]/30 bg-[#146CFF]/10 flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#146CFF]/30 border border-[#20D9FF] flex items-center justify-center text-[#20D9FF]">
                  <Cpu className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-[#F8FAFC]">2. AI ANPR Core</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Python YOLO neural network + OCR engine executing sub-45ms plate detection, confidence validation, and tenant matching.
                </p>
              </GlassCard>

              <GlassCard className="p-8 border-white/10 flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#146CFF]/20 to-[#0D1D36] border border-[#20D9FF]/30 flex items-center justify-center text-[#20D9FF]">
                  <Server className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-[#F8FAFC]">3. Enterprise Cloud & Relay</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  PostgreSQL multi-tenant database, real-time WebSocket dashboard, automated billing calculator, and gate barrier relays.
                </p>
              </GlassCard>
            </div>
          </Container>
        </section>

        {/* =========================================================
            BOTTOM CTA
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <GlassCard className="p-8 sm:p-12 border-[#20D9FF]/40 text-center flex flex-col items-center gap-6 shadow-2xl">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">
                Ready to Test the AI ANPR Workflow?
              </h2>
              <p className="text-[#94A3B8] max-w-xl text-base">
                Try the live ANPR scanner simulator with test cars or upload your own vehicle pictures to see real-time recognition in action.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link to="/app/scanner">
                  <Button variant="primary" size="lg" className="shadow-xl shadow-[#146CFF]/30">
                    Open Live ANPR Scanner
                    <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="secondary" size="lg">
                    Book Architecture Consultation
                  </Button>
                </Link>
              </div>
            </GlassCard>
          </Container>
        </section>
      </div>
    </PageLayout>
  );
};

export default HowItWorks;
