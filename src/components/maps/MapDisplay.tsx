import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Correção para os ícones do Leaflet que somem no Vite
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Sub-componente para centralizar o mapa automaticamente quando a posição muda
function RecenterMap({ lat, lng }: { lat: number, lng: number }) {
  const map = useMap();
  map.setView([lat, lng], 15);
  return null;
}

interface MapProps {
  center: [number, number];
  originPosition?: [number, number];
  destinationPosition?: [number, number];
  originLabel?: string;
  destinationLabel?: string;
  delivererPosition?: [number, number];
  delivererLabel?: string;
}
export function MapDisplay({ center, originPosition, destinationPosition, originLabel, destinationLabel, delivererPosition, delivererLabel }: MapProps) {
  return (
    <MapContainer 
      center={center} 
      zoom={15} 
      style={{ height: '300px', width: '100%', borderRadius: '12px' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {originPosition && (
        <Marker position={originPosition}>
          {originLabel && <Popup>{originLabel}</Popup>}
        </Marker>
      )}

      {destinationPosition && (
        <Marker position={destinationPosition}>
          {destinationLabel && <Popup>{destinationLabel}</Popup>}
        </Marker>
      )}
      {/* Entregador / veículo (marcador distinto) */}
      {/**
       * Usamos um DivIcon simples com emoji por praticidade — evita assets
       * Pode ser substituído por imagem SVG se preferir
       */}
      {/** delivererPosition prop is optional and will render a moving marker */}
      {delivererPosition && (() => {
        const dp = delivererPosition as [number, number];
        const dl = delivererLabel;
        const bikeIcon = L.divIcon({
          html: `<div style="background:#06b6d4;color:white;padding:6px;border-radius:50%;font-size:16px;box-shadow:0 2px 6px rgba(0,0,0,0.25)">🏍️</div>`,
          className: '',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        return (
          <Marker position={dp} icon={bikeIcon}>
            {dl && <Popup>{dl}</Popup>}
          </Marker>
        );
      })()}
      <RecenterMap lat={center[0]} lng={center[1]} />
    </MapContainer>
  );
}
