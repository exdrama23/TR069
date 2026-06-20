import {  
  FileCode2, 
  Boxes, 
  Plus, 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlobalButton, GlobalSubTitle, GlobalTitle } from '../../types/globalStyles';

export default function Services() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      
      

      <main className="max-w-[1600px] mx-auto ">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h1 className={GlobalTitle}>
              Infraestrutura De Serviços TR-069
            </h1>
            <p className={GlobalSubTitle}>
              Projete, implemente e monitore definições de serviço em toda a sua rede de dispositivos com análises em tempo real.
            </p>
          </div>
          <button 
            onClick={() => navigate('/services/Definicao?new=true')}
            className={GlobalButton}
          >
            <Plus size={20} />
            Novo Serviço
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          <div 
            onClick={() => navigate('/services/Definicao')}
            className="group relative bg-white rounded-3xl border border-slate-200 p-8 hover:border-blue-500/50 hover:shadow-2xl hover:shadow-blue-600/5 hover:bg-gray-50 transition-all duration-500 overflow-hidden cursor-pointer"
          >
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 group-hover:scale-110 transition-all duration-500">
              <FileCode2 size={120} className="text-blue-900" />
            </div>
            
            <div className="relative z-10">
              
              <div className="flex items-center gap-1 mb-0">
                <div className="w-14 h-14 bg-linear-to-br  rounded-2xl flex items-center justify-center text-blue-900 shrink-0 group-hover:rotate-3 transition-transform">
                  <FileCode2 size={38} />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Definição De Serviços</h2>
              </div>
              
                <p className="text-slate-500 leading-relaxed mb-5 max-w-md">
                  Projetado para reutilização. Crie modelos usando scripts baseados em lógica e variáveis dinâmicas para padronizar as implantações.
                </p>
              
              
              <div className="flex items-center gap-2 text-blue-900 font-bold mt-4 hover:left-3.5 transition-all cursor-pointer">
                  <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">Configure Templates</span>
              </div>
            </div>
          </div>

          <div 
            onClick={() => navigate('/services/Instancias')}
            className="group relative bg-white rounded-3xl border border-slate-200 p-8 hover:border-fuchsia-500/50 hover:shadow-2xl hover:shadow-fuchsia-600/5 hover:bg-gray-50 transition-all duration-500 overflow-hidden cursor-pointer"
          >
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 group-hover:scale-110 transition-all duration-500">
              <Boxes size={120} className="text-fuchsia-900" />
            </div>

            <div className="relative z-10">

              <div className="flex items-center gap-1 mb-0">
                <div className="w-14 h-14 bg-linear-to-br rounded-2xl flex items-center justify-center text-fuchsia-900 shrink-0 group-hover:-rotate-3 transition-transform">
                  <Boxes size={38} />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Instâncias ativas</h2>
              </div>

                <p className="text-slate-500 leading-relaxed mb-5 max-w-md">
                  Orquestre o provisionamento em tempo real. Monitore o status de integridade e as métricas operacionais de cada dispositivo em toda a rede.
                </p>


              <div className="flex items-center gap-2 text-fuchsia-900 font-bold mt-4 group-hover:gap-4 transition-all cursor-pointer">
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">Deploy Instances</span>
              </div>
            </div>
          </div>

        </div>

      </main>
      
    </div>
  );
}
