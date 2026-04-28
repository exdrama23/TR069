import React from 'react';
import { Construction, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ComingSoon() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 animate-in fade-in duration-500">
      <div className="w-24 h-24 bg-amber-50 rounded-3xl flex items-center justify-center text-amber-500 mb-6 shadow-sm border border-amber-100">
        <Construction size={48} />
      </div>
      <h1 className="text-3xl font-bold text-slate-900 mb-2">Página em Desenvolvimento</h1>
      <p className="text-slate-500 max-w-md mb-8">
        Estamos trabalhando arduamente para trazer esta funcionalidade para você. Fique atento às próximas atualizações!
      </p>
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-900/10"
      >
        <ArrowLeft size={18} />
        Voltar para a página anterior
      </button>
    </div>
  );
}
