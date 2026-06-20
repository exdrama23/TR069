import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { useQuery } from '@tanstack/react-query';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../../services/api';
import { Monitor, Wifi, WifiOff, MapPin } from 'lucide-react';

// Corrigir ícones padrão do Leaflet que costumam sumir no build do Vite/React
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface CpeLocation {
  id: string;
  serialNumber: string;
  model: string;
  status: 'Online' | 'Offline';
  lat: number;
  lng: number;
}

const MapPage: React.FC = () => {
  const { data: locations, isLoading, error } = useQuery<CpeLocation[]>({
    queryKey: ['cpe-locations'],
    queryFn: async () => {
      const response = await api.get('/map/cpes');
      return response.data;
    },
    refetchInterval: 30000, // Atualiza a cada 30 segundos
  });

  const getStatusColor = (status: string) => {
    return status === 'Online' ? '#22c55e' : '#ef4444';
  };

  const createCustomIcon = (status: string) => {
    const color = getStatusColor(status);
    return L.divIcon({
      html: `
        <div style="
          background-color: ${color};
          width: 12px;
          height: 12px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 0 4px rgba(0,0,0,0.3);
        "></div>
      `,
      className: 'custom-marker',
      iconSize: [12, 12],
      iconAnchor: [6, 6],
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-100px)] items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-600">
        Erro ao carregar mapa. Verifique a conexão com o servidor.
      </div>
    );
  }

  // Ponto central padrão (São Paulo, como definido no backend simulator)
  const center: [number, number] = [-23.5505, -46.6333];

  return (
    <div className="h-[calc(100vh-100px)] w-full flex flex-col space-y-4">
      <div className="flex items-center justify-between px-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <MapPin className="text-orange-600" /> Localização das CPEs
          </h1>
          <p className="text-slate-500">Visualização geográfica dos dispositivos em tempo real</p>
        </div>
        <div className="flex gap-4 text-sm font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
            <span>Online (${locations?.filter(l => l.status === 'Online').length})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span>Offline (${locations?.filter(l => l.status === 'Offline').length})</span>
          </div>
        </div>
      </div>

      <div className="flex-1 rounded-xl overflow-hidden shadow-lg border border-slate-200 z-0">
        <MapContainer 
          center={center} 
          zoom={13} 
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />
          {locations?.map((loc) => (
            <Marker 
              key={loc.id} 
              position={[loc.lat, loc.lng]}
              icon={createCustomIcon(loc.status)}
            >
              <Popup>
                <div className="p-1">
                  <div className="flex items-center gap-2 mb-2 font-bold border-b pb-1">
                    {loc.status === 'Online' ? <Wifi size={16} className="text-green-600" /> : <WifiOff size={16} className="text-red-600" />}
                    <span>{loc.serialNumber}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p><strong>Modelo:</strong> {loc.model}</p>
                    <p><strong>Status:</strong> 
                      <span className={loc.status === 'Online' ? 'text-green-600 ml-1' : 'text-red-600 ml-1'}>
                        {loc.status}
                      </span>
                    </p>
                    <div className="mt-2 pt-2 border-t flex justify-center">
                      <a 
                        href={`/devices/${loc.id}`}
                        className="bg-orange-600 text-white px-3 py-1 rounded hover:bg-orange-700 transition-colors"
                      >
                        Ver Detalhes
                      </a>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapPage;
