import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Loader2,
  MapPin,
  Globe,
  RefreshCw,
  AlertTriangle,
  Info,
  Target,
  Navigation
} from 'lucide-react';
import { api } from '../../../../shared';

interface DeviceLocation {
  serialNumber: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  state: string;
  ipAddress: string;
  source: string;
}

export default function LocationTab() {
  const { id } = useParams<{ id: string }>();
  const [location, setLocation] = useState<DeviceLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLocation = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/cpes/${id}/location`);
      setLocation(data);
    } catch (err) {
      console.error('Erro ao buscar localização:', err);
      setError('Não foi possível carregar a localização do dispositivo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocation();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
        <Loader2 size={40} className="text-[#c76236] animate-spin mb-4" />
        <p className="text-gray-500 font-medium">Obtendo localização do dispositivo...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] px-6 text-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mb-4">
          <AlertTriangle size={32} />
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">{error}</h3>
        <button
          onClick={fetchLocation}
          className="mt-4 flex items-center gap-2 text-[#c76236] font-bold hover:underline"
        >
          <RefreshCw size={16} /> Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {location ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Mapa */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden">
              <div className="p-4 md:p-6 border-b border-gray-100">
                <div className="flex items-center gap-2 text-gray-800">
                  <Globe size={20} />
                  <h3 className="font-bold text-base">Mapa de Localização</h3>
                </div>
              </div>
              <div className="relative w-full" style={{ minHeight: '400px' }}>
                <iframe
                  title="Device Location"
                  width="100%"
                  height="100%"
                  style={{ minHeight: '400px', border: 0 }}
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${location.longitude - 0.01}%2C${location.latitude - 0.01}%2C${location.longitude + 0.01}%2C${location.latitude + 0.01}&layer=mapnik&marker=${location.latitude}%2C${location.longitude}`}
                  allowFullScreen
                />
              </div>
              <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center gap-2 text-xs text-gray-500">
                <Info size={12} />
                <span>
                  Fonte: {location.source === 'database' ? 'Cadastro no banco de dados' : 'Estimativa baseada no serial number'}
                </span>
              </div>
            </div>

            {/* Informações de Localização */}
            <div className="flex flex-col gap-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                <div className="flex items-center gap-2 mb-4 text-gray-700">
                  <MapPin size={18} />
                  <h3 className="font-bold text-sm">Coordenadas</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Navigation size={12} /> Latitude
                    </span>
                    <span className="text-sm font-bold text-gray-800 font-mono">{location.latitude}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Target size={12} /> Longitude
                    </span>
                    <span className="text-sm font-bold text-gray-800 font-mono">{location.longitude}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-xs text-gray-500">Google Maps</span>
                    <a
                      href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-[#c76236] hover:underline"
                    >
                      Abrir no Maps
                    </a>
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                <div className="flex items-center gap-2 mb-4 text-gray-800">
                  <MapPin size={18} />
                  <h3 className="font-bold text-sm">Endereço</h3>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-800">{location.address || 'Endereço não cadastrado'}</p>
                  {location.city && (
                    <p className="text-xs text-gray-500">
                      {location.city}{location.state ? `, ${location.state}` : ''}
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                <div className="flex items-center gap-2 mb-4 text-[#c76236]">
                  <Globe size={18} />
                  <h3 className="font-bold text-sm">Rede</h3>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-500">IP Público</span>
                    <span className="text-xs font-mono font-bold text-gray-800">{location.ipAddress}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-500">Serial</span>
                    <span className="text-xs font-bold text-gray-800">{location.serialNumber}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-3">
            <Info size={18} className="text-[#c76236] shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <p className="text-xs font-bold text-blue-900">Sobre a localização</p>
              <p className="text-[11px] text-blue-800 leading-relaxed">
                A localização geográfica é estimada com base no serial number do equipamento. 
                Para maior precisão, cadastre o endereço físico no banco de dados.
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] text-center">
          <div className="w-16 h-16 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mb-4">
            <MapPin size={32} />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">Localização não disponível</h3>
          <p className="text-gray-500 text-sm">Não foi possível determinar a localização deste dispositivo.</p>
        </div>
      )}
    </div>
  );
}



