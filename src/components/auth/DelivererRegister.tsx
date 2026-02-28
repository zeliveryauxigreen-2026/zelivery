import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Spinner } from '../ui/Spinner';
import { validators } from '../../utils/validators';
import { sendDelivererApprovalWhatsApp } from '../../services/whatsapp.service';
import toast from 'react-hot-toast';

const WORK_HOURS = [
  'Manhã (6h–12h)',
  'Tarde (12h–18h)',
  'Noite (18h–22h)',
  'Fim de semana',
  'Horário flexível',
];

export function DelivererRegister() {
  const { setView } = useAppStore();

  const [step, setStep] = useState(1); // 1=dados pessoais, 2=horários, 3=aguardando
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name:   '',
    email:       '',
    password:    '',
    phone:       '',
    address:     '',
    neighborhood:'',
    city:        'Araguaína',
    state:       'TO',
  });

  const [workHours, setWorkHours] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const toggleHour = (hour: string) => {
    setWorkHours(prev =>
      prev.includes(hour) ? prev.filter(h => h !== hour) : [...prev, hour]
    );
  };

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!form.full_name.trim())       errs.full_name    = 'Nome obrigatório';
    if (!validators.email(form.email)) errs.email       = 'Email inválido';
    if (!validators.password(form.password)) errs.password = 'Mínimo 6 caracteres';
    if (!validators.phone(form.phone)) errs.phone       = 'Telefone inválido (10-11 dígitos)';
    if (!form.address.trim())          errs.address     = 'Endereço obrigatório';
    if (!form.neighborhood.trim())     errs.neighborhood = 'Bairro obrigatório';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (workHours.length === 0) {
      toast.error('Selecione pelo menos um horário de trabalho.');
      return;
    }

    setLoading(true);
    try {
      // 1. Criar conta no Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      });

      if (authError) throw authError;
      const userId = authData.user?.id;
      if (!userId) throw new Error('Erro ao criar usuário');

      // 2. Upload da foto de perfil (se fornecida)
      let avatarUrl: string | null = null;
      if (avatarFile) {
        try {
          const ext = avatarFile.name.split('.').pop();
          const path = `avatars/${userId}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(path, avatarFile, { upsert: true });

          if (!uploadError) {
            const { data: urlData } = supabase.storage
              .from('avatars')
              .getPublicUrl(path);
            avatarUrl = urlData.publicUrl;
          }
        } catch (e) {
          console.warn('Erro ao fazer upload de foto (não crítico):', e);
        }
      }

      // 3. Salvar dados na tabela users
      const phoneClean = form.phone.replace(/\D/g, '');
      const userData = {
        id:           userId,
        email:        form.email,
        full_name:    form.full_name,
        phone:        phoneClean,
        role:         'DELIVERER',
        approved:     false,            // ← aguarda aprovação manual
        avatar_url:   avatarUrl,
        address:      `${form.address}, ${form.neighborhood}`,
        city:         form.city,
        state:        form.state,
        work_hours:   workHours.join(', '),
      };

      const { error: dbError } = await supabase.from('users').insert([userData]);
      if (dbError) throw dbError;

      // 4. Enviar notificação WhatsApp para o dono
      await sendDelivererApprovalWhatsApp({
        name:       form.full_name,
        phone:      form.phone,
        email:      form.email,
        address:    `${form.address}, ${form.neighborhood}, ${form.city}-${form.state}`,
        workHours:  workHours.join(', '),
        avatarUrl:  avatarUrl ?? 'Sem foto',
        userId:     userId,
      });

      // 5. Mostrar tela de aguardando aprovação
      setStep(3);

    } catch (err: any) {
      console.error(err);
      if (err.message?.includes('already registered')) {
        toast.error('Este email já está cadastrado.');
      } else if (err.message?.includes('duplicate')) {
        toast.error('Este email já existe. Tente outro.');
      } else {
        toast.error('Erro no cadastro. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  // PASSO 3 — Aguardando aprovação
  if (step === 3) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="max-w-sm w-full text-center">
          <div className="text-6xl mb-4">⏳</div>
          <h2 className="text-white font-black text-2xl mb-3">Cadastro enviado!</h2>
          <p className="text-slate-400 mb-4">
            Seus dados foram enviados para análise. Você receberá uma confirmação
            em breve pelo WhatsApp <span className="text-white font-bold">({form.phone})</span>.
          </p>
          <div className="bg-slate-800 rounded-2xl p-4 text-left text-sm space-y-2 mb-6">
            <p className="text-slate-400">📋 <span className="text-white">O que acontece agora:</span></p>
            <p className="text-slate-400">1. Seus dados chegaram no WhatsApp do responsável</p>
            <p className="text-slate-400">2. Ele vai analisar e aprovar seu cadastro</p>
            <p className="text-slate-400">3. Você recebe confirmação e já pode trabalhar</p>
          </div>
          <Button variant="outline" size="lg" onClick={() => setView('login')}>
            Voltar ao início
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">
      <button onClick={() => setView('login')} className="text-slate-400 mb-4 flex items-center gap-2 hover:text-white">
        ← Voltar
      </button>
      <h1 className="text-2xl font-black text-white mb-1">Seja um Entregador</h1>
      <p className="text-slate-400 text-sm mb-6">Preencha seus dados para começar</p>

      {/* PASSO 1 — Dados pessoais */}
      {step === 1 && (
        <div className="space-y-4">
          {/* Foto de perfil */}
          <div className="flex flex-col items-center gap-3 mb-4">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-slate-700 overflow-hidden border-2 border-slate-600">
                {avatarPreview
                  ? <img src={avatarPreview} alt="avatar" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center text-4xl">👤</div>
                }
              </div>
              <label className="absolute bottom-0 right-0 bg-[#FF6B35] rounded-full w-8 h-8 flex items-center justify-center cursor-pointer text-white text-sm hover:bg-orange-500 transition-colors">
                📷
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </label>
            </div>
            <p className="text-slate-500 text-xs">Foto de perfil (opcional)</p>
          </div>

          <Input label="Nome completo *"      value={form.full_name}    onChange={e => set('full_name', e.target.value)}    error={errors.full_name}    placeholder="Ex: João Silva" />
          <Input label="Email *"              value={form.email}        onChange={e => set('email', e.target.value)}        error={errors.email}        type="email" placeholder="seu@email.com" />
          <Input label="Senha *"              value={form.password}     onChange={e => set('password', e.target.value)}     error={errors.password}     type="password" placeholder="Mínimo 6 caracteres" />
          <Input label="WhatsApp / Telefone *" value={form.phone}       onChange={e => set('phone', e.target.value)}        error={errors.phone}        placeholder="(63) 9 0000-0000" />
          <Input label="Rua e número *"       value={form.address}      onChange={e => set('address', e.target.value)}      error={errors.address}      placeholder="Ex: Rua das Flores, 123" />
          <Input label="Bairro *"             value={form.neighborhood} onChange={e => set('neighborhood', e.target.value)} error={errors.neighborhood} placeholder="Ex: Setor Central" />

          <div className="flex gap-3">
            <Input label="Cidade" value={form.city}  onChange={e => set('city', e.target.value)}  className="flex-1" />
            <Input label="Estado" value={form.state} onChange={e => set('state', e.target.value)} className="w-20" />
          </div>

          <Button
            variant="primary" size="lg"
            onClick={() => { if (validateStep1()) setStep(2); }}
          >
            Próximo →
          </Button>
        </div>
      )}

      {/* PASSO 2 — Horários */}
      {step === 2 && (
        <div className="space-y-4">
          <div>
            <p className="text-slate-300 font-semibold mb-1">Horários disponíveis *</p>
            <p className="text-slate-500 text-sm mb-3">Selecione quando você pode trabalhar</p>
            <div className="space-y-2">
              {WORK_HOURS.map(hour => (
                <button
                  key={hour}
                  onClick={() => toggleHour(hour)}
                  className={`w-full py-3 px-4 rounded-xl text-sm font-medium border text-left transition-all ${
                    workHours.includes(hour)
                      ? 'bg-[#FF6B35]/20 border-[#FF6B35] text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {workHours.includes(hour) ? '✅ ' : '○ '}{hour}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
              ← Voltar
            </Button>
            <Button
              variant="primary"
              onClick={handleSubmit}
              loading={loading}
              className="flex-1"
            >
              {loading ? 'Enviando...' : 'Cadastrar 🚀'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
