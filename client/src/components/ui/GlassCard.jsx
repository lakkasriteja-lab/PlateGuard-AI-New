import React from 'react';

/**
 * Reusable GlassCard component featuring dark glassmorphism styling,
 * subtle transparency, backdrop blur, and optional hover effects.
 */
export const GlassCard = ({
  children,
  className = '',
  hover = false,
  ...props
}) => {
  const baseStyles = 'bg-[#0D1D36]/80 backdrop-blur-md border border-white/10 shadow-xl rounded-2xl p-6 relative overflow-hidden';
  const hoverStyles = hover ? 'transition-all duration-300 hover:-translate-y-1 hover:border-[#20D9FF]/40 hover:shadow-2xl hover:shadow-[#146CFF]/10' : '';

  return (
    <div
      className={`${baseStyles} ${hoverStyles} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default GlassCard;
