import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const VARIANT_STYLES = {
  success: {
    container: 'bg-white border-emerald-200 text-slate-900 shadow-lg shadow-emerald-950/10',
    accent: 'bg-emerald-500',
    iconBg: 'bg-emerald-50 text-emerald-600',
    Icon: CheckCircle2,
  },
  error: {
    container: 'bg-white border-rose-200 text-slate-900 shadow-lg shadow-rose-950/10',
    accent: 'bg-rose-500',
    iconBg: 'bg-rose-50 text-rose-600',
    Icon: AlertCircle,
  },
  warning: {
    container: 'bg-white border-amber-200 text-slate-900 shadow-lg shadow-amber-950/10',
    accent: 'bg-amber-500',
    iconBg: 'bg-amber-50 text-amber-600',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-white border-sky-200 text-slate-900 shadow-lg shadow-sky-950/10',
    accent: 'bg-sky-500',
    iconBg: 'bg-sky-50 text-sky-600',
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const dismissToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type, message, options = {}) => {
      if (!message) return null;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const duration = options.duration ?? (type === 'error' ? 6000 : 4200);

      setToasts((prev) => {
        const next = [...prev, { id, type, message, title: options.title || null }];
        return next.slice(-4);
      });

      if (duration > 0) {
        timersRef.current[id] = setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
      return id;
    },
    [dismissToast]
  );

  const toast = useMemo(
    () => ({
      success: (msg, opts) => pushToast('success', msg, opts),
      error: (msg, opts) => pushToast('error', msg, opts),
      warning: (msg, opts) => pushToast('warning', msg, opts),
      info: (msg, opts) => pushToast('info', msg, opts),
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider value={{ toast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((item) => {
          const style = VARIANT_STYLES[item.type] || VARIANT_STYLES.info;
          const IconComponent = style.Icon;
          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border p-3.5 pr-9 flex items-start gap-3 transition-all duration-200 animate-in fade-in slide-in-from-bottom-2 ${style.container}`}
            >
              <span className={`absolute inset-y-0 left-0 w-1 ${style.accent}`} />
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg}`}>
                <IconComponent size={17} />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                {item.title && (
                  <p className="text-xs font-extrabold text-slate-900 leading-tight mb-0.5">{item.title}</p>
                )}
                <p className="text-xs font-semibold text-slate-700 leading-snug break-words">{item.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Fechar notificação"
                className="absolute top-2.5 right-2.5 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: {
        success: () => {},
        error: () => {},
        warning: () => {},
        info: () => {},
      },
      dismissToast: () => {},
    };
  }
  return ctx;
}
