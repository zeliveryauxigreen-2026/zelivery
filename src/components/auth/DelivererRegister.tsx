import { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { validators } from '../../utils/validators';
import { sendDelivererApprovalWhatsApp } from '../../services/whatsapp.service';
import { maskPhone, maskCPF, unMask, validateCPF, validatePhone } from '../../utils/masks';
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

  const [step, setStep] = useState(1); // 1=dados, 2=CPF+horários, 3=aguardando
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    cpf: '',
  });

  const [workHours, setWorkHours] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (field: string, value: string) => {
    let finalValue = value;
    
    // Aplicar máscaras
    if (field === 'phone') {
      finalValue = maskPhone(value);
    } else if (field === 'cpf') {
      finalValue = maskCPF(value);
    }
    
    setForm(prev => ({ ...prev, [field]: finalValue }));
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
    
    // Validar foto (obrigatória)
    if (!avatarFile) {
      errs.avatar = 'Foto de perfil obrigatória';
    }
    
    if (!form.full_name.trim()) {
      errs.full_name = 'Nome completo obrigatório';
    }
    
    if (!validators.email(form.email)) {
      errs.email = 'Email inválido';
    }
    
    if (!validators.password(form.password)) {
      errs.password = 'Mínimo 6 caracteres';
    }
    
    if (!validatePhone(form.phone)) {
      errs.phone = 'Telefone inválido (10-11 dígitos)';
    }
    
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs: Record<string, string> = {};
    
    if (!form.address.trim()) {
      errs.address = 'Endereço obrigatório';
    }
    
    if (!validateCPF(form.cpf)) {
      errs.cpf = 'CPF inválido';
    }
    
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep3 = () => {
    const errs: Record<string, string> = {};
    
    if (workHours.length === 0) {
      errs.workHours = 'Selecione pelo menos um horário';
    }
    
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateStep3()) return;

    setLoading(true);
    try {
      console.log('📝 Entregador: Iniciando cadastro...');

      // 1. Criar conta no Supabase Auth
      console.log('🔐 Criando conta de autenticação...');
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      });

      if (authError) throw new Error(`Auth error: ${authError.message}`);
      const userId = authData.user?.id;
      if (!userId) throw new Error('Erro ao criar usuário - ID vazio');

      console.log('✅ Conta criada:', userId);

      // 2. Upload obrigatório da foto
      let avatarUrl: string | null = null;
      if (avatarFile) {
        try {
          console.log('📸 Fazendo upload da foto...');
          const ext = avatarFile.name.split('.').pop();
          const path = `avatars/${userId}.${ext}`;
          
          const { error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(path, avatarFile, { upsert: true });

          if (uploadError) {
            console.warn('⚠️ Erro upload:', uploadError);
          } else {
            const { data: urlData } = supabase.storage
              .from('avatars')
              .getPublicUrl(path);
            avatarUrl = urlData.publicUrl;
            console.log('✅ Foto enviada:', avatarUrl);
          }
        } catch (e) {
          console.warn('⚠️ Erro ao fazer upload de foto:', e);
        }
      }

      // 3. Salvar dados na tabela users
      console.log('💾 Salvando dados no banco...');
      const phoneClean = unMask(form.phone);
      const cpfClean = unMask(form.cpf);
      
      const userData = {
        id: userId,
        email: form.email,
        full_name: form.full_name,
        phone: phoneClean,
        address: form.address,
        cpf: cpfClean,
        role: 'DELIVERER',
        approved: false,
        avatar_url: avatarUrl,
        bio: '',
        work_hours: workHours.join(', '),
      };

      console.log('📋 Dados a inserir:', userData);
      const { error: dbError } = await supabase.from('users').insert([userData] as any);
      
      if (dbError) {
        console.error('❌ Erro ao inserir na tabela users:', dbError);
        throw new Error(`Erro BD: ${dbError.message}`);
      }

      console.log('✅ Dados salvos no BD');

      // 4. Login automático
      console.log('🔑 Fazendo login automático...');
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      });

      if (loginError) {
        console.error('❌ Erro ao fazer login:', loginError);
        throw new Error(`Login error: ${loginError.message}`);
      }

      console.log('✅ Login realizado com sucesso');

      // 5. Enviar notificação WhatsApp para o dono
      console.log('📱 Enviando notificação WhatsApp...');
      try {
        await sendDelivererApprovalWhatsApp({
          name: form.full_name,
          phone: form.phone,
          email: form.email,
          address: form.address,
          workHours: workHours.join(', '),
          avatarUrl: avatarUrl ?? 'Sem foto',
          userId: userId,
        });
        console.log('✅ WhatsApp enviado');
      } catch (whatsappErr) {
        console.warn('⚠️ Erro ao enviar WhatsApp (não é crítico):', whatsappErr);
      }

      // 6. Ir para tela de aguardando aprovação
      toast.success('Cadastro enviado para análise!');
      console.log('🚀 Redirecionando para tela de aprovação...');
      setStep(4);

    } catch (err: any) {
      console.error('❌ ERRO FINAL:', err);
      const errorMsg = err?.message || err?.toString() || 'Erro desconhecido';
      
      if (errorMsg?.includes('already')) {
        toast.error('Este email já está cadastrado.');
      } else if (errorMsg?.includes('duplicate')) {
        toast.error('Este email já existe. Tente outro.');
      } else if (errorMsg?.includes('Auth')) {
        toast.error('Erro ao criar conta: ' + errorMsg);
      } else if (errorMsg?.includes('Erro BD')) {
        toast.error('Erro ao salvar dados: Verifique as permissões no Supabase');
      } else {
        toast.error('Erro no cadastro: ' + errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  // PASSO 4 — Aguardando aprovação
  if (step === 4) {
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
            <p className="text-slate-400">1. Seus dados chegaram no WhatsApp do dono</p>
            <p className="text-slate-400">2. Ele vai aprovar seu cadastro</p>
            <p className="text-slate-400">3. Você receberá link do grupo para enviar documentos</p>
          </div>
          <Button variant="outline" size="lg" onClick={() => setView('login')}>
            Voltar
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
          {/* Foto de perfil — OBRIGATÓRIA */}
          <div className="flex flex-col items-center gap-3 mb-6">
            <div className="relative">
              <div className="w-28 h-28 rounded-full bg-slate-700 overflow-hidden border-2 border-slate-600">
                {avatarPreview
                  ? <img src={avatarPreview} alt="avatar" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center text-5xl">📷</div>
                }
              </div>
              <label className="absolute bottom-0 right-0 bg-[#FF6B35] rounded-full w-10 h-10 flex items-center justify-center cursor-pointer text-white hover:bg-orange-500 transition-colors">
                ✏️
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </label>
            </div>
            {errors.avatar && <p className="text-red-400 text-xs">{errors.avatar}</p>}
            <p className="text-slate-500 text-xs">Foto de perfil <span className="text-red-400">*</span></p>
          </div>

          {/* Info */}
          <div className="bg-slate-800 rounded-xl p-3 mb-2">
            <p className="text-slate-400 text-sm">
              <span className="text-white font-semibold">Passo 1/3:</span> Dados pessoais
            </p>
          </div>

          {/* Campos básicos */}
          <Input 
            label="Nome completo *" 
            value={form.full_name} 
            onChange={e => set('full_name', e.target.value)} 
            error={errors.full_name} 
            placeholder="Ex: João Silva" 
          />
          
          <Input 
            label="Email *" 
            value={form.email} 
            onChange={e => set('email', e.target.value)} 
            error={errors.email} 
            type="email" 
            placeholder="seu@email.com" 
          />

          <Input 
            label="Número (WhatsApp) *" 
            value={form.phone} 
            onChange={e => set('phone', e.target.value)} 
            error={errors.phone} 
            placeholder="(63) 9 0000-0000" 
            maxLength="15"
          />

          {/* Senha com toggle */}
          <div className="relative">
            <Input 
              label="Senha *" 
              value={form.password} 
              onChange={e => set('password', e.target.value)} 
              error={errors.password} 
              type={showPassword ? 'text' : 'password'} 
              placeholder="Mínimo 6 caracteres" 
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-8 text-slate-400 hover:text-white transition-colors"
            >
              {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
            </button>
          </div>

          <Button
            variant="primary" 
            size="lg"
            onClick={() => { if (validateStep1()) setStep(2); }}
          >
            Próximo →
          </Button>
        </div>
      )}

      {/* PASSO 2 — Endereço e CPF */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-slate-800 rounded-xl p-3 mb-4">
            <p className="text-slate-400 text-sm">
              <span className="text-white font-semibold">Passo 2/3:</span> Endereço e documentação
            </p>
          </div>

          <Input 
            label="Endereço *" 
            value={form.address} 
            onChange={e => set('address', e.target.value)} 
            error={errors.address} 
            placeholder="Rua, número, complemento" 
          />

          <Input 
            label="CPF *" 
            value={form.cpf} 
            onChange={e => set('cpf', e.target.value)} 
            error={errors.cpf} 
            placeholder="000.000.000-00" 
            maxLength="14"
          />
          <p className="text-slate-500 text-xs">⚠️ CPF será salvo em segurança e nunca mostrado publicamente</p>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
              ← Voltar
            </Button>
            <Button
              variant="primary"
              onClick={() => { if (validateStep2()) setStep(3); }}
              className="flex-1"
            >
              Próximo →
            </Button>
          </div>
        </div>
      )}

      {/* PASSO 3 — Horários */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="bg-slate-800 rounded-xl p-3 mb-4">
            <p className="text-slate-400 text-sm">
              <span className="text-white font-semibold">Passo 3/3:</span> Horários de trabalho
            </p>
          </div>

          <div>
            <p className="text-slate-300 font-semibold mb-1">Quando você quer trabalhar? *</p>
            <p className="text-slate-500 text-sm mb-3">Selecione os horários disponíveis</p>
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
            {errors.workHours && <p className="text-red-400 text-xs mt-2">{errors.workHours}</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
              ← Voltar
            </Button>
            <Button
              variant="primary"
              onClick={handleSubmit}
              loading={loading}
              disabled={workHours.length === 0}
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
