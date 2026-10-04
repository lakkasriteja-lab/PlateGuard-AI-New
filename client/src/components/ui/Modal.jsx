import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Reusable Accessible Modal Dialog for PlateGuard AI
 * Features backdrop blur, keyboard ESC dismissal, size variants, header, body, and action footer.
 */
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
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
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

  const sizeClass = sizes[size] || sizes.md;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'pg-modal-title' : undefined}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      {/* Backdrop */}
      <div
        onClick={closeOnBackdrop ? onClose : undefined}
        className="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity duration-200"
      />

      {/* Modal Card */}
      <div
        className={`relative w-full ${sizeClass} bg-[#0D1D36] border border-[#20D9FF]/30 rounded-2xl shadow-2xl shadow-[#07152B]/90 overflow-hidden z-10 flex flex-col max-h-[90vh] text-left animate-in fade-in zoom-in-95 duration-200 ${className}`}
      >
        {/* Modal Header */}
        {(title || subtitle) && (
          <div className="flex items-start justify-between p-5 border-b border-white/10 bg-[#07152B]/40">
            <div className="flex flex-col gap-0.5 pr-6">
              {title && (
                <h3 id="pg-modal-title" className="text-base font-bold text-[#F8FAFC]">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-[#94A3B8]">{subtitle}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-[#20D9FF]"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 text-sm text-[#F8FAFC]">
          {children}
        </div>

        {/* Modal Footer */}
        {footer && (
          <div className="flex items-center justify-end gap-3 p-4 px-6 border-t border-white/10 bg-[#07152B]/50">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
