import React from 'react';

/**
 * Reusable Badge component for status labels, AI indicators, and access flags.
 */
export const Badge = ({
  children,
  variant = 'blue',
  className = '',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full tracking-wide transition-colors duration-150 select-none';

  const variants = {
    blue: 'bg-[#146CFF]/15 text-[#60A5FA] border border-[#146CFF]/40',
    cyan: 'bg-[#20D9FF]/15 text-[#20D9FF] border border-[#20D9FF]/40',
    success: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
    danger: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
    neutral: 'bg-slate-800/80 text-slate-300 border border-slate-700',
  };

  const variantStyle = variants[variant] || variants.blue;

  return (
    <span
      className={`${baseStyles} ${variantStyle} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

export default Badge;
