import { 
  Router as RouterIcon, 
  WifiOff as WifiOffIcon, 
  Activity as ActivityIcon, 
  AlertTriangle as AlertTriangleIcon, 
  ShieldCheck as ShieldCheckIcon, 
  Zap as ZapIcon, 
  Server as ServerIcon, 
  Database as DatabaseIcon, 
  History as HistoryIcon,
  CheckCircle as CheckCircleIcon,
  ArrowRight as ArrowRightIcon,
  ListTodo as ListTodoIcon
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMemo, useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import type { ICpe } from '../../types/cpe.types';
import { CardSkeleton } from '../../components/common/Skeleton';
import api from '../../services/api';


// 1. Componente para os Cards Superiores (Flat Design, bordas finas)
const StatCard = ({ title, value, icon }: { title: string, value: string | number, icon: React.ReactNode }) => (
  <div className="bg-white border border-neutral-200 rounded-2xl p-5 hover:bg-neutral-50 transition-colors duration-200 flex flex-col justify-between h-28 cursor-pointer">
    <div className="flex justify-between items-start">
      <h3 className="text-xs font-medium text-neutral-500">{title}</h3>
      <div aria-hidden="true" className="text-neutral-700">{icon}</div>
    </div>
    <div>
      {/* Fonte maior e mais limpa, preto absoluto do YT (#0f0f0f) */}
      <p className="text-3xl font-semibold text-[#0f0f0f]">{value}</p>
    </div>
  </div>
);

// 2. Componente de Layout para encapsular os Gráficos
const ChartWrapper = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <div className="bg-white border border-neutral-200 rounded-2xl p-6 flex flex-col relative">
    <h2 className="text-base font-semibold text-[#0f0f0f] mb-6">{title}</h2>
    <div className="flex-1 flex flex-col items-center justify-center w-full">
      {children}
    </div>
  </div>
);

// 3. Estilo global Escuro para os Tooltips (Padrão YouTube Analytics)
const youtubeTooltipStyle = {
  backgroundColor: '#282828', // Fundo escuro
  borderRadius: '8px',
  border: 'none',
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
  fontSize: '12px',
  fontWeight: '500',
  color: '#ffffff', // Texto branco
  padding: '8px 12px'
};


export default function Dashboard() {
  const [cpes, setCpes] = useState<ICpe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCpes = async () => {
      try {
        const { data } = await api.get('/cpes');
        setCpes(data);
      } catch (err: any) {
        console.error('Falha ao sincronizar dados:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCpes();
  }, []);

  const stats = useMemo(() => {
    const online = cpes.filter(c => c.status === 'Online').length;
    const offline = cpes.filter(c => c.status === 'Offline').length;
    const signalAlerts = cpes.filter(c => c.status === 'Online' && (c.opticalSignal || 0) <= -27).length;
    
    return [
      { title: 'Offline', value: offline, icon: <WifiOffIcon size={22} className="text-[#cc0000]" /> }, // Vermelho YouTube
      { title: 'Online', value: online, icon: <ActivityIcon size={22} className="text-[#0f9d58]" /> },  // Verde Google
      { title: 'Dispositivos', value: cpes.length, icon: <RouterIcon size={22} /> },
      { title: 'Alertas Ativos', value: signalAlerts, icon: <AlertTriangleIcon size={22} className="text-[#e5a000]" /> },
      { title: 'Latência', value: '14ms', icon: <ZapIcon size={22} /> },
    ];
  }, [cpes]);

  const distributionData = useMemo(() => {
    return [
      { name: 'Online', value: cpes.filter(c => c.status === 'Online').length, color: '#0f9d58' },
      { name: 'Offline', value: cpes.filter(c => c.status === 'Offline').length, color: '#cc0000' }
    ];
  }, [cpes]);

  const modelData = useMemo(() => {
    const models: Record<string, number> = {};
    cpes.forEach(c => {
      const model = c.modelName || 'Desconhecido';
      models[model] = (models[model] || 0) + 1;
    });
    // Paleta de cores sólida
    const colors = ['#065fd4', '#0f9d58', '#fbbc04', '#ea4335', '#607d8b'];
    return Object.entries(models).map(([name, value], i) => ({
      name, value, color: colors[i % colors.length]
    })).slice(0, 5);
  }, [cpes]);

  const firmwareData = useMemo(() => [
    { name: 'v1.0.4', value: 120 },
    { name: 'v1.2.0', value: 85 },
    { name: 'v1.1.5', value: 45 },
    { name: 'Outros', value: 20 },
  ], []);

  const integrations = [
    { name: 'GenieACS', status: 'Conectado', Icon: ServerIcon, color: 'text-[#0f9d58]', bg: 'bg-green-50' },
    { name: 'IXC Soft', status: 'Conectado', Icon: DatabaseIcon, color: 'text-[#0f9d58]', bg: 'bg-green-50' },
    { name: 'Zabbix', status: 'Desconectado', Icon: ActivityIcon, color: 'text-[#cc0000]', bg: 'bg-red-50' },
  ];

  const recentAudit = [
    { action: 'Alteração Wi-Fi', target: 'ZTEGC123456', time: 'Há 2 min', user: 'admin' },
    { action: 'Reboot Remoto', target: 'HWTC9876543', time: 'Há 15 min', user: 'system' },
    { action: 'Atualização FW', target: 'ZTEGC998877', time: 'Há 1 h', user: 'admin' },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {[1, 2, 3, 4, 5].map(i => <CardSkeleton key={i} />)}
      </div>
    );
  }

  return (
    // Fundo geral assumido como cinza muito claro pelo sistema (ex: bg-[#f8f8f8])
    <div className="space-y-6 font-sans text-[#0f0f0f] animate-in fade-in duration-300">
      
      {/* LINHA 1: Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} title={stat.title} value={stat.value} icon={stat.icon} />
        ))}
      </div>

      {/* LINHA 2: Integrações */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-neutral-100 rounded-full" aria-hidden="true">
            <ShieldCheckIcon className="text-neutral-700" size={18} />
          </div>
          <h2 className="text-sm font-semibold">Integrações de Sistema</h2>
        </div>
        <div className="flex gap-4">
          {integrations.map(int => (
            <div key={int.name} className="flex items-center gap-2 border border-neutral-200 px-3 py-1.5 rounded-full hover:bg-neutral-50 transition-colors cursor-pointer">
              <div aria-hidden="true">
                <int.Icon size={14} className={int.color} />
              </div>
              <span className="text-xs font-medium text-neutral-600">{int.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* LINHA 3: Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        <ChartWrapper title="Status da Rede">
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Tooltip contentStyle={youtubeTooltipStyle} itemStyle={{ color: '#fff' }} />
              <Pie data={distributionData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} stroke="#ffffff" strokeWidth={2} dataKey="value">
                {distributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-6 flex gap-4">
            {distributionData.map(item => (
              <div key={item.name} className="flex items-center text-xs text-neutral-600 font-medium">
                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }} aria-hidden="true"></span>
                {item.name}
              </div>
            ))}
          </div>
        </ChartWrapper>

        <ChartWrapper title="Modelos de Equipamento">
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Tooltip contentStyle={youtubeTooltipStyle} itemStyle={{ color: '#fff' }} />
              <Pie data={modelData} cx="50%" cy="50%" innerRadius={0} outerRadius={70} stroke="#ffffff" strokeWidth={2} dataKey="value">
                {modelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2">
            {modelData.map(item => (
              <div key={item.name} className="flex items-center text-xs text-neutral-600 font-medium">
                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: item.color }} aria-hidden="true"></span>
                {item.name}
              </div>
            ))}
          </div>
        </ChartWrapper>

        <ChartWrapper title="Versões de Firmware">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={firmwareData} layout="vertical" margin={{ left: -20, right: 10, top: 0 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#606060' }} />
              <Tooltip cursor={{ fill: '#f2f2f2' }} contentStyle={youtubeTooltipStyle} itemStyle={{ color: '#fff' }} />
              {/* Barras azuis sólidas (YouTube links) com leve arredondamento */}
              <Bar dataKey="value" fill="#065fd4" radius={[0, 4, 4, 0]} barSize={24}>
                {firmwareData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#065fd4' : '#aebcd5'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartWrapper>

      </div>

      {/* LINHA 4: Alertas e Auditoria */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* Sinais Críticos */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 h-full">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-[#0f0f0f]">Sinais Críticos</h2>
            {/* Azul utilitário do YouTube */}
            <Link to="/devices" className="text-sm font-medium text-[#065fd4] hover:text-[#0056b3] transition-colors rounded-full px-3 py-1.5 hover:bg-[#e5f0fa]">
              VER TODOS
            </Link>
          </div>
          
          <div className="space-y-2">
            {cpes.filter(c => (c.opticalSignal || 0) <= -25).slice(0, 4).map((cpe) => (
              <div key={cpe.id} className="flex items-center justify-between py-3 border-b border-neutral-100 last:border-0 group cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-50 rounded-full text-[#cc0000]">
                    <AlertTriangleIcon size={16} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-[#0f0f0f] group-hover:text-[#065fd4] transition-colors">{cpe.serialNumber}</span>
                    <span className="text-xs text-neutral-500">{cpe.pppoeUser}</span>
                  </div>
                </div>
                <div>
                  <span className="text-sm font-medium text-[#cc0000]">{cpe.opticalSignal} dBm</span>
                </div>
              </div>
            ))}
            {cpes.filter(c => (c.opticalSignal || 0) <= -25).length === 0 && (
              <div className="py-12 flex flex-col items-center justify-center">
                <CheckCircleIcon size={32} className="text-neutral-300 mb-3" aria-hidden="true" />
                <p className="text-neutral-500 text-sm font-medium">Nenhum sinal crítico detectado</p>
              </div>
            )}
          </div>
        </div>

        {/* Auditoria */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 h-full">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-[#0f0f0f]">Registro de Atividades</h2>
            <Link to="/audit" className="text-sm font-medium text-[#065fd4] hover:text-[#0056b3] transition-colors rounded-full px-3 py-1.5 hover:bg-[#e5f0fa]">
              VER HISTÓRICO
            </Link>
          </div>
          
          <div className="space-y-2">
            {recentAudit.map((log, i) => (
              <div key={i} className="flex items-center justify-between py-3 border-b border-neutral-100 last:border-0 hover:bg-neutral-50 px-2 -mx-2 rounded-lg transition-colors cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-[#0f0f0f]">{log.action}</span>
                    <span className="text-xs text-neutral-500">{log.target} • {log.time}</span>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end">
                  {/* Tag arredondada estilo YouTube */}
                  <span className="text-xs bg-neutral-100 text-neutral-700 px-3 py-1 rounded-full font-medium">{log.user}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}