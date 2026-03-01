import { useEffect } from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import { useAppStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';

interface PendingApprovalProps {
  phone?: string;
}

const OWNER_WHATSAPP = import.meta.env.VITE_OWNER_WHATSAPP || '5566999917102';
const WA_APROVACAO = "https://wa.me/5566999917102?text=Ol%C3%A1%21%20Acabei%20de%20me%20cadastrar%20como%20entregador%20no%20Zelivery.%20Pode%20aprovar%20meu%20cadastro%3F%20%F0%9F%9A%B4";

export function PendingApproval({ phone }: PendingApprovalProps) {
  const { clearSession, currentUser, setCurrentUser, setView } = useAppStore();

  // Realtime — detecta quando approved muda para true no banco
  // Entregador não precisa fazer nada — vai pro dashboard automaticamente
  useEffect(() => {
    if (!currentUser?.id) return;

    const channel = supabase
      .channel(`user_approval_${currentUser.id}`)
      .on('postgres_changes', {
        event:  'UPDATE',
        schema: 'public',
        table:  'users',
        filter: `id=eq.${currentUser.id}`,
      }, (payload) => {
        if (payload.new?.approved === true) {
          // Atualiza o store com approved: true e redireciona
          setCurrentUser({ ...currentUser, approved: true });
          setView('deliverer-dashboard');
        }
      })
      .subscribe();

    return () => { channel.unsubscribe(); };
  }, [currentUser?.id]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    clearSession();
  };

  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
      <div className="max-w-sm w-full text-center">
        <div className="text-6xl mb-4">⏳</div>
        <h2 className="text-white font-black text-2xl mb-3">Cadastro em análise</h2>
        <p className="text-slate-400 mb-8">
          Seu cadastro está sendo analisado. Em breve você receberá uma
          confirmação pelo WhatsApp{phone ? ` (${phone})` : ''}.
        </p>

        <div className="flex gap-3">
          <Button variant="outline" size="lg" onClick={handleLogout} className="flex-1">
            Sair
          </Button>
          <a
            href={WA_APROVACAO}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white rounded-2xl font-bold transition-colors"
          >
            <FaWhatsapp className="w-4 h-4" />
            Contato
          </a>
        </div>

        <p className="text-slate-600 text-xs mt-6">
          Você será redirecionado automaticamente após aprovação.
        </p>
      </div>
    </div>
  );
}