import { useEffect, useState } from 'react';
import { 
  LineChart, 
  CartesianGrid, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Line, 
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { api } from '../../../../shared';

interface HistoryData {
  bucket: string;
  latency: number;
  packet_loss: number;
  rx_signal: number;
}

interface Props {
  serialNumber: string;
}

export default function HistoryTab({ serialNumber }: Props) {
  const [data, setData] = useState<HistoryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/monitoring/history/${serialNumber}?interval=1%20hour`);
        setData(response.data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar dados');
        console.error('Fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    if (serialNumber) {
      fetchData();
    }
  }, [serialNumber]);

  // Loading skeleton
  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-gray-200 p-6 rounded-2xl h-[300px] animate-pulse" />
        ))}
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 p-6 rounded-2xl">
        <p className="text-red-700 font-semibold">Erro ao carregar histórico</p>
        <p className="text-red-600 text-sm mt-2">{error}</p>
      </div>
    );
  }

  // Empty state
  if (!data || data.length === 0) {
    return (
      <div className="bg-gray-50 border border-gray-200 p-6 rounded-2xl text-center">
        <p className="text-gray-600">Nenhum dado histórico disponível</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Latency */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 text-slate-800">Latência (ms)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="bucket" style={{ fontSize: '12px', color: '#94a3b8' }} />
            <YAxis style={{ fontSize: '12px', color: '#94a3b8' }} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
            />
            <Area 
              type="monotone" 
              dataKey="latency" 
              stroke="#3b82f6" 
              fillOpacity={1} 
              fill="url(#colorLatency)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Packet Loss */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 text-slate-800">Perda de Pacotes (%)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="bucket" style={{ fontSize: '12px', color: '#94a3b8' }} />
            <YAxis style={{ fontSize: '12px', color: '#94a3b8' }} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
            />
            <Line 
              type="monotone" 
              dataKey="packet_loss" 
              stroke="#ef4444" 
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* RX Signal */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 text-slate-800">Sinal Óptico (dBm)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="bucket" style={{ fontSize: '12px', color: '#94a3b8' }} />
            <YAxis style={{ fontSize: '12px', color: '#94a3b8' }} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
            />
            <Line 
              type="monotone" 
              dataKey="rx_signal" 
              stroke="#10b981" 
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* All metrics combined */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 text-slate-800">Visão Geral</h3>
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="bucket" style={{ fontSize: '12px', color: '#94a3b8' }} />
            <YAxis yAxisId="left" style={{ fontSize: '12px', color: '#94a3b8' }} />
            <YAxis yAxisId="right" orientation="right" style={{ fontSize: '12px', color: '#94a3b8' }} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
            />
            <Legend />
            <Line 
              yAxisId="left" 
              type="monotone" 
              dataKey="latency" 
              stroke="#3b82f6" 
              name="Latência (ms)"
              strokeWidth={2}
              dot={false}
            />
            <Line 
              yAxisId="right" 
              type="monotone" 
              dataKey="rx_signal" 
              stroke="#10b981" 
              name="Sinal (dBm)"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}



