import { useState } from 'react';
import {
  FaBicycle,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaLock,
  FaIdCard,
  FaArrowLeft,
  FaCheckCircle,
  FaBiking,
  FaCamera,
} from 'react-icons/fa';
import { useAppStore } from '../store';
import { MOCK_USERS } from '../services/mockData';

export function DelivererRegister() {
  const { setView, logout } = useAppStore();
  const set = useAppStore.setState;

  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasBike, setHasBike] = useState(false);
  const [hasBag, setHasBag] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    // Validations
    if (!fullName || !email || !phone || !cpf || !password || !confirmPassword) {
      setError('Preencha todos os campos obrigatórios');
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
    if (!agreeTerms) {
      setError('Você precisa aceitar os termos de uso');
      return;
    }

    setLoading(true);
    setError('');

    // Simulate network delay
    await new Promise((r) => setTimeout(r, 1200));

    setStep('success');
    setLoading(false);
  };

  const handleEnterDashboard = () => {
    // Auto-login as deliverer mock user
    const delivererUser = MOCK_USERS.find((u) => u.role === 'DELIVERER' && u.approved);
    if (delivererUser) {
      set({ currentUser: delivererUser, view: 'deliverer-dashboard' });
    }
  };

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8">
            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
              <FaCheckCircle className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-2xl font-black text-white mb-3">Cadastro Realizado! 🎉</h2>
            <p className="text-slate-400 mb-2">
              Bem-vindo à equipe <span className="text-secondary font-bold">Zelivery</span>!
            </p>
            <p className="text-sm text-slate-500 mb-8">
              Seu cadastro foi aprovado automaticamente. Você já pode começar a aceitar entregas
              e ganhar dinheiro pedalando!
            </p>

            <button
              onClick={handleEnterDashboard}
              className="w-full py-4 bg-gradient-to-r from-secondary to-cyan-600 rounded-2xl font-black text-white shadow-lg shadow-secondary/30 hover:shadow-xl hover:shadow-secondary/40 transition-all flex items-center justify-center gap-2"
            >
              <FaBiking className="w-5 h-5" />
              ACESSAR DASHBOARD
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
          <span className="text-sm font-semibold">Voltar</span>
        </button>

        {/* Card */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-secondary to-cyan-600 flex items-center justify-center mx-auto mb-4">
              <FaBiking className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-black text-white">Cadastro de Entregador</h1>
            <p className="text-sm text-slate-400 mt-1">
              Ganhe dinheiro pedalando com a Zelivery
            </p>
          </div>

          {/* Form */}
          <div className="space-y-4">
            {/* Nome Completo */}
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                <FaUser className="w-3.5 h-3.5 text-secondary" />
                Nome Completo
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Seu nome completo"
                className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-secondary focus:bg-white/10 outline-none transition-all"
              />
            </div>

            {/* Email */}
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                <FaEnvelope className="w-3.5 h-3.5 text-secondary" />
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-secondary focus:bg-white/10 outline-none transition-all"
              />
            </div>

            {/* Telefone + CPF */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                  <FaPhone className="w-3.5 h-3.5 text-secondary" />
                  Telefone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(63) 99999-0000"
                  className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-secondary focus:bg-white/10 outline-none transition-all"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                  <FaIdCard className="w-3.5 h-3.5 text-secondary" />
                  CPF
                </label>
                <input
                  type="text"
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-secondary focus:bg-white/10 outline-none transition-all"
                />
              </div>
            </div>

            {/* Senha + Confirmar */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                  <FaLock className="w-3.5 h-3.5 text-secondary" />
                  Senha
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-secondary focus:bg-white/10 outline-none transition-all"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                  <FaLock className="w-3.5 h-3.5 text-secondary" />
                  Confirmar
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-4 py-3 bg-white/5 border-2 border-white/10 rounded-2xl text-white placeholder-slate-500 focus:border-secondary focus:bg-white/10 outline-none transition-all"
                />
              </div>
            </div>

            {/* Foto (simulado) */}
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                <FaCamera className="w-3.5 h-3.5 text-secondary" />
                Foto de Perfil
              </label>
              <div className="w-full px-4 py-6 bg-white/5 border-2 border-dashed border-white/20 rounded-2xl text-center cursor-pointer hover:border-secondary/50 hover:bg-white/10 transition-all">
                <FaCamera className="w-6 h-6 text-slate-500 mx-auto mb-2" />
                <p className="text-xs text-slate-500">Clique para enviar sua foto</p>
              </div>
            </div>

            {/* Checkboxes */}
            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={hasBike}
                  onChange={(e) => setHasBike(e.target.checked)}
                  className="w-5 h-5 rounded-md bg-white/5 border-2 border-white/20 text-secondary focus:ring-secondary accent-cyan-500"
                />
                <span className="text-sm text-slate-300 group-hover:text-white transition-colors">
                  🚲 Possuo bicicleta própria
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={hasBag}
                  onChange={(e) => setHasBag(e.target.checked)}
                  className="w-5 h-5 rounded-md bg-white/5 border-2 border-white/20 text-secondary focus:ring-secondary accent-cyan-500"
                />
                <span className="text-sm text-slate-300 group-hover:text-white transition-colors">
                  🎒 Possuo bag de entrega
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="w-5 h-5 rounded-md bg-white/5 border-2 border-white/20 text-secondary focus:ring-secondary accent-cyan-500"
                />
                <span className="text-sm text-slate-300 group-hover:text-white transition-colors">
                  📋 Aceito os <span className="text-secondary underline">Termos de Uso</span> e{' '}
                  <span className="text-secondary underline">Política de Privacidade</span>
                </span>
              </label>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3 text-center">
                <p className="text-sm text-red-400 font-semibold">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              onClick={handleRegister}
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-secondary to-cyan-600 rounded-2xl font-black text-white shadow-lg shadow-secondary/30 hover:shadow-xl hover:shadow-secondary/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <span className="animate-pulse">Cadastrando...</span>
              ) : (
                <>
                  <FaBiking className="w-5 h-5" />
                  CADASTRAR COMO ENTREGADOR
                </>
              )}
            </button>
          </div>

          {/* Already have account */}
          <div className="mt-6 pt-4 border-t border-white/10 text-center">
            <p className="text-xs text-slate-500">
              Já tem conta?{' '}
              <button
                onClick={() => setView('login')}
                className="text-secondary font-bold hover:underline"
              >
                Fazer Login
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
