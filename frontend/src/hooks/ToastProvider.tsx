import { useCallback, useState } from 'react';
import { CheckCircle, AlertCircle, X, Info } from 'lucide-react';
import { ToastContext, type Toast, type ToastType } from './useToast';
import type { ToastProviderProps } from '../shared/types';

interface ToastItem extends Toast {
  closing?: boolean;
  duration?: number;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    // Inicia a animação de saída colando 'closing: true'
    setToasts((state) => state.map((t) => (t.id === id ? { ...t, closing: true } : t)));
    
    // Remove do DOM após a animação (400ms)
    setTimeout(() => {
      setToasts((state) => state.filter((t) => t.id !== id));
    }, 400);
  }, []);

  const addToast = useCallback((type: ToastType, title: string, message: string, duration = 5000) => {
    const id = Math.random().toString(36).substring(2, 9);
    const toast: ToastItem = { id, type, title, message, duration };
    
    setToasts((state) => [...state, toast]);
    
    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  const getToastStyles = (type: ToastType) => {
    // Estilo Material Design: Fundo limpo, cantos arredondados, ícones coloridos
    const baseStyles = {
      success: {
        bg: 'bg-white dark:bg-zinc-900',
        border: 'border-zinc-100 dark:border-zinc-800',
        icon: 'text-emerald-500',
        title: 'text-zinc-900 dark:text-zinc-100',
        message: 'text-zinc-500 dark:text-zinc-400',
        close: 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800',
        progress: 'bg-emerald-500',
      },
      error: {
        bg: 'bg-white dark:bg-zinc-900',
        border: 'border-zinc-100 dark:border-zinc-800',
        icon: 'text-red-500',
        title: 'text-zinc-900 dark:text-zinc-100',
        message: 'text-zinc-500 dark:text-zinc-400',
        close: 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800',
        progress: 'bg-red-500',
      },
      'error-dark': {
        bg: 'bg-red-950',
        border: 'border-red-900',
        icon: 'text-red-400',
        title: 'text-red-50',
        message: 'text-red-200/80',
        close: 'text-red-400 hover:text-red-100 hover:bg-red-900',
        progress: 'bg-red-500',
      },
      info: {
        bg: 'bg-white dark:bg-zinc-900',
        border: 'border-zinc-100 dark:border-zinc-800',
        icon: 'text-blue-500',
        title: 'text-zinc-900 dark:text-zinc-100',
        message: 'text-zinc-500 dark:text-zinc-400',
        close: 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800',
        progress: 'bg-blue-500',
      },
    };
    return baseStyles[type];
  };

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      
      {/* Estilos injetados para animações personalizadas (Efeito Mola e Progress Bar) */}
      <style>{`
        @keyframes toast-slide-in {
          0% { opacity: 0; transform: translateY(40px) scale(0.9); }
          50% { transform: translateY(-5px) scale(1.02); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes toast-slide-out {
          0% { opacity: 1; transform: scale(1); max-height: 150px; margin-bottom: 0.75rem; }
          100% { opacity: 0; transform: scale(0.9) translateX(10%); max-height: 0; margin-bottom: 0; padding-top: 0; padding-bottom: 0; border-width: 0; overflow: hidden; }
        }
        @keyframes toast-progress {
          0% { width: 100%; }
          100% { width: 0%; }
        }
        .animate-toast-in {
          animation: toast-slide-in 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }
        .animate-toast-out {
          animation: toast-slide-out 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
      `}</style>

      <div className="fixed top-6 right-6 z-[9999] flex flex-col-reverse gap-3 pointer-events-none">
        {toasts.map((toast) => {
          const styles = getToastStyles(toast.type);
          
          return (
            <div
              key={toast.id}
              className={`
                pointer-events-auto relative overflow-hidden
                flex items-start gap-3.5 px-5 py-4
                rounded-2xl border shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.4)]
                min-w-[320px] max-w-[420px]
                will-change-transform transform-gpu
                ${toast.closing ? 'animate-toast-out' : 'animate-toast-in'}
                ${styles.bg} ${styles.border}
              `}
            >
              {/* Icon */}
              <div className={`shrink-0 mt-0.5 ${styles.icon}`}>
                {toast.type === 'success' && <CheckCircle size={24} strokeWidth={2.2} />}
                {(toast.type === 'error' || toast.type === 'error-dark') && <AlertCircle size={24} strokeWidth={2.2} />}
                {toast.type === 'info' && <Info size={24} strokeWidth={2.2} />}
              </div>
              
              {/* Content */}
              <div className="flex-1 min-w-0 pr-6">
                <h4 className={`text-sm font-semibold tracking-tight ${styles.title}`}>
                  {toast.title}
                </h4>
                <p className={`text-[13px] mt-1 leading-relaxed ${styles.message}`}>
                  {toast.message}
                </p>
              </div>
              
              {/* Close Button */}
              <button
                onClick={() => removeToast(toast.id)}
                className={`
                  absolute right-3 top-3 p-1.5
                  rounded-full transition-colors duration-200
                  ${styles.close}
                `}
                aria-label="Close notification"
              >
                <X size={16} strokeWidth={2.5} />
              </button>

              {/* Progress Bar (Estilo Google no rodapé do alerta) */}
              {!toast.closing && (
                <div className="absolute bottom-0 left-0 h-[3px] w-full bg-black/5 dark:bg-white/5">
                  <div 
                    className={`h-full rounded-bl-2xl ${styles.progress}`}
                    style={{ 
                      animation: `toast-progress ${toast.duration || 5000}ms linear forwards` 
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
