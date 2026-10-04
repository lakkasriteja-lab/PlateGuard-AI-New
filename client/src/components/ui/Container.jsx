import React from 'react';

/**
 * Reusable Container component providing max-width bounds and responsive padding.
 */
export const Container = ({
  children,
  className = '',
  size = 'default',
  ...props
}) => {
  const sizes = {
    default: 'max-w-7xl',
    wide: 'max-w-[1400px]',
    narrow: 'max-w-4xl',
  };

  const sizeStyle = sizes[size] || sizes.default;

  return (
    <div
      className={`w-full mx-auto px-4 sm:px-6 lg:px-8 ${sizeStyle} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Container;
