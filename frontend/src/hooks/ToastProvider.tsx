import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import { CheckCircle, AlertCircle, X, Info } from 'lucide-react';
import { ToastContext, type Toast, type ToastType } from './useToast';

interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((state) => state.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback((type: ToastType, title: string, message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    const toast = { id, type, title, message };

    setToasts((state) => [...state, toast]);

    
    setTimeout(() => {
      removeToast(id);
    }, 5000);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}

      <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={
              `
              pointer-events-auto flex gap-3 p-4 rounded-xl shadow-2xl border min-w-[300px] max-w-[400px]
              animate-in slide-in-from-right-full duration-300
              ${toast.type === 'success' ? 'bg-emerald-50 border-emerald-100' : ''}
              ${toast.type === 'error' ? 'bg-rose-50 border-rose-100' : ''}
              ${toast.type === 'info' ? 'bg-blue-50 border-blue-100' : ''}
            `
            }
          >
            <div
              className={`shrink-0 ${
                toast.type === 'success'
                  ? 'text-emerald-500'
                  : toast.type === 'error'
                    ? 'text-rose-500'
                    : 'text-blue-500'
              }`}
            >
              {toast.type === 'success' && <CheckCircle size={20} />}
              {toast.type === 'error' && <AlertCircle size={20} />}
              {toast.type === 'info' && <Info size={20} />}
            </div>

            <div className="flex-1">
              <h4
                className={`text-sm font-bold ${
                  toast.type === 'success'
                    ? 'text-emerald-900'
                    : toast.type === 'error'
                      ? 'text-rose-900'
                      : 'text-blue-900'
                }`}
              >
                {toast.title}
              </h4>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  toast.type === 'success'
                    ? 'text-emerald-700'
                    : toast.type === 'error'
                      ? 'text-rose-700'
                      : 'text-blue-700'
                }`}
              >
                {toast.message}
              </p>
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 self-start"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}