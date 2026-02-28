import { useState } from 'react';
import { FaBox, FaFileAlt, FaArrowLeft, FaCheck, FaCalculator, FaSpinner, FaInfoCircle, FaExclamationTriangle, FaShoppingCart, FaQuestionCircle } from 'react-icons/fa';
import { calculateDistance } from '../../services/maps';
import { reverseGeocode } from '../../services/geocoding';
import { MapDisplay } from '../maps/MapDisplay';
import { calculateRidePrice, formatCurrency, CARGO_MULTIPLIERS } from '../../services/pricing';
import { createRide } from '../../services/rides.service';
import type { PriceBreakdown } from '../../types';
import { useAppStore } from '../../store';
import { useToast } from '../ui/Toast';
import { AddressAutocomplete } from '../AddressAutocomplete';

interface PriceState extends PriceBreakdown {
  distance: number;
  duration: number;
  baseFare: number;
  distanceFare: number;
  cargoMultiplier: number;
  delivererEarnings: number;
  totalPrice: number;
}

const CARGO_OPTIONS = [
  { value: 'Pedidos', icon: '🛒', label: 'Pedidos' },
  { value: 'Encomendas', icon: '📦', label: 'Encomendas' },
  { value: 'Outros', icon: '📋', label: 'Outros' },
];

type PurchaseMode = 'specific' | 'free' | null;

export function CreateRide() {
  const { currentUser, setView, setIsLoading, rides, setRides } = useAppStore();
  const toast = useToast();
  const [step, setStep] = useState<'form' | 'preview'>('form');

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([-7.190, -48.200]);
  const [cargoType, setCargoType] = useState('');
  const [description, setDescription] = useState('');
  const [useCurrentAsOrigin, setUseCurrentAsOrigin] = useState(false);
  const [purchaseMode, setPurchaseMode] = useState<PurchaseMode>(null);

  const [priceBreakdown, setPriceBreakdown] = useState<PriceState | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  const handleCargoChange = (value: string) => {
    setCargoType(value);
    setPurchaseMode(null);
    setOrigin('');
    setOriginCoords(null);
    setDescription('');
    setUseCurrentAsOrigin(false);
    setError('');
  };

  const canCalculate = () => {
    if (!cargoType || !destination) return false;
    if (cargoType === 'Pedidos') {
      if (!purchaseMode) return false;
      if (purchaseMode === 'specific' && !origin) return false;
      if (purchaseMode === 'free' && !description.trim()) return false;
    }
    if (cargoType === 'Outros' && (!description.trim() || (!origin && !useCurrentAsOrigin))) return false;
    if (cargoType === 'Encomendas' && !origin) return false;
    return true;
  };

  const handleCalculate = async () => {
    setError('');
    const effectiveOrigin = (cargoType === 'Pedidos' && purchaseMode === 'free') ? destination : origin;
    if (!effectiveOrigin || !destination || !cargoType) {
      setError('Preencha todos os campos obrigatórios');
      return;
    }
    setCalculating(true);
    try {
      let distanceResult = await calculateDistance(effectiveOrigin, destination);
      const effectiveOriginCoords = (cargoType === 'Pedidos' && purchaseMode === 'free') ? destinationCoords : originCoords;

      if (effectiveOriginCoords && destinationCoords) {
        const haversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
          const R = 6371;
          const dLat = (lat2 - lat1) * (Math.PI / 180);
          const dLon = (lon2 - lon1) * (Math.PI / 180);
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) ** 2;
          return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        };
        const dist = haversine(effectiveOriginCoords.lat, effectiveOriginCoords.lng, destinationCoords.lat, destinationCoords.lng);
        distanceResult = { distanceKm: Math.max(0.5, dist), durationMinutes: Math.max(5, Math.ceil((dist / 15) * 60)), origin: effectiveOrigin, destination, isEstimate: false } as any;
      }

      const breakdown = calculateRidePrice(distanceResult.distanceKm, cargoType);
      const multiplier = CARGO_MULTIPLIERS[cargoType] || 1.0;
      setPriceBreakdown({
        ...breakdown,
        distance: distanceResult.distanceKm,
        duration: distanceResult.durationMinutes,
        baseFare: 4.0,
        distanceFare: distanceResult.distanceKm * 2.0,
        cargoMultiplier: multiplier,
        delivererEarnings: breakdown.delivererEarning,
        totalPrice: breakdown.total,
        isEstimate: distanceResult.isEstimate || false,
        durationMinutes: distanceResult.durationMinutes,
      });
      toast(`${distanceResult.isEstimate ? '📍' : '✅'} Distância: ${distanceResult.distanceKm.toFixed(1)} km`, distanceResult.isEstimate ? 'info' : 'success');
      setStep('preview');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao calcular';
      setError(message);
      toast(message, 'error');
    } finally {
      setCalculating(false);
    }
  };

  const handleUseCurrentLocation = async (target: 'origin' | 'destination') => {
    if (!navigator.geolocation) { toast('GPS não suportado', 'error'); return; }
    toast('Obtendo localização...', 'info');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const coords = { lat: latitude, lng: longitude };
        setMapCenter([latitude, longitude]);
        if (target === 'origin') { setOrigin('Obtendo endereço...'); setOriginCoords(coords); }
        else { setDestination('Obtendo endereço...'); setDestinationCoords(coords); }
        try {
          const address = await reverseGeocode(latitude, longitude);
          const final = address || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          if (target === 'origin') setOrigin(final);
          else setDestination(final);
          toast('Endereço obtido', 'success');
        } catch {
          const coord = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          if (target === 'origin') setOrigin(coord);
          else setDestination(coord);
          toast('Usando coordenadas', 'info');
        }
      },
      (err) => { toast(['GPS negado', 'GPS indisponível', 'Tempo esgotado'][err.code - 1] || 'Erro no GPS', 'error'); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirm = async () => {
    if (!priceBreakdown || !currentUser) return;
    setConfirming(true);
    setIsLoading(true);
    const effectiveOrigin = (cargoType === 'Pedidos' && purchaseMode === 'free') ? `Compra livre — ${destination}` : origin;
    try {
      const newRide = await createRide({
        clientId: currentUser.id,
        clientName: currentUser.fullName,
        clientPhone: currentUser.phone,
        origin: effectiveOrigin,
        destination,
        cargoType: cargoType as any,
        cargoDescription: description,
        distance: priceBreakdown.distance,
        duration: priceBreakdown.duration,
        price: priceBreakdown.totalPrice,
      });
      setRides([newRide, ...rides]);
      toast('Corrida solicitada!', 'success');
      setView('client-dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao criar corrida';
      setError(message);
      toast(message, 'error');
    } finally {
      setConfirming(false);
      setIsLoading(false);
    }
  };

  const originSummary = (cargoType === 'Pedidos' && purchaseMode === 'free') ? 'Entregador decide onde comprar' : origin;

  if (step === 'preview' && priceBreakdown) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 pb-24 lg:p-8">
        <div className="max-w-2xl lg:max-w-4xl mx-auto space-y-5">
          <div className="flex items-center gap-3">
            <button onClick={() => setStep('form')} className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center hover:bg-slate-100">
              <FaArrowLeft className="w-4 h-4 text-slate-600" />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-900">Confirmar Corrida</h1>
              <p className="text-sm text-slate-500">Revise os detalhes</p>
            </div>
          </div>

          {priceBreakdown.isEstimate && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex gap-3">
              <FaExclamationTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-900">Distância Estimada</p>
                <p className="text-xs text-amber-700">O valor pode variar quando confirmado.</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-700">📋 Resumo</h3>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-slate-500">{cargoType === 'Pedidos' && purchaseMode === 'specific' ? 'Local da compra:' : 'De:'}</span>
                <p className="font-semibold text-slate-900">{originSummary}</p>
              </div>
              <div><span className="text-slate-500">Para:</span><p className="font-semibold text-slate-900">{destination}</p></div>
              <div className="grid grid-cols-2 gap-4">
                <div><span className="text-slate-500">Tipo:</span><p className="font-semibold">{cargoType}</p></div>
                <div><span className="text-slate-500">Distância:</span><p className="font-semibold">{priceBreakdown.distance.toFixed(1)} km</p></div>
              </div>
              <div><span className="text-slate-500">Tempo:</span><p className="font-semibold">~{priceBreakdown.duration} min</p></div>
              {description && (
                <div>
                  <span className="text-slate-500">{cargoType === 'Pedidos' ? 'O que comprar:' : 'Descrição:'}</span>
                  <p className="bg-slate-50 p-3 rounded-xl mt-1">{description}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-br from-primary to-orange-600 rounded-3xl p-6 text-white shadow-xl">
            <h3 className="font-bold mb-4 opacity-90">💰 Preço</h3>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between"><span className="opacity-80">Base</span><span>{formatCurrency(priceBreakdown.baseFare)}</span></div>
              <div className="flex justify-between"><span className="opacity-80">Distância ({priceBreakdown.distance.toFixed(1)} km)</span><span>{formatCurrency(priceBreakdown.distanceFare)}</span></div>
              <div className="flex justify-between"><span className="opacity-80">Mult. {cargoType}</span><span>×{priceBreakdown.cargoMultiplier.toFixed(2)}</span></div>
            </div>
            <div className="border-t border-white/30 pt-3">
              <div className="flex justify-between items-center">
                <span className="text-lg font-black">TOTAL</span>
                <span className="text-3xl font-black">{formatCurrency(priceBreakdown.totalPrice)}</span>
              </div>
            </div>
          </div>

          <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-4 text-sm">
            <p className="text-green-800">💰 <strong>Entregador:</strong> {formatCurrency(priceBreakdown.delivererEarnings)} (85%)</p>
            <p className="text-xs text-green-600 mt-1">Taxa: {formatCurrency(priceBreakdown.platformFee)} (15%)</p>
          </div>

          <button onClick={handleConfirm} disabled={confirming} className="w-full bg-green-500 hover:bg-green-600 disabled:bg-green-400 text-white font-black py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2">
            {confirming ? <><FaSpinner className="animate-spin" />Processando...</> : <><FaCheck />CONFIRMAR</>}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24 lg:p-8">
      <div className="max-w-2xl lg:max-w-4xl mx-auto space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('client-dashboard')} className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center hover:bg-slate-100">
            <FaArrowLeft className="w-4 h-4 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900">Nova Corrida</h1>
            <p className="text-sm text-slate-500">Preencha os detalhes</p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm space-y-6">

          {/* Tipo de carga */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
              <FaBox className="w-3.5 h-3.5 text-secondary" />Tipo de Carga
            </label>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
  {CARGO_OPTIONS.map((opt) => (
    <button
      key={opt.value}
      onClick={() => handleCargoChange(opt.value)}
      className={`p-3 sm:p-4 rounded-2xl border-2 transition-all ${
        cargoType === opt.value
          ? 'border-primary bg-primary/5'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <span className="text-2xl block mb-1">{opt.icon}</span>
      <span className="text-[11px] sm:text-xs font-bold leading-tight block">{opt.label}</span>
    </button>
  ))}
</div>
          </div>

          {/* Pedidos: seleção de modo */}
          {cargoType === 'Pedidos' && !purchaseMode && (
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-3">
                <FaShoppingCart className="w-3.5 h-3.5 text-primary" />Como deseja fazer a compra?
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setPurchaseMode('specific')} className="p-4 rounded-2xl border-2 border-slate-200 hover:border-primary hover:bg-primary/5 transition-all text-left">
                  <div className="text-2xl mb-2">🏪</div>
                  <p className="text-xs font-bold text-slate-700">Local específico</p>
                  <p className="text-[10px] text-slate-400 mt-1">Mercado, farmácia, loja...</p>
                </button>
                <button onClick={() => setPurchaseMode('free')} className="p-4 rounded-2xl border-2 border-slate-200 hover:border-primary hover:bg-primary/5 transition-all text-left">
                  <div className="text-2xl mb-2">🛒</div>
                  <p className="text-xs font-bold text-slate-700">Entregador decide</p>
                  <p className="text-[10px] text-slate-400 mt-1">Você descreve o que precisa</p>
                </button>
              </div>
            </div>
          )}

          {/* Pedidos modo específico */}
          {cargoType === 'Pedidos' && purchaseMode === 'specific' && (
            <>
              <button onClick={() => { setPurchaseMode(null); setOrigin(''); setOriginCoords(null); }} className="text-xs text-primary underline">← Trocar modo de compra</button>
              <AddressAutocomplete
                label="Local da Compra"
                placeholder="Ex: Supermercado Atacadão, Drogaria São Paulo..."
                value={origin}
                onSelectAddress={(address, lat, lng) => { setOrigin(address); setOriginCoords({ lat, lng }); setMapCenter([lat, lng]); }}
              />
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                  <FaFileAlt className="w-3.5 h-3.5" />O que comprar? <span className="text-slate-400 font-normal text-xs">(opcional)</span>
                </label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: 1 caixa de leite integral, 2 pães..." rows={3} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-primary outline-none resize-none" />
              </div>
            </>
          )}

          {/* Pedidos modo livre */}
          {cargoType === 'Pedidos' && purchaseMode === 'free' && (
            <>
              <button onClick={() => { setPurchaseMode(null); setDescription(''); }} className="text-xs text-primary underline">← Trocar modo de compra</button>
              <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-4 flex gap-3">
                <FaQuestionCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-700">Descreva o que precisa. O entregador escolherá o local mais próximo.</p>
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                  <FaFileAlt className="w-3.5 h-3.5" />O que comprar? <span className="text-red-500">*</span>
                </label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: 1kg de arroz, 2 iogurtes..." rows={3} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-primary outline-none resize-none" />
                <p className="flex items-center gap-2 text-xs text-slate-400 mt-1.5"><FaInfoCircle />Seja específico para facilitar a compra!</p>
              </div>
            </>
          )}

          {/* Outros */}
          {cargoType === 'Outros' && (
            <>
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
                  <FaFileAlt className="w-3.5 h-3.5" />Descreva <span className="text-red-500">*</span>
                </label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descreva a carga..." rows={3} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-primary outline-none resize-none" />
                <p className="flex items-center gap-2 text-xs text-slate-400 mt-1.5"><FaInfoCircle />Quanto mais detalhes, melhor!</p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={useCurrentAsOrigin} onChange={(e) => { setUseCurrentAsOrigin(e.target.checked); if (e.target.checked) handleUseCurrentLocation('origin'); }} className="w-4 h-4" />
                <span>Buscar na minha localização atual</span>
              </label>
            </>
          )}

          {/* Origem para Encomendas e Outros sem GPS */}
          {(cargoType === 'Encomendas' || (cargoType === 'Outros' && !useCurrentAsOrigin)) && (
            <AddressAutocomplete
              label="Origem (Retirada)"
              placeholder="Ex: Rua das Flores, 123, Centro, Araguaína-TO"
              value={origin}
              onSelectAddress={(address, lat, lng) => { setOrigin(address); setOriginCoords({ lat, lng }); setMapCenter([lat, lng]); }}
            />
          )}

          {/* Destino — aparece após modo escolhido */}
          {cargoType && (cargoType !== 'Pedidos' || purchaseMode) && (
            <>
              <AddressAutocomplete
                label="Destino (Entrega)"
                placeholder="Ex: Av. Filadélfia, 456, Araguaína-TO"
                value={destination}
                onSelectAddress={(address, lat, lng) => { setDestination(address); setDestinationCoords({ lat, lng }); setMapCenter([lat, lng]); }}
              />
              <button onClick={() => handleUseCurrentLocation('destination')} type="button" className="px-3 py-2 bg-white border-2 border-slate-200 rounded-xl text-sm hover:bg-slate-50">
                📍 {cargoType === 'Pedidos' ? 'Entregar na Minha Localização' : 'Usar Localização Atual'}
              </button>
            </>
          )}

          {error && <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4"><p className="text-sm text-red-700 font-semibold">{error}</p></div>}

          {destination && (
            <MapDisplay
              center={mapCenter}
              originPosition={originCoords ? [originCoords.lat, originCoords.lng] : undefined}
              destinationPosition={destinationCoords ? [destinationCoords.lat, destinationCoords.lng] : undefined}
              originLabel={originSummary || origin}
              destinationLabel={destination}
            />
          )}

          <button onClick={handleCalculate} disabled={calculating || !canCalculate()} className={`w-full py-4 rounded-2xl font-black text-white shadow-lg flex items-center justify-center gap-2 ${calculating || !canCalculate() ? 'bg-slate-300 cursor-not-allowed' : 'bg-gradient-to-r from-primary to-orange-600'}`}>
            {calculating ? <><FaSpinner className="animate-spin" />Calculando...</> : <><FaCalculator />CALCULAR PREÇO</>}
          </button>
        </div>
      </div>
    </div>
  );
}