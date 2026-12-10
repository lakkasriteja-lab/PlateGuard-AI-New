import React from 'react';

export const Badge = ({ children, variant = 'neutral', className = '', ...props }) => {
  const variants = {
    primary: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    cyan: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    secondary: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
    success: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
    warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    neutral: 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1]',
    outline: 'bg-white text-[#475569] border-[#CBD5E1]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border tracking-tight select-none ${
        variants[variant] || variants.neutral
      } ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

export default Badge;
