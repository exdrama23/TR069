import { AlertTriangle, Loader2 } from 'lucide-react';
import type { DeleteModalProps } from '../../types/global';

export function DeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Excluir?',
  message = 'Esta ação não pode ser desfeita. O item será removido permanentemente do banco de dados.',
  isDeleting = false,
}: DeleteModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
        <div className="p-8 text-center space-y-6">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500 shadow-inner">
            {isDeleting ? (
              <Loader2 size={40} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <AlertTriangle size={40} strokeWidth={1.5} />
            )}
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
            <p className="text-slate-500 text-sm leading-relaxed px-4">{message}</p>
          </div>
        </div>
        <div className="flex border-t border-slate-100">
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1 px-6 py-5 text-sm font-bold text-slate-400 hover:bg-slate-50 transition-colors uppercase tracking-widest disabled:opacity-50 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 px-6 py-5 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors border-l border-slate-100 uppercase tracking-widest disabled:opacity-50 cursor-pointer"
          >
            {isDeleting ? 'Excluindo...' : 'Confirmar Exclusão'}
          </button>
        </div>
      </div>
    </div>
  );
}

