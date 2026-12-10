import React from 'react';

export const StatusBadge = ({
  status = 'ACTIVE',
  label,
  showDot = true,
  className = '',
  size = 'md',
}) => {
  const normalized = String(status || '').toUpperCase().trim();

  let variant = 'neutral';
  if (
    [
      'ALLOW',
      'WHITELIST',
      'AUTHORIZED',
      'ACTIVE',
      'REGISTERED',
      'ONLINE',
      'INSIDE',
      'ENTRY',
      'AVAILABLE',
      'RESOLVED',
      'DELIVERED',
      'OPERATIONAL',
      'HEALTHY',
    ].includes(normalized)
  ) {
    variant = 'success';
  } else if (
    [
      'DENY',
      'BLACKLIST',
      'WATCHLIST',
      'RESTRICTED',
      'CRITICAL',
      'OFFLINE',
      'OCCUPIED',
      'FAILED',
      'NO_PLATE',
    ].includes(normalized)
  ) {
    variant = 'danger';
  } else if (
    [
      'SUSPENDED',
      'INACTIVE',
      'HIGH',
      'MEDIUM',
      'WARNING',
      'DEGRADED',
      'RESERVED',
      'PENDING',
      'LOGGED',
      'INITIALIZING',
      'NEW',
      'OPEN',
      'ACKNOWLEDGED',
    ].includes(normalized)
  ) {
    variant = 'warning';
  } else if (['VIP', 'EV', 'EMERGENCY', 'ACCESSIBLE', 'EXIT'].includes(normalized)) {
    variant = 'accent';
  }

  const styles = {
    success: {
      container: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
      dot: 'bg-[#16A34A]',
    },
    danger: {
      container: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
      dot: 'bg-[#DC2626]',
    },
    warning: {
      container: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
      dot: 'bg-[#D97706]',
    },
    accent: {
      container: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
      dot: 'bg-[#0F766E]',
    },
    neutral: {
      container: 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1]',
      dot: 'bg-[#64748B]',
    },
  };

  const current = styles[variant] || styles.neutral;
  const sizes = {
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-xs font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded border tracking-tight select-none whitespace-nowrap ${
        sizes[size] || sizes.md
      } ${current.container} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`} />}
      <span>{label || normalized}</span>
    </span>
  );
};

export default StatusBadge;
