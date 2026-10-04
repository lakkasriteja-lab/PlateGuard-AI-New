import React from 'react';

/**
 * Reusable PageHeader Component for PlateGuard AI
 * Provides standardized title hierarchy, description, optional badge, and right-aligned action buttons slot.
 */
export const PageHeader = ({
  title,
  description,
  badge,
  actions,
  className = '',
}) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10 ${className}`}>
      <div className="flex flex-col gap-1 text-left">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#F8FAFC] tracking-tight">
            {title}
          </h1>
          {badge && <div>{badge}</div>}
        </div>
        {description && (
          <p className="text-xs sm:text-sm text-[#94A3B8]">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2.5 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
};

export default PageHeader;
