import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  className = '',
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-6xl',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'pg-modal-title' : undefined}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={closeOnBackdrop ? onClose : undefined}
        className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-[1px]"
      />

      <div
        className={`relative w-full ${sizes[size] || sizes.md} bg-white border border-[#E2E6EC] rounded-lg shadow-xl overflow-hidden z-10 flex flex-col max-h-[90vh] text-left ${className}`}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between px-5 py-4 border-b border-[#E2E6EC] bg-[#F8FAFC]">
            <div className="flex flex-col gap-0.5 pr-6">
              {title && (
                <h3 id="pg-modal-title" className="text-base font-semibold text-[#0F172A]">
                  {title}
                </h3>
              )}
              {subtitle && <p className="text-xs text-[#64748B]">{subtitle}</p>}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E6EC]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1 text-sm text-[#0F172A]">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#E2E6EC] bg-[#F8FAFC]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
