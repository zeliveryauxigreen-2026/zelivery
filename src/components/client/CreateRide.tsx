import { useState, useCallback } from 'react';
import { FaArrowLeft, FaMapPin } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { useAppStore } from '../../store';
import { useRideCalculation } from '../../hooks/useRideCalculation';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { RoutePreview } from '../maps/RoutePreview';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { formatCurrency, generateConfirmationCode } from '../../utils/formatters';
import type { CargoType, CreateRidePayload } from '../../types/rides.types';

const MAIN_CARGO_TYPES: CargoType[] = [
  'Entrega somente de pedidos',
  'Encomendas',
  'Outros',
];

const DISABLED_CARGO_TYPES = ['Entrega somente de pedidos'];

export function CreateRide() {
  const setView          = useAppStore((s) => s.setView);
  const setCurrentRideId = useAppStore((s) => s.setCurrentRideId);
  const { user }         = useAuth();
  const { calculate, reset, isCalculating, error, result } = useRideCalculation();

  const [cargoType, setCargoType]           = useState<CargoType | null>(null);
  const [origin, setOrigin]                 = useState('');
  const [originCoords, setOriginCoords]     = useState<{ lat: number; lng: number } | null>(null);
  const [destination, setDestination]       = useState('');
  const [cargoDesc, setCargoDesc]           = useState('');
  const [isSaving, setIsSaving]             = useState(false);
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);
  const [isGettingLocation, setIsGettingLocation]   = useState(false);

  // Passo derivado do estado — sem state extra desnecessário
  const step = cargoType ? 2 : 1;

  // Autenticação verificada antes de qualquer hook — sem violar ordem de hooks
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <p className="text-red-400 text-center">Você precisa estar autenticado para criar uma corrida.</p>
      </div>
    );
  }

  // Fix: getCurrentPosition é callback — não pode usar finally para controlar loading
  const handleGetCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error('Geolocalização não suportada neste navegador.');
      return;
    }
    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOriginCoords({ lat: coords.latitude, lng: coords.longitude });
        setOrigin('📍 Minha localização atual');
        setUseCurrentLocation(true);
        setIsGettingLocation(false); // só aqui, após sucesso
        toast.success('Localização obtida!');
      },
      (err) => {
        console.error(err);
        setIsGettingLocation(false); // e aqui, após erro
        toast.error('Erro ao obter localização. Verifique as permissões.');
      },
      { timeout: 10000 } // timeout de 10s para não travar
    );
  }, []);

  const handleCalculate = async () => {
    if (!origin.trim() || !destination.trim()) { toast.error('Preencha os dois endereços.'); return; }
    if (!cargoType)                             { toast.error('Selecione um tipo de carga.'); return; }
    if (useCurrentLocation && originCoords) {
      await calculate(origin, destination, cargoType, originCoords);
    } else {
      await calculate(origin, destination, cargoType);
    }
  };

  const handleConfirm = async () => {
    if (!result || !user || !cargoType) return;
    setIsSaving(true);
    try {
      const payload: CreateRidePayload = {
        client_id:    user.id,
        client_name:  user.fullName,
        client_phone: user.phone,

        origin:      result.origin.formattedAddress,
        destination: result.destination.formattedAddress,
        origin_lat:  result.origin.lat,
        origin_lng:  result.origin.lng,
        dest_lat:    result.destination.lat,
        dest_lng:    result.destination.lng,

        distance_km:    result.route.distanceKm,
        duration_min:   result.route.durationMin,
        route_polyline: result.route.polyline,

        cargo_type:        cargoType,
        cargo_description: cargoDesc || undefined,

        value:             result.price.total,
        deliverer_earning: result.price.delivererEarning,
        platform_fee:      result.price.platformFee,

        confirmation_code: generateConfirmationCode(),
      };

      const { data, error: dbError } = await supabase.from('rides').insert(payload as any).select().single();
      if (dbError) throw dbError;

      toast.success('Corrida criada! Agora faça o pagamento.');
      setCurrentRideId((data as any)?.id);
      setView('payment');
    } catch (err) {
      console.error(err);
      toast.error('Erro ao criar corrida. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const resetCargo = () => {
    reset();
    setUseCurrentLocation(false);
    setOrigin('');
    setOriginCoords(null);
    setDestination('');
    setCargoDesc('');
  };

  const canCalculate = origin.trim() && destination.trim() && !result &&
    (cargoType === 'Outros' ? !!cargoDesc.trim() : true);

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto pb-10">

      {/* Cabeçalho */}
      <div className="mb-6">
        <button
          onClick={() => setView('client-dashboard')}
          aria-label="Voltar"
          className="text-slate-400 hover:text-white active:text-slate-200 transition-colors mb-4 p-1"
        >
          <FaArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-black text-white">📦 Nova Entrega</h1>
      </div>

      {/* PASSO 1 — Tipo de entrega */}
      <section className="mb-6">
        <h2 className="text-slate-400 text-sm font-semibold mb-3 uppercase tracking-wide">
          1. Tipo de entrega
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {MAIN_CARGO_TYPES.map((type) => {
            const isDisabled = DISABLED_CARGO_TYPES.includes(type);
            return (
              <div key={type} className="relative">
                <button
                  onClick={() => { if (!isDisabled) { setCargoType(type); resetCargo(); } }}
                  disabled={isDisabled}
                  className={`w-full py-3 px-2 rounded-xl text-sm font-medium border transition-all active:scale-[0.97] ${
                    isDisabled
                      ? 'bg-slate-700 border-slate-600 text-slate-500 cursor-not-allowed opacity-60'
                      : cargoType === type
                      ? 'bg-[#FF6B35] border-[#FF6B35] text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-[#FF6B35] active:border-[#FF6B35]'
                  }`}
                >
                  {type}
                </button>
                {isDisabled && (
                  <div className="absolute -top-2 -right-2 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full pointer-events-none">
                    Em breve
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* PASSO 2 — Encomendas */}
      {step >= 2 && cargoType === 'Encomendas' && (
        <section className="mb-6 space-y-3">
          <h2 className="text-slate-400 text-sm font-semibold uppercase tracking-wide">2. Localização e Destino</h2>

          {!useCurrentLocation ? (
            <Button variant="outline" size="lg" onClick={handleGetCurrentLocation} loading={isGettingLocation} className="w-full">
              <FaMapPin className="w-4 h-4 mr-2" />
              {isGettingLocation ? 'Obtendo localização...' : '📍 Usar Localização Atual'}
            </Button>
          ) : (
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3">
              <p className="text-green-400 text-sm font-semibold">✓ Localização obtida</p>
              <p className="text-xs text-slate-400 mt-1">{origin}</p>
              <button onClick={() => { setUseCurrentLocation(false); setOrigin(''); setOriginCoords(null); reset(); }}
                className="text-green-400 underline text-xs mt-2 hover:text-green-300 active:opacity-70">
                Alterar localização
              </button>
            </div>
          )}

          <Input label="📍 Destino da Entrega" placeholder="Ex: Rua das Flores, 123, Setor Sul"
            value={destination} onChange={(e) => { setDestination(e.target.value); reset(); }} />

          <Input label="Descrição da Encomenda (opcional)" placeholder="Ex: Celular novo, frágil..."
            value={cargoDesc} onChange={(e) => setCargoDesc(e.target.value)} />

          {canCalculate && (
            <Button variant="outline" size="lg" onClick={handleCalculate} loading={isCalculating}>
              {isCalculating ? 'Calculando rota...' : '🗺️ Calcular Rota e Preço'}
            </Button>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3">
              <p className="text-red-400 text-sm">⚠️ {error}</p>
              <button onClick={() => reset()} className="text-red-400 underline text-xs mt-1 hover:text-red-300 active:opacity-70">
                Tentar novamente
              </button>
            </div>
          )}
        </section>
      )}

      {/* PASSO 2 — Outros */}
      {step >= 2 && cargoType === 'Outros' && (
        <section className="mb-6 space-y-3">
          <h2 className="text-slate-400 text-sm font-semibold uppercase tracking-wide">2. Endereços e Descrição</h2>

          <Input label="📦 Ponto de Coleta" placeholder="Ex: Supermercado Líder, Setor Central"
            value={origin} onChange={(e) => { setOrigin(e.target.value); reset(); }} />

          <Input label="📍 Destino da Entrega" placeholder="Ex: Rua das Flores, 123, Setor Sul"
            value={destination} onChange={(e) => { setDestination(e.target.value); reset(); }} />

          <Input label="Tipo de Entrega (descrição)" placeholder="Ex: Eletrodoméstico, Móvel, Equipamento..."
            value={cargoDesc} onChange={(e) => setCargoDesc(e.target.value)} />

          {canCalculate && (
            <Button variant="outline" size="lg" onClick={handleCalculate} loading={isCalculating}>
              {isCalculating ? 'Calculando rota...' : '🗺️ Calcular Rota e Preço'}
            </Button>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3">
              <p className="text-red-400 text-sm">⚠️ {error}</p>
              <button onClick={() => reset()} className="text-red-400 underline text-xs mt-1 hover:text-red-300 active:opacity-70">
                Tentar novamente
              </button>
            </div>
          )}
        </section>
      )}

      {/* PASSO 3 — Preview da rota */}
      {result && cargoType && !DISABLED_CARGO_TYPES.includes(cargoType) && (
        <section className="mb-6">
          <h2 className="text-slate-400 text-sm font-semibold uppercase tracking-wide mb-3">
            3. Confirme a rota
          </h2>
          <RoutePreview
            originLat={result.origin.lat}
            originLng={result.origin.lng}
            destLat={result.destination.lat}
            destLng={result.destination.lng}
            polyline={result.route.polyline}
            distanceKm={result.route.distanceKm}
            durationMin={result.route.durationMin}
            value={result.price.total}
          />

          <div className="mt-3 bg-slate-800 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Entregador recebe</span>
              <span className="text-green-400 font-bold">{formatCurrency(result.price.delivererEarning)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Taxa da plataforma</span>
              <span>{formatCurrency(result.price.platformFee)}</span>
            </div>
            <div className="border-t border-slate-700 pt-2 flex justify-between">
              <span className="text-white font-bold">Total</span>
              <span className="text-[#FF6B35] font-black text-lg">{formatCurrency(result.price.total)}</span>
            </div>
          </div>
        </section>
      )}

      {/* PASSO 4 — Confirmar */}
      {result && cargoType && !DISABLED_CARGO_TYPES.includes(cargoType) && (
        <Button variant="primary" size="lg" onClick={handleConfirm} loading={isSaving}>
          {isSaving ? 'Salvando...' : `✅ Confirmar — ${formatCurrency(result.price.total)}`}
        </Button>
      )}
    </div>
  );
}
