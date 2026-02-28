import { useState } from 'react';
import { FaUser, FaEnvelope, FaPhone, FaLock, FaArrowLeft, FaCheckCircle, FaUserTie, FaEye, FaEyeSlash } from 'react-icons/fa';
import { useAppStore } from '../../store';
import { registerClient } from '../../services/auth.service';
import { useToast } from '../ui/Toast';

export function ClientRegister() {
  const { setView, setCurrentUser } = useAppStore();
  const toast = useToast();

  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!firstName || !lastName || !password || !confirmPassword) {
      setError('Preencha nome, sobrenome e senha');
      return;
    }

    if (!email && !phone) {
      setError('Informe o e-mail ou telefone');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    if (password.length < 6) {
      setError('A senha deve ter no mínimo 6 caracteres');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const phoneDigits = (phone || '').replace(/\D/g, '');
      const user = await registerClient({
        email: email || `cliente-${Date.now()}@zelivery.com`,
        password,
        fullName: `${firstName} ${lastName}`,
        phone: phoneDigits,
      });
      setCurrentUser(user);
      toast('Cadastro realizado com sucesso!', 'success');
      setStep('success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao registrar';
      setError(message);
      toast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Formatters
  const formatPhone = (value: string) => {
    const d = value.replace(/\D/g, '');
    if (d.length <= 2) return d;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7, 11)}`;
  };

  

  const handleEnterDashboard = () => {
    setView('client-dashboard');
  };

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8">
            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
              <FaCheckCircle className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-3xl font-black text-white mb-3">Bem-vindo!</h2>
            <p className="text-base text-slate-300 mb-2">
              Seu cadastro foi realizado com sucesso na <span className="text-primary font-bold">Zelivery</span>!
            </p>
            <p className="text-base text-slate-400 mb-8">
              Agora você pode solicitar entregas sustentáveis de bicicleta.
            </p>

            <button
              onClick={handleEnterDashboard}
              className="w-full py-4 bg-gradient-to-r from-primary to-orange-600 rounded-2xl font-black text-white shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all flex items-center justify-center gap-2"
            >
              <FaUserTie className="w-5 h-5" />
              ACESSAR MEU PAINEL
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Back */}
        <button
          onClick={() => setView('landing')}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors"
        >
          <FaArrowLeft className="w-4 h-4" />
          <span className="text-base font-semibold">Voltar</span>
        </button>

        {/* Card */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center mx-auto mb-4">
              <FaUserTie className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-black text-white">Cadastro de Cliente</h1>
            <p className="text-base text-slate-300 mt-1">Solicite entregas sustentáveis de bicicleta</p>
          </div>

          {/* Form */}
          <div className="space-y-4">
            {/* Register Form */}
            <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-2 text-base font-bold text-slate-300 mb-2">
                      <FaUser className="w-3.5 h-3.5 text-primary" />
                      Nome
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Seu nome"
                      className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-primary focus:bg-white/10 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-base font-bold text-slate-300 mb-2">
                      <FaUser className="w-3.5 h-3.5 text-primary" />
                      Sobrenome
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Seu sobrenome"
                      className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-primary focus:bg-white/10 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-base font-bold text-slate-300 mb-2">
                    <FaEnvelope className="w-3.5 h-3.5 text-primary" />
                    E-mail (opcional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-primary focus:bg-white/10 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-base font-bold text-slate-300 mb-2">
                    <FaPhone className="w-3.5 h-3.5 text-primary" />
                    Telefone/WhatsApp (opcional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(formatPhone(e.target.value))}
                    placeholder="(63) 99999-0000"
                    className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-primary focus:bg-white/10 outline-none transition-all"
                  />
                  <p className="text-xs text-slate-400 mt-1">Informe e-mail ou telefone</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-2 text-base font-bold text-slate-300 mb-2">
                      <FaLock className="w-3.5 h-3.5 text-primary" />
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-primary focus:bg-white/10 outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/80"
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-base font-bold text-slate-300 mb-2">
                      <FaLock className="w-3.5 h-3.5 text-primary" />
                      Confirmar
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-primary focus:bg-white/10 outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/80"
                        aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3 text-center">
                    <p className="text-sm text-red-400 font-semibold">{error}</p>
                  </div>
                )}

                <button
                  onClick={handleRegister}
                  disabled={loading}
                  className="w-full py-4 bg-gradient-to-r from-primary to-orange-600 rounded-2xl font-black text-white shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                >
                  {loading ? (
                    <span className="animate-pulse">Cadastrando...</span>
                  ) : (
                    <>
                      <FaUserTie className="w-5 h-5" />
                      CADASTRAR COMO CLIENTE
                    </>
                  )}
                  </button>
          </div>
        </div>
      </div>
    </div>
  );
}
