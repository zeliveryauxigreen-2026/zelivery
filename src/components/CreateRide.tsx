import { useState } from 'react';
import {
  FaMapMarkerAlt,
  FaFlag,
  FaBox,
  FaFileAlt,
  FaArrowLeft,
  FaCheck,
  FaCalculator,
  FaSpinner,
} from 'react-icons/fa';
import { calculateDistance } from '../services/maps';
import { calculatePrice, formatCurrency, CARGO_MULTIPLIERS } from '../services/pricing';
import type { PriceBreakdown } from '../types';
import { useAppStore } from '../store';

export function CreateRide() {
  const { currentUser, setView, addRide } = useAppStore();
  const [step, setStep] = useState<'form' | 'preview'>('form');

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [cargoType, setCargoType] = useState('');
  const [description, setDescription] = useState('');

  const [priceBreakdown, setPriceBreakdown] = useState<PriceBreakdown | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState('');

  const CARGO_OPTIONS = [
    { value: 'pedidos', icon: '📦', label: 'Documentos' },
    { value: 'Outros', icon: '📦', label: 'Outros' },
  ];

  const handleCalculate = async () => {
    if (!origin || !destination || !cargoType) {
      setError('Preencha origem, destino e tipo de carga');
      return;
    }
    setError('');
    setCalculating(true);
    try {
      const { distance } = await calculateDistance(origin, destination);
      const breakdown = calculatePrice(distance, cargoType);
      setPriceBreakdown(breakdown);
      setStep('preview');
    } catch {
      setError('Erro ao calcular. Tente novamente.');
    }
    setCalculating(false);
  };

  const handleConfirm = () => {
    if (!priceBreakdown || !currentUser) return;
    const code = String(Math.floor(1000 + Math.random() * 9000));
    addRide({
      id: 'ride-' + Date.now(),
      clientId: currentUser.id,
      clientName: currentUser.fullName,
      clientPhone: currentUser.phone,
      origin,
      destination,
      cargoType,
      description,
      distance: priceBreakdown.distance,
      duration: priceBreakdown.duration,
      value: priceBreakdown.totalPrice,
      delivererEarnings: priceBreakdown.delivererEarnings,
      platformFee: priceBreakdown.platformFee,
      status: 'pending',
      confirmationCode: code,
      createdAt: new Date().toISOString(),
    });
    setView('client-dashboard');
  };

  // ── Preview screen ──
  if (step === 'preview' && priceBreakdown) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 pb-24">
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setStep('form')}
              className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center hover:bg-slate-100 transition-colors"
            >
              <FaArrowLeft className="w-4 h-4 text-slate-600" />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-900">Confirmar Corrida</h1>
              <p className="text-sm text-slate-500">Revise os detalhes</p>
            </div>
          </div>

          {/* Summary */}
          <div className="bg-white rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-700">📋 Resumo da Corrida</h3>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-slate-500">De:</span>
                <p className="font-semibold text-slate-900">{origin}</p>
              </div>
              <div>
                <span className="text-slate-500">Para:</span>
                <p className="font-semibold text-slate-900">{destination}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500">Tipo:</span>
                  <p className="font-semibold text-slate-900">{cargoType}</p>
                </div>
                <div>
                  <span className="text-slate-500">Distância:</span>
                  <p className="font-semibold text-slate-900">{priceBreakdown.distance.toFixed(1)} km</p>
                </div>
              </div>
              <div>
                <span className="text-slate-500">Tempo estimado:</span>
                <p className="font-semibold text-slate-900">~{priceBreakdown.duration} minutos</p>
              </div>
              {description && (
                <div>
                  <span className="text-slate-500">Descrição:</span>
                  <p className="bg-slate-50 p-3 rounded-xl mt-1 text-slate-700">{description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="bg-gradient-to-br from-primary to-orange-600 rounded-3xl p-6 text-white shadow-xl">
            <h3 className="font-bold mb-4 opacity-90">💰 Detalhamento do Preço</h3>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between">
                <span className="opacity-80">Tarifa Base</span>
                <span className="font-semibold">{formatCurrency(priceBreakdown.baseFare)}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-80">Distância ({priceBreakdown.distance.toFixed(1)} km × R$ 2,50)</span>
                <span className="font-semibold">{formatCurrency(priceBreakdown.distanceFare)}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-80">Multiplicador ({cargoType})</span>
                <span className="font-semibold">×{priceBreakdown.cargoMultiplier.toFixed(2)}</span>
              </div>
            </div>
            <div className="border-t border-white/30 pt-3 mt-3">
              <div className="flex justify-between items-center">
                <span className="text-lg font-black">TOTAL</span>
                <span className="text-3xl font-black">{formatCurrency(priceBreakdown.totalPrice)}</span>
              </div>
              <p className="text-xs opacity-70 mt-1">~{priceBreakdown.duration} minutos de entrega</p>
            </div>
          </div>

          {/* Deliverer info */}
          <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-4">
            <p className="text-sm text-green-800">
              💰 <strong>Entregador recebe:</strong> {formatCurrency(priceBreakdown.delivererEarnings)} (85%)
            </p>
            <p className="text-xs text-green-600 mt-1">
              Taxa da plataforma: {formatCurrency(priceBreakdown.platformFee)} (15%)
            </p>
          </div>

          {/* Confirm Button */}
          <button
            onClick={handleConfirm}
            className="w-full bg-green-500 hover:bg-green-600 text-white font-black py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <FaCheck className="w-5 h-5" />
            CONFIRMAR E SOLICITAR ENTREGADOR
          </button>
        </div>
      </div>
    );
  }

  // ── Form screen ──
  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setView('client-dashboard')}
            className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center hover:bg-slate-100 transition-colors"
          >
            <FaArrowLeft className="w-4 h-4 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900">Nova Corrida</h1>
            <p className="text-sm text-slate-500">Preencha os detalhes da entrega</p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm space-y-6">
          {/* Origin */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
              <FaMapMarkerAlt className="w-3.5 h-3.5 text-primary" />
              Origem (Retirada)
            </label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="Ex: Rua das Flores, 123, Centro, Araguaína-TO"
              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-primary focus:bg-white outline-none transition-all text-slate-900"
            />
          </div>

          {/* Destination */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
              <FaFlag className="w-3.5 h-3.5 text-green-500" />
              Destino (Entrega)
            </label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Ex: Av. Filadélfia, 456, Vila Baiana, Araguaína-TO"
              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-primary focus:bg-white outline-none transition-all text-slate-900"
            />
          </div>

          {/* Cargo Type */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
              <FaBox className="w-3.5 h-3.5 text-secondary" />
              Tipo de Carga
            </label>
            <div className="grid grid-cols-2 gap-3">
              {CARGO_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setCargoType(opt.value)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all ${
                    cargoType === opt.value
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="text-2xl mb-1">{opt.icon}</div>
                  <p className="text-xs font-bold text-slate-700">{opt.label}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {(CARGO_MULTIPLIERS[opt.value] ?? 1) > 1
                      ? `+${(((CARGO_MULTIPLIERS[opt.value] ?? 1) - 1) * 100).toFixed(0)}%`
                      : 'Sem acréscimo'}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
              <FaFileAlt className="w-3.5 h-3.5 text-blue-500" />
              Descrição (opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Pizza G Calabresa. Entregar para João na portaria."
              rows={3}
              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-primary focus:bg-white outline-none resize-none transition-all text-slate-900"
            />
            <p className="text-xs text-slate-400 mt-1.5">💡 Quanto mais detalhes, melhor para o entregador!</p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4">
              <p className="text-sm text-red-700 font-semibold">{error}</p>
            </div>
          )}

          {/* Calculate Button */}
          <button
            onClick={handleCalculate}
            disabled={calculating || !origin || !destination || !cargoType}
            className={`w-full py-4 rounded-2xl font-black text-white shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.98] ${
              calculating || !origin || !destination || !cargoType
                ? 'bg-slate-300 cursor-not-allowed'
                : 'bg-gradient-to-r from-primary to-orange-600 hover:shadow-xl shadow-primary/30'
            }`}
          >
            {calculating ? (
              <>
                <FaSpinner className="w-4 h-4 animate-spin" />
                Calculando...
              </>
            ) : (
              <>
                <FaCalculator className="w-4 h-4" />
                CALCULAR PREÇO DA CORRIDA
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
