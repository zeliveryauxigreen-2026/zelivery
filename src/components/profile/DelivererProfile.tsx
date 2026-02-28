import { useState, useEffect } from 'react';
import { FaArrowLeft, FaMapMarkerAlt, FaClock, FaStar } from 'react-icons/fa';
import { supabase } from '../../lib/supabase';

interface DelivererProfileProps {
  userId: string;
  onBack: () => void;
}

interface Deliverer {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  work_hours: string;
  rating?: number;
  completed_orders?: number;
}

export function DelivererProfile({ userId, onBack }: DelivererProfileProps) {
  const [deliverer, setDeliverer] = useState<Deliverer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDeliverer = async () => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('id, full_name, avatar_url, bio, work_hours, rating, completed_orders')
          .eq('id', userId)
          .eq('role', 'DELIVERER')
          .single();

        if (error) throw error;
        setDeliverer(data);
      } catch (err) {
        console.error('Erro ao carregar perfil:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDeliverer();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] p-4 flex items-center justify-center">
        <p className="text-slate-400">Carregando perfil...</p>
      </div>
    );
  }

  if (!deliverer) {
    return (
      <div className="min-h-screen bg-[#0f172a] p-4">
        <button onClick={onBack} className="text-slate-400 mb-4 flex items-center gap-2 hover:text-white">
          <FaArrowLeft /> Voltar
        </button>
        <p className="text-slate-400">Entregador não encontrado</p>
      </div>
    );
  }

  const workHoursArray = deliverer.work_hours ? deliverer.work_hours.split(', ') : [];

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-2xl mx-auto">
      {/* Header */}
      <button 
        onClick={onBack} 
        className="text-slate-400 mb-6 flex items-center gap-2 hover:text-white transition-colors"
      >
        <FaArrowLeft size={16} /> Voltar
      </button>

      {/* Foto em destaque */}
      <div className="mb-6">
        <div className="w-full aspect-square rounded-3xl overflow-hidden bg-slate-800 border-2 border-slate-700">
          {deliverer.avatar_url ? (
            <img 
              src={deliverer.avatar_url} 
              alt={deliverer.full_name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-6xl text-slate-600">
              👤
            </div>
          )}
        </div>
      </div>

      {/* Info Card */}
      <div className="bg-slate-800 rounded-2xl p-6 space-y-4 mb-6">
        {/* Nome + Rating */}
        <div>
          <h1 className="text-3xl font-black text-white mb-1">{deliverer.full_name}</h1>
          {deliverer.rating && (
            <div className="flex items-center gap-2 text-yellow-400">
              <FaStar size={16} />
              <span className="font-semibold">{deliverer.rating.toFixed(1)}</span>
              {deliverer.completed_orders && (
                <span className="text-slate-400 text-sm">· {deliverer.completed_orders} entregas</span>
              )}
            </div>
          )}
        </div>

        {/* Bio */}
        {deliverer.bio && (
          <p className="text-slate-200 text-base leading-relaxed">{deliverer.bio}</p>
        )}

        {/* Horários */}
        {workHoursArray.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-slate-300 font-semibold mb-2">
              <FaClock size={16} className="text-[#FF6B35]" />
              Disponibilidade
            </div>
            <ul className="space-y-1">
              {workHoursArray.map(hour => (
                <li key={hour} className="text-slate-400 text-sm">
                  ✓ {hour}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* CTA - Solicitar entrega (futuro) */}
      <button className="w-full py-4 bg-[#FF6B35] text-white font-bold rounded-2xl hover:bg-orange-600 transition-colors">
        📦 Solicitar Entrega com {deliverer.full_name.split(' ')[0]}
      </button>

      {/* Nota importante */}
      <p className="text-xs text-slate-500 text-center mt-4">
        💡 CPF e dados sensíveis nunca são mostrados publicamente
      </p>
    </div>
  );
}
