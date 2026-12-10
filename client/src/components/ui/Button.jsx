import React from 'react';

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
  const base =
    'inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer';

  const variants = {
    primary: 'bg-[#0F766E] hover:bg-[#0D5C56] text-white border border-[#0F766E] shadow-xs',
    secondary: 'bg-white hover:bg-[#F8FAFC] text-[#0F172A] border border-[#CBD5E1] shadow-xs',
    outline: 'bg-transparent hover:bg-[#F0FDFA] text-[#0F766E] border border-[#0F766E]/50',
    danger: 'bg-[#B91C1C] hover:bg-[#991B1B] text-white border border-[#B91C1C] shadow-xs',
    ghost: 'bg-transparent hover:bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] border border-transparent',
  };

  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs rounded-md gap-1.5',
    md: 'px-3.5 py-2 text-sm rounded-md gap-2',
    lg: 'px-5 py-2.5 text-sm rounded-lg gap-2 font-semibold',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
