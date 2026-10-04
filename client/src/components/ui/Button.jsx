import React from 'react';

/**
 * Reusable Button component for PlateGuard AI
 * Supports primary, secondary, outline, and ghost variants in sm, md, lg sizes.
 */
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  onClick,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#20D9FF] focus:ring-offset-2 focus:ring-offset-[#07152B] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98] select-none';

  const variants = {
    primary: 'bg-[#146CFF] hover:bg-[#0052E0] text-white shadow-lg shadow-[#146CFF]/25 border border-[#20D9FF]/30 hover:border-[#20D9FF]/60',
    secondary: 'bg-[#0D1D36] hover:bg-[#152a4a] text-[#F8FAFC] border border-white/10 hover:border-white/20 shadow-md',
    outline: 'bg-transparent hover:bg-[#146CFF]/10 text-[#20D9FF] border border-[#20D9FF]/50 hover:border-[#20D9FF]',
    ghost: 'bg-transparent hover:bg-white/5 text-[#94A3B8] hover:text-[#F8FAFC]',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-md gap-1.5',
    md: 'px-4 py-2 text-sm rounded-lg gap-2',
    lg: 'px-6 py-3 text-base rounded-xl gap-2.5 font-semibold',
  };

  const variantStyle = variants[variant] || variants.primary;
  const sizeStyle = sizes[size] || sizes.md;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${baseStyles} ${variantStyle} ${sizeStyle} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
