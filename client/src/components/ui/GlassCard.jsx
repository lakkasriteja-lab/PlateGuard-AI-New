import React from 'react';

export const Panel = ({ children, className = '', hover = false, ...props }) => {
  return (
    <div
      className={`bg-white border border-[#E2E6EC] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
        hover ? 'transition-colors duration-150 hover:border-[#CBD5E1]' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const GlassCard = Panel;
export default Panel;
