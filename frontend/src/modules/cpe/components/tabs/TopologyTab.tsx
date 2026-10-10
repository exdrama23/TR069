import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  ReactFlow,
  Controls,
  Background,
  Handle,
  Position,
  type Node,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Loader2, Router, AlertTriangle, RefreshCw } from 'lucide-react';
import { api } from '../../../../shared';
import { useCpeDetail } from '../../../cpe/hooks/useCpeData';

interface ConnectedDevice {
  id: string;
  name: string | null;
  ipAddress: string | null;
  connectionType: 'wifi' | 'ethernet' | 'unknown';
  band: '2.4GHz' | '5GHz' | null;
  status: 'online' | 'offline' | 'unknown';
}

interface DeviceNodeData {
  label: string;
  sub: string;
  kind: 'cpe' | 'wifi' | 'ethernet' | 'unknown';
  online: boolean;
  [key: string]: unknown;
}

function DeviceNode({ data }: { data: DeviceNodeData }) {
  const accent =
    data.kind === 'cpe'
      ? 'border-[#c76236]/40'
      : data.kind === 'wifi'
        ? 'border-amber-200'
        : data.kind === 'ethernet'
          ? 'border-emerald-200'
          : 'border-gray-200';
  return (
    <div className={`bg-white border-2 ${accent} rounded-xl px-4 py-2.5 shadow-none min-w-[150px] text-center`}>
      <Handle type="target" position={Position.Top} className="!bg-gray-300 !w-2 !h-2" />
      <p className="text-xs font-bold text-gray-800 truncate max-w-[170px]">{data.label}</p>
      <p className="text-[10px] text-gray-400 font-mono truncate max-w-[170px]">{data.sub}</p>
      <div className="flex items-center justify-center gap-1 mt-1">
        <span className={`w-1.5 h-1.5 rounded-full ${data.online ? 'bg-emerald-500' : 'bg-gray-300'}`} />
        <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
          {data.kind === 'cpe' ? 'Roteador' : data.kind === 'unknown' ? '?' : data.kind === 'wifi' ? 'Wi-Fi' : 'Cabo'}
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-gray-300 !w-2 !h-2" />
    </div>
  );
}

const nodeTypes = { device: DeviceNode };

export default function TopologyTab() {
  const { id } = useParams<{ id: string }>();
  const { data: cpe } = useCpeDetail(id || '');
  const [devices, setDevices] = useState<ConnectedDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDevices = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/cpes/${id}/connected-devices`);
      setDevices(Array.isArray(data) ? data : []);
    } catch {
      setError('Não foi possível carregar a topologia.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const { nodes, edges } = useMemo(() => {
    const cpeName = cpe?.modelName || cpe?.serialNumber || 'Roteador';
    const center: Node = {
      id: 'cpe',
      type: 'device',
      position: { x: 0, y: 0 },
      data: { label: cpeName, sub: cpe?.ipAddress || '', kind: 'cpe', online: cpe?.status === 'Online' },
    };
    const radius = Math.max(200, devices.length * 28);
    const nodeList: Node[] = [center];
    const edgeList: Edge[] = devices.map((d, i) => {
      const angle = (2 * Math.PI * i) / Math.max(devices.length, 1) - Math.PI / 2;
      const kind = d.connectionType === 'wifi' ? 'wifi' : d.connectionType === 'ethernet' ? 'ethernet' : 'unknown';
      nodeList.push({
        id: d.id || `dev-${i}`,
        type: 'device',
        position: { x: radius * Math.cos(angle), y: radius * Math.sin(angle) },
        data: {
          label: d.name || 'Desconhecido',
          sub: d.ipAddress || d.band || '',
          kind,
          online: d.status === 'online',
        },
      });
      return {
        id: `e-cpe-${d.id || i}`,
        source: 'cpe',
        target: d.id || `dev-${i}`,
        label: d.band || (kind === 'ethernet' ? 'LAN' : ''),
        animated: d.status === 'online',
        style: { stroke: d.status === 'online' ? '#10b981' : '#d1d5db', strokeWidth: 1.5 },
        labelStyle: { fontSize: 9, fill: '#9ca3af' },
      };
    });
    return { nodes: nodeList, edges: edgeList };
  }, [devices, cpe]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
        <Loader2 size={40} className="text-[#c76236] animate-spin mb-4" />
        <p className="text-gray-500 font-medium">Montando topologia...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 px-6 text-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mb-4">
          <AlertTriangle size={32} />
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">{error}</h3>
        <button onClick={fetchDevices} className="mt-4 flex items-center gap-2 text-[#c76236] font-bold hover:underline">
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="p-4 md:p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-gray-800">
          <Router size={20} className="text-[#c76236]" />
          <h3 className="font-bold text-base">Topologia da Rede Local</h3>
          <span className="text-xs text-gray-400 font-medium">({devices.length} dispositivos)</span>
        </div>
        <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-wider text-gray-400">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Online</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-300" /> Offline</span>
          <button onClick={fetchDevices} className="flex items-center gap-1 text-[#c76236] hover:underline normal-case tracking-normal text-xs">
            <RefreshCw size={12} /> Atualizar
          </button>
        </div>
      </div>
      {devices.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-gray-500 text-sm font-medium">Nenhum dispositivo conectado para desenhar.</p>
        </div>
      ) : (
        <div style={{ height: 520 }}>
          <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.25 }} proOptions={{ hideAttribution: true }}>
            <Background gap={24} size={1} color="#e5e7eb" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
      )}
    </div>
  );
}
