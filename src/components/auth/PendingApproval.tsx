import { useAppStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';

interface PendingApprovalProps {
  phone?: string;
}

export function PendingApproval({ phone }: PendingApprovalProps) {
  const { setView } = useAppStore();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setView('landing');
  };

  return (
    <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
      <div className="max-w-sm w-full text-center">
        <div className="text-6xl mb-4">⏳</div>
        <h2 className="text-white font-black text-2xl mb-3">Cadastro em análise</h2>
        <p className="text-slate-400 mb-6">
          Seu cadastro está sendo analisado. Em breve você receberá uma
          confirmação pelo WhatsApp{phone ? ` (${phone})` : ''}.
        </p>
        <div className="bg-slate-800 rounded-2xl p-4 text-sm text-slate-400 text-left space-y-2 mb-6">
          <p>📋 Enquanto aguarda, separe:</p>
          <p>• Foto da CNH ou RG</p>
          <p>• Comprovante de residência</p>
          <p className="text-slate-500 text-xs pt-1">
            Envie esses documentos pelo WhatsApp quando for contactado.
          </p>
        </div>
        <Button variant="outline" size="lg" onClick={handleLogout}>
          Sair
        </Button>
      </div>
    </div>
  );
}
