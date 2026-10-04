import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Award,
  Lock,
  Cpu,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Users,
  Globe,
  Database,
  Terminal,
  Activity,
} from 'lucide-react';

import PageLayout from '../components/layout/PageLayout';
import Container from '../components/ui/Container';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import GlassCard from '../components/ui/GlassCard';

export const About = () => {
  const leadership = [
    {
      name: 'Lakka Sriteja',
      role: 'Founder & Lead System Architect',
      focus: 'AI Vision & Distributed Architecture',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
    },
    {
      name: 'Dr. Vikram Malhotra',
      role: 'Head of Computer Vision Research',
      focus: 'YOLO Localization & Neural OCR',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
    },
    {
      name: 'Ananya Sharma',
      role: 'VP of Product & Security Operations',
      focus: 'RBAC Policy & Smart Mobility',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80',
    },
  ];

  const certifications = [
    {
      title: 'ISO/IEC 27001 Certified',
      desc: 'Enterprise-grade Information Security Management and data encryption.',
    },
    {
      title: 'SOC 2 Type II Compliant',
      desc: 'Rigorous controls for security, availability, and privacy confidentiality.',
    },
    {
      title: 'GDPR & DPDP Compliant',
      desc: 'Strict privacy controls with automatic license plate hashing and retention limits.',
    },
    {
      title: 'HSRP & Global ANPR Compliant',
      desc: 'Fully certified for High-Security Registration Plates and international formats.',
    },
  ];

  const milestones = [
    { metric: '99.4%', label: 'OCR Recognition Precision' },
    { metric: '< 45ms', label: 'ANPR Inference Latency' },
    { metric: '100k+', label: 'Daily Vehicle Scans Handled' },
    { metric: '99.95%', label: 'Cloud Uptime SLA' },
  ];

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
                ABOUT PLATEGUARD AI
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC]">
                Empowering the Future of{' '}
                <span className="bg-gradient-to-r from-[#146CFF] via-[#20D9FF] to-[#60A5FA] bg-clip-text text-transparent">
                  Intelligent Smart Mobility
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed">
                PlateGuard AI was built with a singular mission: to eliminate manual gate delays, revenue leakages, and perimeter vulnerabilities through state-of-the-art optical neural recognition.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <Link to="/app/dashboard">
                  <Button variant="primary" size="lg" className="shadow-xl shadow-[#146CFF]/30">
                    Explore the Live Console
                    <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="secondary" size="lg">
                    Contact Corporate Team
                  </Button>
                </Link>
              </div>
            </div>
          </Container>
        </section>

        {/* =========================================================
            BENCHMARK STATS
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {milestones.map((m) => (
                <GlassCard
                  key={m.label}
                  className="p-6 text-center border-white/10 hover:border-[#20D9FF]/40 transition-all duration-300"
                >
                  <div className="text-3xl sm:text-4xl font-extrabold text-[#20D9FF] font-mono mb-2">
                    {m.metric}
                  </div>
                  <p className="text-xs sm:text-sm text-[#94A3B8] font-medium">{m.label}</p>
                </GlassCard>
              ))}
            </div>
          </Container>
        </section>

        {/* =========================================================
            MISSION & VALUES
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
              <div className="flex flex-col gap-6">
                <Badge variant="blue" className="w-fit text-xs font-bold uppercase">
                  Our Mission
                </Badge>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">
                  Transforming Physical Perimeters Into Frictionless Access Points
                </h2>
                <p className="text-[#94A3B8] text-base leading-relaxed">
                  Traditional parking operations and gated communities rely on manual paper logbooks, RFID tags that get lost, and slow physical barrier checks. PlateGuard AI uses computer vision to turn the vehicle license plate itself into a secure, instantaneous cryptographic credential.
                </p>
                <div className="space-y-3">
                  {[
                    'Zero-friction automated barrier entry for authorized staff and residents',
                    'Zero revenue leakage with computerized duration billing and digital receipts',
                    'Real-time perimeter threat mitigation with instant blacklist lockdown alerts',
                    'Complete data privacy and cryptographic tenant isolation',
                  ].map((p) => (
                    <div key={p} className="flex items-start gap-3 text-sm text-[#F8FAFC]">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
              </div>

              <GlassCard className="p-8 sm:p-10 border-[#20D9FF]/30 bg-[#0D1D36]/80 flex flex-col gap-6 shadow-2xl">
                <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                  <Award className="w-6 h-6 text-[#20D9FF]" />
                  <h3 className="text-lg font-bold text-[#F8FAFC]">Security & Compliance Standards</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {certifications.map((c) => (
                    <div key={c.title} className="p-4 rounded-xl bg-white/[0.03] border border-white/5 flex flex-col gap-1">
                      <span className="text-xs font-bold text-[#20D9FF]">{c.title}</span>
                      <span className="text-[11px] text-[#94A3B8] leading-normal">{c.desc}</span>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-[#07152B] border border-white/10 text-xs text-[#94A3B8] leading-relaxed">
                  🛡️ All plate snapshots and logs are encrypted at rest with AES-256 and transmitted exclusively via TLS 1.3.
                </div>
              </GlassCard>
            </div>
          </Container>
        </section>

        {/* =========================================================
            LEADERSHIP
        ========================================================== */}
        <section className="relative">
          <Container size="default">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="cyan" className="mb-3 text-xs font-bold uppercase">
                <Users className="w-3.5 h-3.5" />
                Team & Leadership
              </Badge>
              <h2 className="text-3xl font-extrabold text-[#F8FAFC]">
                Built by Vision & Systems Engineers
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {leadership.map((member) => (
                <GlassCard
                  key={member.name}
                  className="p-6 border-white/10 hover:border-[#20D9FF]/40 transition-all text-center flex flex-col items-center gap-4 group"
                >
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-24 h-24 rounded-full object-cover border-2 border-[#20D9FF]/40 group-hover:scale-105 transition-transform"
                  />
                  <div>
                    <h3 className="text-lg font-bold text-[#F8FAFC]">{member.name}</h3>
                    <p className="text-xs font-semibold text-[#20D9FF] uppercase tracking-wider mt-0.5">
                      {member.role}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-2">{member.focus}</p>
                  </div>
                </GlassCard>
              ))}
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
                Partner with PlateGuard AI Today
              </h2>
              <p className="text-[#94A3B8] max-w-xl text-base">
                Join forward-thinking enterprise organizations automating their vehicle access control and smart parking revenue.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link to="/app/dashboard">
                  <Button variant="primary" size="lg" className="shadow-xl shadow-[#146CFF]/30">
                    Open Live Interactive Console
                    <ArrowRight className="w-4 h-4 text-[#20D9FF]" />
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="secondary" size="lg">
                    Contact Us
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

export default About;
