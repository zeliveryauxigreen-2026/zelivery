import { useState } from 'react';
import { FaBicycle, FaEnvelope, FaLock, FaArrowLeft, FaSignInAlt } from 'react-icons/fa';
import { useAppStore } from '../store';

export function Login() {
  const { login, setView } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Preencha todos os campos');
      return;
    }
    setLoading(true);
    setError('');
    // Simulate network delay
    await new Promise((r) => setTimeout(r, 600));
    const success = login(email, password);
    if (!success) {
      setError('E-mail ou senha incorretos');
    }
    setLoading(false);
  };

  const quickLogin = (email: string) => {
    setEmail(email);
    setPassword('123456');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back */}
        <button
          onClick={() => setView('landing')}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-8 transition-colors"
        >
          <FaArrowLeft className="w-4 h-4" />
          <span className="text-sm font-semibold">Voltar</span>
        </button>

        {/* Card */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center mx-auto mb-4">
              <FaBicycle className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-black text-white">Entrar</h1>
            <p className="text-sm text-slate-400 mt-1">Acesse sua conta Zelivery</p>
          </div>

          {/* Form */}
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
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-primary focus:bg-white/10 outline-none transition-all"
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3 text-center">
                <p className="text-sm text-red-400 font-semibold">{error}</p>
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

          {/* Quick Login - apenas Cliente */}
          <div className="mt-8 pt-6 border-t border-white/10">
            <p className="text-xs text-slate-500 text-center mb-4">Conta demo</p>
            <button
              onClick={() => quickLogin('cliente@zelivery.com')}
              className="w-full px-4 py-3 rounded-xl text-sm font-bold border transition-all bg-primary/20 text-primary border-primary/30 hover:bg-primary/30 flex items-center justify-center gap-2"
            >
              🎮 Entrar como Cliente Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
