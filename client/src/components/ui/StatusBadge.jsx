import React from 'react';

/**
 * Reusable Semantic Status Badge for PlateGuard AI
 * Maps vehicle classification, authorization, and system states to clear semantic colors.
 */
export const StatusBadge = ({
  status = 'WHITELIST',
  label,
  showDot = true,
  className = '',
  size = 'md',
}) => {
  const normalized = String(status || '').toUpperCase().trim();

  // Determine semantic category
  let variant = 'neutral';
  let defaultLabel = normalized;

  if (['WHITELIST', 'AUTHORIZED', 'GRANTED', 'ACTIVE', 'PAID', 'VACANT', 'SUCCESS', 'INSIDE', 'ENTRY', 'ONLINE'].includes(normalized)) {
    variant = 'success';
  } else if (['BLACKLIST', 'DENIED', 'BLOCKED', 'FLAGGED', 'SUSPENDED', 'DANGER', 'OCCUPIED', 'OFFLINE'].includes(normalized)) {
    variant = 'danger';
  } else if (['VISITOR', 'PENDING', 'WARNING', 'MAINTENANCE', 'UNREGISTERED', 'UNKNOWN', 'DEGRADED', 'STARTING'].includes(normalized)) {
    variant = 'warning';
  } else if (['VIP', 'PRIORITY', 'RESERVED', 'EV', 'EXIT'].includes(normalized)) {
    variant = 'vip';
  } else if (['OUTSIDE', 'STOPPED', 'DISABLED'].includes(normalized)) {
    variant = 'neutral';
  }

  const styles = {
    success: {
      container: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      dot: 'bg-emerald-400',
    },
    danger: {
      container: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
      dot: 'bg-rose-400 animate-pulse',
    },
    warning: {
      container: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      dot: 'bg-amber-400',
    },
    vip: {
      container: 'bg-[#20D9FF]/15 text-[#20D9FF] border-[#20D9FF]/30',
      dot: 'bg-[#20D9FF]',
    },
    neutral: {
      container: 'bg-slate-800 text-slate-300 border-slate-700',
      dot: 'bg-slate-400',
    },
  };

  const currentStyle = styles[variant] || styles.neutral;

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border tracking-wide select-none ${sizeStyles[size] || sizeStyles.md} ${currentStyle.container} ${className}`}
    >
      {showDot && (
        <span className={`w-1.5 h-1.5 rounded-full ${currentStyle.dot}`} />
      )}
      <span>{label || defaultLabel}</span>
    </span>
  );
};

export default StatusBadge;
