import { useState } from 'react';
import { FaEye, FaEyeSlash, FaWhatsapp } from 'react-icons/fa';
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

const APPROVE_TOKEN  = import.meta.env.VITE_APPROVE_TOKEN as string;
const OWNER_WHATSAPP = (import.meta.env.VITE_OWNER_WHATSAPP || '5566999917102').replace(/\D/g, '');
const OWNER_NUMBER   = OWNER_WHATSAPP.startsWith('55') ? OWNER_WHATSAPP : `55${OWNER_WHATSAPP}`;

function NotifyOwnerButton({ name, phone, email, address, workHours, userId }: {
  name: string; phone: string; email: string;
  address: string; workHours: string; userId: string;
}) {
  const approveUrl =
    `https://csnzrqrnmvunejdiiksg.supabase.co/functions/v1/approve-deliverer` +
    `?userId=${userId}&token=${APPROVE_TOKEN}`;

  const message = [
    '🚴 *NOVO ENTREGADOR — ZELIVERY*',
    '',
    `👤 *Nome:* ${name}`,
    `📱 *WhatsApp:* ${phone}`,
    `📧 *Email:* ${email}`,
    `📍 *Endereço:* ${address}`,
    `🕐 *Horários:* ${workHours}`,
    '',
    '👇 *Toque para APROVAR:*',
    approveUrl,
  ].join('\n');

  const waUrl = `https://wa.me/${OWNER_NUMBER}?text=${encodeURIComponent(message)}`;

  return (
    <a href={waUrl} target="_blank" rel="noopener noreferrer"
      className="w-full flex items-center justify-center gap-3 py-4 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white rounded-2xl font-black text-base transition-colors shadow-lg">
      <FaWhatsapp className="w-5 h-5" />
      Notificar Responsável
    </a>
  );
}

export function DelivererRegister() {
  const { setView, setCurrentUser, setSuppressAuthRedirect } = useAppStore();
  const [step, setStep]                 = useState(1);
  const [loading, setLoading]           = useState(false);
  const [avatarFile, setAvatarFile]     = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [workHours, setWorkHours]       = useState<string[]>([]);
  const [errors, setErrors]             = useState<Record<string, string>>({});
  const [lastUserId, setLastUserId]     = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    cpf: '',
  });

  const set = (field: string, value: string) => {
    let v = value;
    if (field === 'phone') v = maskPhone(value);
    if (field === 'cpf')   v = maskCPF(value);
    setForm((prev) => ({ ...prev, [field]: v }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const toggleHour = (hour: string) =>
    setWorkHours((prev) => prev.includes(hour) ? prev.filter((h) => h !== hour) : [...prev, hour]);

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!avatarFile)                         errs.avatar    = 'Foto de perfil obrigatória';
    if (!form.full_name.trim())              errs.full_name = 'Nome completo obrigatório';
    if (!validators.email(form.email))       errs.email     = 'Email inválido';
    if (!validators.password(form.password)) errs.password  = 'Mínimo 6 caracteres';
    if (!validatePhone(form.phone))          errs.phone     = 'Telefone inválido';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs: Record<string, string> = {};
    if (!form.address.trim()) errs.address = 'Endereço obrigatório';
    if (!validateCPF(form.cpf)) errs.cpf   = 'CPF inválido';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (workHours.length === 0) {
      setErrors({ workHours: 'Selecione pelo menos um horário' });
      return;
    }
    setLoading(true);
    // Bloqueia onAuthStateChange de sobrescrever a role durante o registro
    setSuppressAuthRedirect(true);
    try {
      // 1. Criar conta Auth
      // Passa role nos metadados — o trigger handle_new_user usa
      // COALESCE(raw_user_meta_data->>'role', 'CLIENT'), então se não
      // passar aqui o trigger cria com CLIENT e o upsert posterior não adianta
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.full_name,
            phone:     unMask(form.phone),
            role:      'DELIVERER',
          },
        },
      });
      if (authError) throw new Error(authError.message);
      const userId = authData.user?.id;
      if (!userId) throw new Error('Erro ao criar usuário');

      // 2. Upload foto
      let avatarUrl: string | null = null;
      if (avatarFile) {
        try {
          const ext  = avatarFile.name.split('.').pop();
          const path = `${userId}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from('avatars').upload(path, avatarFile, { upsert: true });
          if (!uploadError) {
            const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
            avatarUrl = urlData.publicUrl;
          }
        } catch { /* continua sem foto */ }
      }

      const phoneClean = unMask(form.phone);
      const cpfClean   = unMask(form.cpf);

      // 3. UPSERT com pequeno delay para garantir que o trigger do banco
      //    já criou a linha antes de sobrescrever a role.
      //    Sem esse delay, o trigger pode rodar APÓS o upsert e resetar para CLIENT.
      await new Promise(r => setTimeout(r, 500));

      const { error: dbError } = await supabase.from('users').upsert({
        id:         userId,
        email:      form.email,
        full_name:  form.full_name,
        phone:      phoneClean,
        cpf:        cpfClean,
        role:       'DELIVERER',
        approved:   false,
        avatar_url: avatarUrl ?? null,
        bio:        null,
        address:    form.address,
        city:       'Araguaína',
        state:      'TO',
        work_hours: workHours.join(', '),
      } as any, { onConflict: 'id' });
      if (dbError) throw new Error(`Erro BD: ${dbError.message}`);

      // 4. Setar currentUser MANUALMENTE no store com role correta
      //    ANTES de fazer signIn — isso evita que o onAuthStateChange
      //    do App.tsx chame getCurrentSession() e leia role errada do banco
      setCurrentUser({
        id:        userId,
        email:     form.email,
        role:      'DELIVERER',
        fullName:  form.full_name,
        phone:     phoneClean,
        approved:  false,  // entregador aguarda aprovação
        balance:   0,
        createdAt: new Date().toISOString(),
      });

      // 5. Login — onAuthStateChange vai disparar, mas currentUser já está
      //    setado com role=DELIVERER, então o App.tsx não vai sobrescrever
      //    (initialLoadDone ref do App.tsx bloqueia o redirect automático
      //    durante o fluxo de registro)
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      });
      if (loginError) throw new Error(loginError.message);

      // 6. Notificação WhatsApp (não-crítico)
      try {
        await sendDelivererApprovalWhatsApp({
          name: form.full_name, phone: form.phone, email: form.email,
          address: form.address, workHours: workHours.join(', '),
          avatarUrl: avatarUrl ?? 'Sem foto', userId,
        });
      } catch { /* falha silenciosa */ }

      toast.success('Cadastro enviado para análise!');
      setLastUserId(userId);
      setStep(4);
    } catch (err: any) {
      const msg = err?.message ?? 'Erro desconhecido';
      if (msg.includes('already') || msg.includes('duplicate')) {
        toast.error('Este email já está cadastrado.');
      } else {
        toast.error('Erro no cadastro: ' + msg);
      }
    } finally {
      setLoading(false);
      // Libera o onAuthStateChange após o fluxo completo
      setSuppressAuthRedirect(false);
    }
  };

  // Passo 4 — Cadastro em análise
  if (step === 4) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="max-w-sm w-full text-center">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-white font-black text-2xl mb-3">Cadastro em análise</h2>
          <p className="text-slate-400 mb-6">
            Seu cadastro está sendo analisado. Em breve você receberá uma confirmação
            pelo WhatsApp <span className="text-white font-bold">({form.phone})</span>.
          </p>
          <div className="bg-slate-800 rounded-2xl p-4 text-left text-sm space-y-3 mb-6">
            <p className="text-slate-300 font-semibold">📋 Enquanto aguarda, separe:</p>
            <ul className="text-slate-400 space-y-2">
              <li>• Foto da CNH ou RG</li>
              <li>• Comprovante de residência</li>
            </ul>
            <p className="text-slate-500 text-xs border-t border-slate-700 pt-3">
              Envie esses documentos pelo WhatsApp quando for contactado.
            </p>
          </div>
          {/* Botão direto — toque no link abre WhatsApp com mensagem e link de aprovação prontos */}
          <NotifyOwnerButton
            name={form.full_name}
            phone={form.phone}
            email={form.email}
            address={form.address}
            workHours={workHours.join(', ')}
            userId={lastUserId}
          />
          <button onClick={() => setView('login')}
            className="w-full mt-3 py-3 text-slate-400 text-sm hover:text-white active:opacity-70 transition-colors">
            Ir para login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">
      <button onClick={() => setView('login')}
        className="text-slate-400 mb-4 flex items-center gap-2 hover:text-white active:opacity-70">
        ← Voltar
      </button>
      <h1 className="text-2xl font-black text-white mb-1">Seja um Entregador</h1>
      <p className="text-slate-400 text-sm mb-6">Preencha seus dados para começar</p>

      {/* Passo 1 */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3 mb-6">
            <div className="relative">
              <div className="w-28 h-28 rounded-full bg-slate-700 overflow-hidden border-2 border-slate-600">
                {avatarPreview
                  ? <img src={avatarPreview} alt="avatar" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center text-5xl">📷</div>}
              </div>
              <label className="absolute bottom-0 right-0 bg-[#FF6B35] rounded-full w-10 h-10 flex items-center justify-center cursor-pointer text-white hover:bg-orange-500 transition-colors">
                ✏️<input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              </label>
            </div>
            {errors.avatar && <p className="text-red-400 text-xs">{errors.avatar}</p>}
            <p className="text-slate-500 text-xs">Foto de perfil <span className="text-red-400">*</span></p>
          </div>

          <div className="bg-slate-800 rounded-xl p-3">
            <p className="text-slate-400 text-sm"><span className="text-white font-semibold">Passo 1/3:</span> Dados pessoais</p>
          </div>

          <Input label="Nome completo *" value={form.full_name}
            onChange={(e) => set('full_name', e.target.value)} error={errors.full_name} placeholder="Ex: João Silva" />
          <Input label="Email *" value={form.email}
            onChange={(e) => set('email', e.target.value)} error={errors.email} type="email" placeholder="seu@email.com" />
          <Input label="Número (WhatsApp) *" value={form.phone}
            onChange={(e) => set('phone', e.target.value)} error={errors.phone}
            placeholder="(63) 9 0000-0000" maxLength={15} />

          <div className="relative">
            <Input label="Senha *" value={form.password}
              onChange={(e) => set('password', e.target.value)} error={errors.password}
              type={showPassword ? 'text' : 'password'} placeholder="Mínimo 6 caracteres" />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-8 text-slate-400 hover:text-white active:opacity-60 transition-colors">
              {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
            </button>
          </div>

          <Button variant="primary" size="lg" onClick={() => { if (validateStep1()) setStep(2); }}>
            Próximo →
          </Button>
        </div>
      )}

      {/* Passo 2 */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-slate-800 rounded-xl p-3">
            <p className="text-slate-400 text-sm"><span className="text-white font-semibold">Passo 2/3:</span> Endereço e documentação</p>
          </div>
          <Input label="Endereço *" value={form.address}
            onChange={(e) => set('address', e.target.value)} error={errors.address}
            placeholder="Rua, número, complemento" />
          <Input label="CPF *" value={form.cpf}
            onChange={(e) => set('cpf', e.target.value)} error={errors.cpf}
            placeholder="000.000.000-00" maxLength={14} />
          <p className="text-slate-500 text-xs">⚠️ CPF salvo com segurança e nunca mostrado publicamente</p>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setStep(1)} className="flex-1">← Voltar</Button>
            <Button variant="primary" onClick={() => { if (validateStep2()) setStep(3); }} className="flex-1">Próximo →</Button>
          </div>
        </div>
      )}

      {/* Passo 3 */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="bg-slate-800 rounded-xl p-3">
            <p className="text-slate-400 text-sm"><span className="text-white font-semibold">Passo 3/3:</span> Horários de trabalho</p>
          </div>
          <div>
            <p className="text-slate-300 font-semibold mb-1">Quando você quer trabalhar? *</p>
            <p className="text-slate-500 text-sm mb-3">Selecione os horários disponíveis</p>
            <div className="space-y-2">
              {WORK_HOURS.map((hour) => (
                <button key={hour} onClick={() => toggleHour(hour)}
                  className={`w-full py-3 px-4 rounded-xl text-sm font-medium border text-left transition-all active:scale-[0.98] ${
                    workHours.includes(hour)
                      ? 'bg-[#FF6B35]/20 border-[#FF6B35] text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}>
                  {workHours.includes(hour) ? '✅ ' : '○ '}{hour}
                </button>
              ))}
            </div>
            {errors.workHours && <p className="text-red-400 text-xs mt-2">{errors.workHours}</p>}
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setStep(2)} className="flex-1">← Voltar</Button>
            <Button variant="primary" onClick={handleSubmit} loading={loading}
              disabled={workHours.length === 0} className="flex-1">
              {loading ? 'Enviando...' : 'Cadastrar 🚀'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}