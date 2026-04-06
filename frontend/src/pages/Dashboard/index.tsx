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
      { title: 'Dispositivos offline', value: offline, icon: <WifiOffIcon size={18} className="text-red-500" /> },
      { title: 'Dispositivos online', value: online, icon: <ActivityIcon size={18} className="text-emerald-500" /> },
      { title: 'Total de dispositivos', value: cpes.length, icon: <RouterIcon size={18} className="text-blue-500" /> },
      { title: 'Alertas ativos', value: signalAlerts, icon: <AlertTriangleIcon size={18} className="text-amber-500" /> },
      { title: 'Latência média', value: '14ms', icon: <ZapIcon size={18} className="text-purple-500" /> },
    ];
  }, [cpes]);

  const distributionData = useMemo(() => {
    const online = cpes.filter(c => c.status === 'Online').length;
    const offline = cpes.filter(c => c.status === 'Offline').length;
    return [
      { name: 'Online', value: online, color: '#10b981' },
      { name: 'Offline', value: offline, color: '#ef4444' }
    ];
  }, [cpes]);

  const modelData = useMemo(() => {
    const models: Record<string, number> = {};
    cpes.forEach(c => {
      const model = c.modelName || 'Desconhecido';
      models[model] = (models[model] || 0) + 1;
    });
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e'];
    return Object.entries(models).map(([name, value], i) => ({
      name,
      value,
      color: colors[i % colors.length]
    })).slice(0, 5);
  }, [cpes]);

  const firmwareData = useMemo(() => {
    return [
      { name: 'v1.0.4', value: 120 },
      { name: 'v1.2.0', value: 85 },
      { name: 'v1.1.5', value: 45 },
      { name: 'Outros', value: 20 },
    ];
  }, []);

  const integrations = [
    { name: 'GenieACS', status: 'Online', Icon: ServerIcon, color: 'text-emerald-500' },
    { name: 'IXC Soft', status: 'Online', Icon: DatabaseIcon, color: 'text-emerald-500' },
    { name: 'Zabbix', status: 'Offline', Icon: ActivityIcon, color: 'text-red-500' },
  ];

  const recentAudit = [
    { action: 'Alt. Wi-Fi', target: 'ZTEGC123456', time: 'Há 2 min', user: 'admin' },
    { action: 'Reboot', target: 'HWTC9876543', time: 'Há 15 min', user: 'system' },
    { action: 'Firmware Up.', target: 'ZTEGC998877', time: 'Há 1 h', user: 'admin' },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map(i => <CardSkeleton key={i} />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <div key={stat.title} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between h-25">
            <div className="flex justify-between items-start">
              <h3 className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">{stat.title}</h3>
              {stat.icon}
            </div>
            <div>
              <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="text-blue-600" size={20} />
          <h2 className="text-sm font-semibold text-slate-800 tracking-tight">Status das integrações</h2>
        </div>
        <div className="flex gap-6">
          {integrations.map(int => (
            <div key={int.name} className="flex items-center gap-2">
              <div className={`p-1.5 bg-gray-50 rounded-lg ${int.color}`}>
                <int.Icon size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{int.name}</span>
                <span className={`text-xs font-semibold ${int.color}`}>{int.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-6 h-95 flex flex-col relative shadow-sm hover:shadow-md transition-shadow">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 tracking-tight">Status da rede</h2>
          <div className="flex-1 flex items-center justify-center">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  stroke="#ffffff"
                  strokeWidth={3}
                  dataKey="value"
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex flex-col space-y-2">
            {distributionData.map(item => (
              <div key={item.name} className="flex items-center text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: item.color }}></span>
                {item.name}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 h-95 flex flex-col relative shadow-sm hover:shadow-md transition-shadow">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 tracking-tight">Modelos de CPE</h2>
          <div className="flex-1 flex items-center justify-center">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={modelData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  stroke="#ffffff"
                  strokeWidth={3}
                  dataKey="value"
                >
                  {modelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex flex-col space-y-2">
            {modelData.map(item => (
              <div key={item.name} className="flex items-center text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: item.color }}></span>
                {item.name}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 h-95 flex flex-col relative shadow-sm hover:shadow-md transition-shadow">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 tracking-tight">Distribuição de firmware</h2>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={firmwareData} layout="vertical" margin={{ left: -20, right: 20 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm h-full">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <AlertTriangleIcon className="text-amber-500" size={18} />
              <h2 className="text-lg font-semibold text-slate-800 tracking-tight">Sinais críticos</h2>
            </div>
            <Link to="/devices" className="text-[10px] font-bold text-blue-600 hover:underline uppercase tracking-widest flex items-center gap-1">
              Ver todos <ArrowRightIcon size={14} />
            </Link>
          </div>
          <div className="space-y-3">
            {cpes.filter(c => (c.opticalSignal || 0) <= -25).slice(0, 4).map((cpe) => (
              <div key={cpe.id} className="flex items-center justify-between p-3 rounded-lg border border-red-50 bg-red-50/30">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-900">{cpe.serialNumber}</span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase">{cpe.pppoeUser}</span>
                </div>
                <span className="text-xs font-semibold text-red-600">{cpe.opticalSignal} dBm</span>
              </div>
            ))}
            {cpes.filter(c => (c.opticalSignal || 0) <= -25).length === 0 && (
              <div className="py-8 text-center">
                <CheckCircleIcon size={24} className="mx-auto text-emerald-500 mb-2" />
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Níveis estáveis</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm h-full">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <ListTodoIcon className="text-blue-500" size={18} />
              <h2 className="text-lg font-semibold text-slate-800 tracking-tight">Auditoria recente</h2>
            </div>
            <Link to="/audit" className="text-[10px] font-bold text-blue-600 hover:underline uppercase tracking-widest flex items-center gap-1">
              Registro completo <ArrowRightIcon size={14} />
            </Link>
          </div>
          <div className="space-y-3">
            {recentAudit.map((log, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center">
                    <HistoryIcon size={14} className="text-slate-400" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-slate-900">{log.action}</span>
                    <span className="text-[9px] text-slate-500 font-medium">{log.target}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 block">{log.time}</span>
                  <span className="text-[9px] text-blue-600 font-bold uppercase">{log.user}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
