import React from 'react';
import { motion } from 'framer-motion';

/**
 * AnimatedBackground Component
 * Renders a subtle, high-performance dark navy background with ambient cyan/blue glows,
 * a technical road-grid pattern, low-opacity particles, and route lines.
 */
export const AnimatedBackground = () => {
  // Static particle positions to prevent re-render shifts
  const particles = [
    { id: 1, top: '15%', left: '20%', size: 4, duration: 18, delay: 0 },
    { id: 2, top: '35%', left: '75%', size: 3, duration: 22, delay: 2 },
    { id: 3, top: '65%', left: '15%', size: 5, duration: 25, delay: 1 },
    { id: 4, top: '80%', left: '60%', size: 3, duration: 20, delay: 4 },
    { id: 5, top: '25%', left: '85%', size: 4, duration: 16, delay: 3 },
    { id: 6, top: '50%', left: '45%', size: 2, duration: 24, delay: 5 },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#07152B]">
      {/* Ambient Gradient Glows */}
      <motion.div
        animate={{
          scale: [1, 1.15, 1],
          opacity: [0.35, 0.5, 0.35],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-[#146CFF]/20 blur-[130px]"
      />

      <motion.div
        animate={{
          scale: [1.1, 1, 1.1],
          opacity: [0.25, 0.4, 0.25],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-1/3 -right-40 w-[550px] h-[550px] rounded-full bg-[#20D9FF]/15 blur-[140px]"
      />

      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.2, 0.35, 0.2],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute -bottom-40 left-1/3 w-[650px] h-[650px] rounded-full bg-[#146CFF]/15 blur-[150px]"
      />

      {/* Technical Road-Grid Pattern */}
      <div 
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: `
            linear-gradient(to right, #20D9FF 1px, transparent 1px),
            linear-gradient(to bottom, #20D9FF 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
        }}
      />

      {/* Vehicle Route Light Streaks (Faint glowing lines) */}
      <svg className="absolute inset-0 w-full h-full opacity-20">
        <defs>
          <linearGradient id="routeGradient1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#146CFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#20D9FF" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#146CFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M -100 200 Q 400 300 900 100 T 1800 400"
          fill="none"
          stroke="url(#routeGradient1)"
          strokeWidth="1.5"
          strokeDasharray="8 12"
        />
        <path
          d="M 100 800 Q 600 500 1200 700 T 2000 500"
          fill="none"
          stroke="url(#routeGradient1)"
          strokeWidth="1.5"
          strokeDasharray="6 14"
        />
      </svg>

      {/* Floating Ambient Particles */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-[#20D9FF]"
          style={{
            top: p.top,
            left: p.left,
            width: p.size,
            height: p.size,
            boxShadow: '0 0 10px #20D9FF',
          }}
          animate={{
            y: [-15, 15, -15],
            opacity: [0.2, 0.7, 0.2],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};

export default AnimatedBackground;
