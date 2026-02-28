import { useState } from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { useAppStore } from '../../store';
import { useRideCalculation } from '../../hooks/useRideCalculation';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { RoutePreview } from '../maps/RoutePreview';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Spinner } from '../ui/Spinner';
import { formatCurrency, generateConfirmationCode } from '../../utils/formatters';
import type { CargoType, CreateRidePayload } from '../../types/rides.types';

const CARGO_TYPES: CargoType[] = [
  'Pedidos',
  'Encomendas',
  'Comida caseira',
  'Remédio',
  'Documento',
  'Presente',
  'Roupa',
  'Chave/Objeto pequeno',
  'Frágil',
  'Outros',
];

export function CreateRide() {
  const setView = useAppStore((s) => s.setView);
  const setCurrentRideId = useAppStore((s) => s.setCurrentRideId);
  const { user } = useAuth();
  const { calculate, reset, isCalculating, error, result } = useRideCalculation();

  const [step, setStep] = useState(1);
  const [cargoType, setCargoType] = useState<CargoType | null>(null);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [cargoDesc, setCargoDesc] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <p className="text-red-400">Você precisa estar autenticado para criar uma corrida.</p>
      </div>
    );
  }

  // PASSO 3: calcular rota e preço
  const handleCalculate = async () => {
    if (!origin.trim() || !destination.trim()) {
      toast.error('Preencha os dois endereços.');
      return;
    }
    if (!cargoType) {
      toast.error('Selecione um tipo de carga.');
      return;
    }
    await calculate(origin, destination, cargoType);
  };

  // PASSO 4: confirmar e salvar no Supabase
  const handleConfirm = async () => {
    if (!result || !user || !cargoType) return;
    setIsSaving(true);

    try {
      const payload: CreateRidePayload = {
        client_id: user.id,
        client_name: user.full_name,
        client_phone: user.phone,

        origin: result.origin.formattedAddress,
        destination: result.destination.formattedAddress,
        origin_lat: result.origin.lat,
        origin_lng: result.origin.lng,
        dest_lat: result.destination.lat,
        dest_lng: result.destination.lng,

        distance_km: result.route.distanceKm,
        duration_min: result.route.durationMin,
        route_polyline: result.route.polyline,

        cargo_type: cargoType,
        cargo_description: cargoDesc || undefined,

        value: result.price.value,
        deliverer_earning: result.price.delivererEarning,
        platform_fee: result.price.platformFee,

        confirmation_code: generateConfirmationCode(),
      };

      const { data, error: dbError } = await supabase.from('rides').insert(payload).select().single();

      if (dbError) throw dbError;

      toast.success('Corrida criada! Agora faça o pagamento.');
      setCurrentRideId(data.id);
      setView('payment');
    } catch (err) {
      console.error(err);
      toast.error('Erro ao criar corrida. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">
      <div className="mb-6">
        <button
          onClick={() => setView('client-dashboard')}
          className="text-slate-400 hover:text-white transition-colors mb-4"
        >
          <FaArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-black text-white">📦 Nova Entrega</h1>
      </div>

      {/* PASSO 1 — Tipo de carga */}
      <section className="mb-6">
        <h2 className="text-slate-400 text-sm font-semibold mb-3 uppercase tracking-wide">
          1. Tipo de entrega
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {CARGO_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => {
                setCargoType(type);
                setStep(Math.max(step, 2));
                reset();
              }}
              className={`py-2.5 px-3 rounded-xl text-sm font-medium border transition-all ${
                cargoType === type
                  ? 'bg-[#FF6B35] border-[#FF6B35] text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-[#FF6B35]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </section>

      {/* PASSO 2 — Endereços */}
      {step >= 2 && (
        <section className="mb-6 space-y-3">
          <h2 className="text-slate-400 text-sm font-semibold uppercase tracking-wide">2. Endereços</h2>
          <Input
            label="📦 Ponto de Coleta"
            placeholder="Ex: Supermercado Líder, Setor Central"
            value={origin}
            onChange={(e) => {
              setOrigin(e.target.value);
              reset();
            }}
          />
          <Input
            label="📍 Destino da Entrega"
            placeholder="Ex: Rua das Flores, 123, Setor Sul"
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value);
              reset();
            }}
          />
          <Input
            label="Descrição (opcional)"
            placeholder="Ex: Caixa frágil, chame antes de entregar"
            value={cargoDesc}
            onChange={(e) => setCargoDesc(e.target.value)}
          />

          {/* Botão CALCULAR */}
          {origin && destination && !result && (
            <Button variant="outline" size="lg" onClick={handleCalculate} loading={isCalculating}>
              {isCalculating ? 'Calculando rota...' : '🗺️ Calcular Rota e Preço'}
            </Button>
          )}

          {/* Erro da API */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3">
              <p className="text-red-400 text-sm">⚠️ {error}</p>
              <button
                onClick={() => reset()}
                className="text-red-400 underline text-xs mt-1 hover:text-red-300"
              >
                Tentar novamente
              </button>
            </div>
          )}
        </section>
      )}

      {/* PASSO 3 — Preview da rota */}
      {result && (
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
            value={result.price.value}
          />

          {/* Breakdown de preço */}
          <div className="mt-3 bg-slate-800 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Entregador recebe</span>
              <span className="text-green-400 font-bold">
                {formatCurrency(result.price.delivererEarning)}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Taxa da plataforma</span>
              <span>{formatCurrency(result.price.platformFee)}</span>
            </div>
            <div className="border-t border-slate-700 pt-2 flex justify-between">
              <span className="text-white font-bold">Total</span>
              <span className="text-[#FF6B35] font-black text-lg">{formatCurrency(result.price.value)}</span>
            </div>
          </div>
        </section>
      )}

      {/* PASSO 4 — Confirmar */}
      {result && (
        <Button variant="primary" size="lg" onClick={handleConfirm} loading={isSaving}>
          {isSaving ? 'Salvando...' : `✅ Confirmar — ${formatCurrency(result.price.value)}`}
        </Button>
      )}
    </div>
  );
}
