import React from 'react';
import Badge from './Badge';

/**
 * Reusable SectionHeading component with badge, title highlighting,
 * description text, and customizable alignment.
 */
export const SectionHeading = ({
  badge,
  title,
  highlightedText,
  description,
  align = 'center',
  className = '',
}) => {
  const alignments = {
    center: 'items-center text-center mx-auto',
    left: 'items-start text-left',
  };

  const alignStyle = alignments[align] || alignments.center;

  return (
    <div className={`flex flex-col gap-3 max-w-3xl ${alignStyle} ${className}`}>
      {badge && (
        <div>
          {typeof badge === 'string' ? <Badge variant="cyan">{badge}</Badge> : badge}
        </div>
      )}

      {(title || highlightedText) && (
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-[#F8FAFC]">
          {title}{' '}
          {highlightedText && (
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#146CFF] to-[#20D9FF]">
              {highlightedText}
            </span>
          )}
        </h2>
      )}

      {description && (
        <p className="text-[#94A3B8] text-base md:text-lg font-normal leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
};

export default SectionHeading;
