import React from 'react';

export const PageHeader = ({ title, description, badge, breadcrumbs, actions, className = '' }) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E6EC] ${className}`}>
      <div className="flex flex-col gap-1 text-left">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb}>
                {idx > 0 && <span>/</span>}
                <span className={idx === breadcrumbs.length - 1 ? 'text-[#334155] font-medium' : ''}>
                  {crumb}
                </span>
              </React.Fragment>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl font-semibold text-[#0F172A] tracking-tight">{title}</h1>
          {badge && <div>{badge}</div>}
        </div>
        {description && <p className="text-xs sm:text-sm text-[#64748B]">{description}</p>}
      </div>

      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
};

export default PageHeader;
