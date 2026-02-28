import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import L from 'leaflet';
import polylineDecoder from '@mapbox/polyline';
import 'leaflet/dist/leaflet.css';
import { formatCurrency, formatDistance, formatDuration } from '../../utils/formatters';

// Fix Leaflet icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface RoutePreviewProps {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  polyline: string;
  distanceKm: number;
  durationMin: number;
  value: number;
}

export function RoutePreview({
  originLat,
  originLng,
  destLat,
  destLng,
  polyline,
  distanceKm,
  durationMin,
  value,
}: RoutePreviewProps) {
  const center = {
    lat: (originLat + destLat) / 2,
    lng: (originLng + destLng) / 2,
  };

  const routePoints = polyline
    ? polylineDecoder.decode(polyline).map(([lat, lng]) => [lat, lng] as [number, number])
    : ([
        [originLat, originLng],
        [destLat, destLng],
      ] as [number, number][]);

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-700">
      {/* Mapa */}
      <MapContainer center={[center.lat, center.lng]} zoom={13} style={{ height: '260px' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <Marker position={[originLat, originLng]}>
          <Popup>📦 Coleta</Popup>
        </Marker>
        <Marker position={[destLat, destLng]}>
          <Popup>📍 Entrega</Popup>
        </Marker>
        {routePoints.length > 1 && (
          <Polyline positions={routePoints} color="#FF6B35" weight={4} opacity={0.9} />
        )}
      </MapContainer>

      {/* Resumo abaixo do mapa */}
      <div className="bg-slate-800 p-4 grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-slate-400 text-xs">Distância</p>
          <p className="text-white font-bold">{formatDistance(distanceKm)}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs">Tempo est.</p>
          <p className="text-white font-bold">{formatDuration(durationMin)}</p>
        </div>
        <div>
          <p className="text-slate-400 text-xs">Valor</p>
          <p className="text-[#FF6B35] font-bold text-lg">{formatCurrency(value)}</p>
        </div>
      </div>
    </div>
  );
}
