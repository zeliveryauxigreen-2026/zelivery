import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import toast from 'react-hot-toast';

interface RatingModalProps {
  rideId: string;
  ratedUserId: string; // ID do usuário sendo avaliado
  isOpen: boolean;
  onClose: () => void;
  userType: 'client' | 'deliverer';
}

export function RatingModal({ rideId, ratedUserId, isOpen, onClose, userType }: RatingModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (rating < 1) {
      toast.error('Selecione uma estrela para avaliar.');
      return;
    }

    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Usuário não autenticado');

      const { error } = await supabase.from('ratings').insert([
        {
          ride_id: rideId,
          rater_id: userData.user.id,
          rated_user_id: ratedUserId,
          rating,
          comment: comment || null,
          rater_type: userType,
          created_at: new Date().toISOString(),
        },
      ]);

      if (error) throw error;

      toast.success('Avaliação enviada!');
      setRating(0);
      setComment('');
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao enviar avaliação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-slate-800 rounded-2xl p-6 max-w-sm w-full">
        <h3 className="text-xl font-black text-white mb-4">Como foi a entrega?</h3>

        {/* Seletor de estrelas */}
        <div className="flex gap-2 justify-center mb-6">
          {[1, 2, 3, 4, 5, 6, 7].map((star) => (
            <button
              key={star}
              onClick={() => setRating(star)}
              className={`text-3xl transition-transform hover:scale-110 ${
                star <= rating ? 'scale-110' : 'opacity-40'
              }`}
            >
              ⭐
            </button>
          ))}
        </div>

        {/* Campo de comentário */}
        <div className="mb-4">
          <textarea
            placeholder="Deixe um comentário (opcional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={200}
            className="w-full bg-slate-700 text-white placeholder-slate-500 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
            rows={3}
          />
          <p className="text-slate-500 text-xs mt-1">{comment.length}/200</p>
        </div>

        {/* Botões */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={loading}
            className="flex-1"
          >
            Pular
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleSubmit}
            loading={loading}
            className="flex-1"
          >
            Enviar
          </Button>
        </div>
      </div>
    </div>
  );
}
