import { useState } from 'react';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { validators } from '../../utils/validators';
import { maskPhone, unMask, validatePhone } from '../../utils/masks';
import toast from 'react-hot-toast';

interface ClientUserData {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: 'CLIENT';
  avatar_url: string | null;
  bio: string;
  approved: boolean;
}

export function ClientRegister() {
  const { setView } = useAppStore();

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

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
    let finalValue = value;
    
    if (field === 'phone') {
      finalValue = maskPhone(value);
    }
    
    setForm(prev => ({ ...prev, [field]: finalValue }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    
    if (!avatarFile) {
      errs.avatar = 'Foto de perfil obrigatória';
    }
    
    if (!form.full_name.trim()) {
      errs.full_name = 'Nome completo obrigatório';
    }
    
    if (!validators.email(form.email)) {
      errs.email = 'Email inválido';
    }
    
    if (!validatePhone(form.phone)) {
      errs.phone = 'Telefone inválido (10-11 dígitos)';
    }
    
    if (!validators.password(form.password)) {
      errs.password = 'Mínimo 6 caracteres';
    }
    
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      console.log('📝 Cliente: Iniciando cadastro...');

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

      // 2. Upload da foto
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
            // Continua mesmo sem foto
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

      // 3. Salvar dados
      console.log('💾 Salvando dados no banco...');
      const phoneClean = unMask(form.phone);
      const userData: ClientUserData = {
        id: userId,
        email: form.email,
        full_name: form.full_name,
        phone: phoneClean,
        role: 'CLIENT',
        avatar_url: avatarUrl,
        bio: '',
        approved: true,
      };

      console.log('📋 Dados a inserir:', userData);
      const { error: dbError } = await supabase.from('users').insert([userData] as any);
      
      if (dbError) {
        console.error('❌ Erro ao inserir na tabela users:', dbError);
        throw new Error(`Erro BD: ${dbError.message}`);
      }

      console.log('✅ Dados salvos no BD');

      // 4. Login automático após cadastro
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

      // 5. Ir para dashboard
      toast.success('Cadastro realizado com sucesso!');
      console.log('🚀 Redirecionando para dashboard...');
      setView('client-dashboard');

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

  return (
    <div className="min-h-screen bg-[#0f172a] p-4 max-w-lg mx-auto">
      <button onClick={() => setView('landing')} className="text-slate-400 mb-4 flex items-center gap-2 hover:text-white">
        ← Voltar
      </button>
      <h1 className="text-2xl font-black text-white mb-1">Solicite Entregas</h1>
      <p className="text-slate-400 text-sm mb-6">Cadastre-se como cliente da Zelivery</p>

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

        {/* Campos */}
        <Input 
          label="Nome completo *" 
          value={form.full_name} 
          onChange={e => set('full_name', e.target.value)} 
          error={errors.full_name} 
          placeholder="Ex: Maria Silva" 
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
          label="WhatsApp *" 
          value={form.phone} 
          onChange={e => set('phone', e.target.value)} 
          error={errors.phone} 
          placeholder="(63) 9 0000-0000" 
          maxLength={15}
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
          onClick={handleRegister}
          loading={loading}
          disabled={!form.full_name || !form.email || !form.phone || !form.password || !avatarFile}
          className="w-full"
        >
          {loading ? 'Cadastrando...' : 'Cadastrar como Cliente'}
        </Button>
      </div>
    </div>
  );
}
