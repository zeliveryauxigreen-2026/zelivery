import { useState, useEffect } from 'react';
import { FaArrowLeft, FaStar } from 'react-icons/fa';
import { supabase } from '../../lib/supabase';

interface ClientProfileProps {
  userId: string;
  onBack: () => void;
}

interface Client {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  rating?: number;
  completed_orders?: number;
}

export function ClientProfile({ userId, onBack }: ClientProfileProps) {
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClient = async () => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('id, full_name, avatar_url, bio, rating, completed_orders')
          .eq('id', userId)
          .eq('role', 'CLIENT')
          .single();

        if (error) throw error;
        setClient(data);
      } catch (err) {
        console.error('Erro ao carregar perfil:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchClient();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f172a] p-4 flex items-center justify-center">
        <p className="text-slate-400">Carregando perfil...</p>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="min-h-screen bg-[#0f172a] p-4">
        <button onClick={onBack} className="text-slate-400 mb-4 flex items-center gap-2 hover:text-white">
          <FaArrowLeft /> Voltar
        </button>
        <p className="text-slate-400">Cliente não encontrado</p>
      </div>
    );
  }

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
          {client.avatar_url ? (
            <img 
              src={client.avatar_url} 
              alt={client.full_name}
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
          <h1 className="text-3xl font-black text-white mb-1">{client.full_name}</h1>
          {client.rating && (
            <div className="flex items-center gap-2 text-yellow-400">
              <FaStar size={16} />
              <span className="font-semibold">{client.rating.toFixed(1)}</span>
              {client.completed_orders && (
                <span className="text-slate-400 text-sm">· {client.completed_orders} entregas</span>
              )}
            </div>
          )}
        </div>

        {/* Bio */}
        {client.bio && (
          <p className="text-slate-200 text-base leading-relaxed">{client.bio}</p>
        )}
      </div>

      {/* Nota importante */}
      <p className="text-xs text-slate-500 text-center">
        💡 Email e dados sensíveis nunca são mostrados publicamente
      </p>
    </div>
  );
}
