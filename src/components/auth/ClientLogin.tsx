import { useState } from 'react';
import { FaUserTie, FaEnvelope, FaLock, FaArrowLeft, FaSignInAlt, FaEye, FaEyeSlash } from 'react-icons/fa';
import { useAppStore } from '../../store';
import { loginUser } from '../../services/auth.service';
import { useToast } from '../ui/Toast';

export function ClientLogin() {
  const { setView, setCurrentUser, setIsLoading } = useAppStore();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    await handleLoginWith(email, password);
  };

  const handleLoginWith = async (emailParam: string, passwordParam: string) => {
    if (!emailParam || !passwordParam) {
      setError('Preencha todos os campos');
      return;
    }
    setLoading(true);
    setIsLoading(true);
    setError('');
    try {
      const user = await loginUser(emailParam, passwordParam);
      setCurrentUser(user);
      toast('Login realizado com sucesso!', 'success');
      if (user.role === 'CLIENT') {
        setView('client-dashboard');
      } else {
        throw new Error('Esta conta não é de cliente');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'E-mail ou senha incorretos';
      setError(message);
      toast(message, 'error');
    } finally {
      setLoading(false);
      setIsLoading(false);
    }
  };

  // demo quick login removed

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <button
          onClick={() => setView('landing')}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-8 transition-colors"
        >
          <FaArrowLeft className="w-4 h-4" />
          <span className="text-base font-semibold">Voltar</span>
        </button>

        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center mx-auto mb-4">
              <FaUserTie className="w-8 h-8 text-white" />
            </div>
            <div className="mb-2">
              <p className="text-xs text-primary font-semibold">Voltando para o dashboard...</p>
            </div>
            <h1 className="text-3xl font-black text-white">Entrar como Cliente</h1>
            <p className="text-base text-slate-300 mt-1">Solicite entregas rápidas de bicicleta e receba em minutos com segurança.</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                <FaEnvelope className="w-3.5 h-3.5 text-primary" />
                E-mail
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
              <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                <FaLock className="w-3.5 h-3.5 text-primary" />
                Senha
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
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

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3 text-center">
                <p className="text-base text-red-400 font-semibold">{error}</p>
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-primary to-orange-600 rounded-2xl font-black text-white shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="animate-pulse">Entrando...</span>
              ) : (
                <>
                  <FaSignInAlt className="w-4 h-4" />
                  ENTRAR
                </>
              )}
            </button>
          </div>

          {/* demo access removed */}
        </div>
      </div>
    </div>
  );
}
