import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, type = 'info', duration = 4000 }) => {
      const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
      setToasts((prev) => [...prev, { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const success = useCallback((message, title = 'Success') => addToast({ title, message, type: 'success' }), [addToast]);
  const error = useCallback((message, title = 'Error') => addToast({ title, message, type: 'error' }), [addToast]);
  const warning = useCallback((message, title = 'Warning') => addToast({ title, message, type: 'warning' }), [addToast]);
  const info = useCallback((message, title = 'Notice') => addToast({ title, message, type: 'info' }), [addToast]);

  const toastStyles = {
    success: 'bg-white border-[#BBF7D0] text-[#0F172A]',
    error: 'bg-white border-[#FECACA] text-[#0F172A]',
    warning: 'bg-white border-[#FDE68A] text-[#0F172A]',
    info: 'bg-white border-[#CBD5E1] text-[#0F172A]',
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#15803D]" />,
    error: <XCircle className="w-4 h-4 text-[#B91C1C]" />,
    warning: <AlertTriangle className="w-4 h-4 text-[#B45309]" />,
    info: <Info className="w-4 h-4 text-[#0F766E]" />,
  };

  return (
    <ToastContext.Provider value={{ addToast, removeToast, success, error, warning, info }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-lg border shadow-md transition-all duration-150 ${
              toastStyles[toast.type] || toastStyles.info
            }`}
          >
            <div className="mt-0.5 shrink-0">{icons[toast.type] || icons.info}</div>
            <div className="flex-1 min-w-0">
              {toast.title && <h4 className="text-xs font-semibold text-[#0F172A]">{toast.title}</h4>}
              {toast.message && <p className="text-xs text-[#475569] mt-0.5 break-words">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-[#94A3B8] hover:text-[#0F172A] p-0.5 rounded cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};

export default ToastProvider;
