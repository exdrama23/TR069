import { Save, Server, Globe, Database, Shield } from 'lucide-react';

export default function Settings() {
  return (
    <div className="flex flex-col gap-6 md:gap-8 max-w-[1600px]">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-900">Configurações do Sistema</h2>
        <p className="text-slate-500 text-sm">Gerencie as integrações do middleware com sistemas externos (NBI, ERP e Monitoramento).</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-3 text-blue-600 border-b border-slate-100 pb-3">
            <Server size={24} />
            <h3 className="font-bold text-lg text-slate-800">Integração GenieACS (NBI)</h3>
          </div>
          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">URL da API NBI</label>
              <input 
                type="text" 
                defaultValue="http://10.0.0.5:7557"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-mono"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Usuário / Token</label>
              <input 
                type="password" 
                defaultValue="*****************"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-mono"
              />
            </div>
            <div className="bg-blue-50 p-3 rounded-lg flex items-start gap-2">
              <Shield size={16} className="text-blue-600 shrink-0 mt-0.5" />
              <p className="text-xs text-blue-800">
                A porta 7557 fornece acesso root à infraestrutura. Certifique-se de que o IP deste Back-end está na whitelist do GenieACS.
              </p>
            </div>
          </div>
        </div>

        {}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-3 text-emerald-600 border-b border-slate-100 pb-3">
            <Globe size={24} />
            <h3 className="font-bold text-lg text-slate-800">Integração IXC Soft (ERP)</h3>
          </div>
          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">URL do ERP</label>
              <input 
                type="text" 
                defaultValue="https://erp.provedor.com.br/webservice/v1"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm font-mono"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">API Token do IXC</label>
              <input 
                type="password" 
                defaultValue="*****************"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm font-mono"
              />
            </div>
          </div>
        </div>

        {}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-3 text-rose-600 border-b border-slate-100 pb-3">
            <Database size={24} />
            <h3 className="font-bold text-lg text-slate-800">Integração Zabbix Trapper</h3>
          </div>
          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Zabbix Server IP</label>
              <input 
                type="text" 
                defaultValue="10.0.0.100"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-sm font-mono"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Porta</label>
              <input 
                type="text" 
                defaultValue="10051"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-sm font-mono"
              />
            </div>
          </div>
        </div>

        {}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-3 text-amber-600 border-b border-slate-100 pb-3">
            <Database size={24} />
            <h3 className="font-bold text-lg text-slate-800">Configuração Redis / BullMQ</h3>
          </div>
          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Redis Connection URL</label>
              <input 
                type="text" 
                defaultValue="redis://127.0.0.1:6379"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 text-sm font-mono"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Política de Retentativa (Retries)</label>
              <select className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 text-sm">
                <option value="3">3 tentativas (Padrão)</option>
                <option value="5">5 tentativas (Agressivo)</option>
                <option value="10">10 tentativas (Longo Prazo)</option>
              </select>
              <p className="text-[10px] text-slate-400 mt-1">
                Usado pelo serviço de filas caso a CPE esteja offline no momento do comando TR-069.
              </p>
            </div>
          </div>
        </div>

      </div>

      <div className="flex justify-end pt-4 border-t border-slate-200">
        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-bold transition-colors shadow-sm">
          <Save size={20} />
          Salvar Configurações
        </button>
      </div>
    </div>
  );
}

