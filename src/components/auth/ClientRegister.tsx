import { useState } from 'react';
import { FaEye, FaEyeSlash, FaWhatsapp } from 'react-icons/fa';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { validators } from '../../utils/validators';
import { maskPhone, unMask, validatePhone } from '../../utils/masks';
import toast from 'react-hot-toast';

export function ClientRegister() {
  const { setView, setCurrentUser } = useAppStore();
  const [loading, setLoading]           = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [avatarFile, setAvatarFile]     = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [errors, setErrors]             = useState<Record<string, string>>({});
  const [registered, setRegistered]     = useState(false);

  // form.bio removido — não existia no state e causava referência undefined
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const set = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: field === 'phone' ? maskPhone(value) : value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!avatarFile)                        errs.avatar    = 'Foto de perfil obrigatória';
    if (!form.full_name.trim())             errs.full_name = 'Nome completo obrigatório';
    if (!validators.email(form.email))      errs.email     = 'Email inválido';
    if (!validatePhone(form.phone))         errs.phone     = 'Telefone inválido (10-11 dígitos)';
    if (!validators.password(form.password)) errs.password = 'Mínimo 6 caracteres';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      // 1. Criar conta Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.full_name,
            phone:     unMask(form.phone),
            role:      'CLIENT',
          },
        },
      });
      if (authError) throw new Error(authError.message);
      const userId = authData.user?.id;
      if (!userId) throw new Error('Erro ao criar usuário');

      // 2. Upload da foto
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
        } catch { /* foto opcional — continua sem ela */ }
      }

      // 3. Salvar no banco — sem form.bio, sem campos inexistentes
      const phoneClean = unMask(form.phone);
      const { error: dbError } = await supabase.from('users').upsert({
        id:         userId,
        email:      form.email,
        full_name:  form.full_name,
        phone:      phoneClean,
        role:       'CLIENT',
        approved:   true,
        avatar_url: avatarUrl ?? null,
        bio:        null,
        city:       'Araguaína',
        state:      'TO',
      } as any, { onConflict: 'id' });
      if (dbError) throw new Error(`Erro BD: ${dbError.message}`);

      // 4. Login automático
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: form.email, password: form.password,
      });
      if (loginError) throw new Error(loginError.message);

      toast.success('Cadastro realizado! Bem-vindo à Zelivery 🎉');
      // Seta currentUser no store antes de mostrar tela de confirmação
      setCurrentUser({
        id:        userId,
        email:     form.email,
        role:      'CLIENT',
        fullName:  form.full_name,
        phone:     phoneClean,
        approved:  true,
        balance:   0,
        createdAt: new Date().toISOString(),
      });
      setRegistered(true);
    } catch (err: any) {
      const msg = err?.message ?? 'Erro desconhecido';
      if (msg.includes('already') || msg.includes('duplicate')) {
        toast.error('Este email já está cadastrado.');
      } else {
        toast.error('Erro no cadastro: ' + msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Tela de confirmação após cadastro bem-sucedido
  if (registered) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="max-w-sm w-full text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-white font-black text-2xl mb-3">Cadastro confirmado!</h2>
          <p className="text-slate-400 mb-6">
            Você está pronto para solicitar entregas. Acesse o dashboard para começar.
          </p>
          <div className="flex gap-3">
            <Button variant="primary" size="lg"
              onClick={() => setView('client-dashboard')} className="flex-1">
              Entrar no Dashboard
            </Button>
            <a href="https://wa.me/5566999917102" target="_blank" rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white rounded-2xl font-bold transition-colors">
              <FaWhatsapp className="w-4 h-4" />
              Suporte
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">
      <button onClick={() => setView('landing')}
        className="text-slate-400 mb-4 flex items-center gap-2 hover:text-white active:opacity-70">
        ← Voltar
      </button>
      <h1 className="text-2xl font-black text-white mb-1">Solicite Entregas</h1>
      <p className="text-slate-400 text-sm mb-6">Cadastre-se como cliente da Zelivery</p>

      <div className="space-y-4">
        {/* Foto */}
        <div className="flex flex-col items-center gap-3 mb-6">
          <div className="relative">
            <div className="w-28 h-28 rounded-full bg-slate-700 overflow-hidden border-2 border-slate-600">
              {avatarPreview
                ? <img src={avatarPreview} alt="avatar" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-5xl">📷</div>}
            </div>
            <label className="absolute bottom-0 right-0 bg-[#FF6B35] rounded-full w-10 h-10 flex items-center justify-center cursor-pointer text-white hover:bg-orange-500 transition-colors">
              ✏️
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </label>
          </div>
          {errors.avatar && <p className="text-red-400 text-xs">{errors.avatar}</p>}
          <p className="text-slate-500 text-xs">Foto de perfil <span className="text-red-400">*</span></p>
        </div>

        <Input label="Nome completo *" value={form.full_name}
          onChange={(e) => set('full_name', e.target.value)} error={errors.full_name} placeholder="Ex: Maria Silva" />

        <Input label="Email *" value={form.email}
          onChange={(e) => set('email', e.target.value)} error={errors.email} type="email" placeholder="seu@email.com" />

        <Input label="WhatsApp *" value={form.phone}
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

        <Button variant="primary" size="lg" onClick={handleRegister} loading={loading}
          disabled={!form.full_name || !form.email || !form.phone || !form.password || !avatarFile}
          className="w-full">
          {loading ? 'Cadastrando...' : 'Cadastrar como Cliente'}
        </Button>
      </div>
    </div>
  );
}