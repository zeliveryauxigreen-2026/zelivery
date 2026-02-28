import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DelivererLocation } from '../../types';

// Corrigir ícones padrão do Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface DeliveryMapProps {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  delivererLocation: DelivererLocation | null;
}

export function DeliveryMap({ origin, destination, delivererLocation }: DeliveryMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const destinationMarkerRef = useRef<L.Marker | null>(null);
  const deliveryMarkerRef = useRef<L.Marker | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    // Inicializar mapa
    if (!mapRef.current) {
      mapRef.current = L.map('delivery-map').setView(
        [origin.lat, origin.lng],
        14
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;

    // Remover marcadores antigos
    if (originMarkerRef.current) {
      map.removeLayer(originMarkerRef.current);
    }
    if (destinationMarkerRef.current) {
      map.removeLayer(destinationMarkerRef.current);
    }
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
    }

    // Marcador de origem (cliente)
    originMarkerRef.current = L.marker([origin.lat, origin.lng], {
      icon: L.icon({
        iconUrl: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/marker-icon.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
      }),
    })
      .addTo(map)
      .bindPopup('Origem (Você)');

    // Marcador de destino
    destinationMarkerRef.current = L.marker([destination.lat, destination.lng], {
      icon: L.icon({
        iconUrl: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/images/marker-icon.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
      }),
    })
      .addTo(map)
      .bindPopup('Destino');

    // Desenhar linha entre origem e destino
    polylineRef.current = L.polyline(
      [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
      ],
      {
        color: '#3b82f6',
        weight: 2,
        opacity: 0.5,
        dashArray: '5, 5',
      }
    ).addTo(map);

    // Ajustar view para mostrar origem e destino
    const bounds = L.latLngBounds([
      [origin.lat, origin.lng],
      [destination.lat, destination.lng],
    ]);
    // Usar setTimeout para garantir que o Leaflet renderizou os elementos antes de ajustar bounds
    setTimeout(() => {
      map.fitBounds(bounds, { padding: [50, 50] });
    }, 100);

    return () => {
      // Cleanup não necessário para este MVP
    };
  }, [origin, destination]);

  // Atualizar posição do entregador
  useEffect(() => {
    if (!delivererLocation || !mapRef.current) return;

    const map = mapRef.current;
    const position: [number, number] = [delivererLocation.lat, delivererLocation.lng];

    // Remover marcador antigo
    if (deliveryMarkerRef.current) {
      map.removeLayer(deliveryMarkerRef.current);
    }

    // Adicionar novo marcador com ícone de bicicleta/moto
    deliveryMarkerRef.current = L.marker(position, {
      icon: L.divIcon({
        html: `<div style="
          width: 40px;
          height: 40px;
          background: linear-gradient(135deg, #00d4ff 0%, #0099ff 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 20px;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        ">�</div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        popupAnchor: [0, -30],
      }),
    })
      .addTo(map)
      .bindPopup('Entregador chegando...');

    // Atualizar visualização do mapa para mostrar entregador
    const bounds = L.latLngBounds([
      [origin.lat, origin.lng],
      [destination.lat, destination.lng],
      position,
    ]);
    // Usar setTimeout para garantir que o Leaflet renderizou os elementos antes de ajustar bounds
    setTimeout(() => {
      map.fitBounds(bounds, { padding: [50, 50] });
    }, 100);
  }, [delivererLocation, origin, destination]);

  return (
    <div className="w-full rounded-2xl overflow-hidden shadow-lg border-2 border-slate-200">
      <div
        id="delivery-map"
        style={{
          height: '400px',
          width: '100%',
        }}
      />
    </div>
  );
}
