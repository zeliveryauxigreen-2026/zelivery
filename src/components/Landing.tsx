import { useState } from 'react';
import { FaLeaf, FaBolt, FaBox, FaUserTie, FaBiking, FaWhatsapp } from 'react-icons/fa';
import { useAppStore } from '../store';

const WA_SUPORTE = "https://wa.me/5566999917102?text=Ol%C3%A1%21%20Preciso%20de%20suporte%20com%20o%20Zelivery.%20%F0%9F%93%A6";
const WA_IGREEN  = "https://wa.me/5566999917102?text=Ol%C3%A1%21%20Vim%20a%20respeito%20da%20iGreen%20Energia%20Renov%C3%A1vel.%20Gostaria%20de%20saber%20como%20funciona%21%20%E2%98%80%EF%B8%8F";

const FEATURES = [
  {
    icon: FaBolt,
    title: 'Super Rápido',
    desc: 'Logística inteligente para o seu dia a dia. Planeje suas entregas semanais ou mensais e garanta prioridade total do grupo zelivery.',
    bg: 'bg-primary/10',
    color: 'text-primary',
  },
  {
    icon: FaLeaf,
    title: 'Dinheiro de volta na conta ⚡',
    desc: 'Conecte sua conta de luz na iGreen pelo nosso app e ganhe de 10% a 15% de desconto todo mês. Sem obra, sem taxa, só desconto real.',
    bg: 'bg-green-400/10',
    color: 'text-green-400',
  },
  {
    icon: FaBox,
    title: 'Precisando agora?',
    desc: 'Sem tempo de buscar? O Zelivery é o seu braço direito em Araguaína — a gente vai por você e resolve qualquer correria do dia a dia.',
    bg: 'bg-secondary/10',
    color: 'text-secondary',
  },
];

function ProfileCard({
  onClick, icon: Icon, title, description, buttonText, gradient, accentColor, borderColor,
}: {
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  buttonText: string;
  gradient: string;
  accentColor: string;
  borderColor: string;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <button
      onClick={onClick}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
      onMouseEnter={() => setPressed(true)}
      onMouseLeave={() => setPressed(false)}
      aria-label={`${buttonText} como ${title}`}
      className={`relative w-full text-left rounded-[28px] p-7 border transition-all duration-200 ${
        pressed ? `bg-white/10 ${borderColor} -translate-y-1 shadow-xl` : 'bg-white/5 border-white/10'
      }`}
    >
      <div className={`absolute inset-0 rounded-[28px] bg-gradient-to-br ${gradient} transition-opacity duration-200 ${pressed ? 'opacity-100' : 'opacity-0'}`} />
      <div className="relative z-10">
        <div style={{ width: 52, height: 52 }}
          className={`rounded-2xl bg-gradient-to-br ${gradient.replace('/5', '/80')} flex items-center justify-center mb-5 shadow-md transition-transform duration-200 ${pressed ? 'scale-110' : 'scale-100'}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <h3 className="font-black text-2xl mb-2 text-white">{title}</h3>
        <p className="text-sm text-slate-300 mb-7 leading-relaxed">{description}</p>
        <span className={`font-black text-xs uppercase tracking-widest ${accentColor} flex items-center gap-2`}>
          {buttonText}
          <svg className={`w-4 h-4 transition-transform duration-200 ${pressed ? 'translate-x-1' : ''}`} viewBox="0 0 24 24" fill="none">
            <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
    </button>
  );
}

export function Landing() {
  const setView = useAppStore((s) => s.setView);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">

      {/* HERO */}
      <header className="w-full h-48 sm:h-[320px] md:h-[420px] lg:h-[560px] bg-cover bg-center"
        style={{ backgroundImage: "url('/hero.jpg')", backgroundPosition: 'center 20%' }} role="banner" />

      {/* INTRO */}
      <div className="px-6 pt-10 pb-16 max-w-3xl mx-auto text-center">
        <img src="/html.png" alt="Logo Zelivery" className="w-28 h-auto mx-auto mb-3" />
        <span className="font-black text-5xl sm:text-6xl lg:text-7xl tracking-tight bg-gradient-to-r from-primary via-orange-400 to-secondary bg-clip-text text-transparent block mb-4">
          zelivery
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-tight mb-5">
          entrega de bicicleta rápida
        </h1>
        <p className="text-lg sm:text-xl text-slate-300 leading-relaxed">
          Peça sua entrega agora e tenha seus produtos transportados de forma ecológica, rápida e econômica em Araguaína-TO.
        </p>
      </div>

      {/* FEATURES */}
      <section className="px-6 pb-20 max-w-5xl lg:max-w-7xl mx-auto" aria-label="Diferenciais">
        <div className="grid sm:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-white/5 border border-white/10 rounded-3xl p-6 transition-colors hover:bg-white/8">
              <div className={`w-11 h-11 ${f.bg} rounded-xl flex items-center justify-center mb-4`}>
                <f.icon className={`w-5 h-5 ${f.color}`} />
              </div>
              <h3 className="font-bold text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* IGREEN BANNER */}
      <section className="px-6 pb-16 max-w-5xl mx-auto">
        <a href={WA_IGREEN} target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-between bg-gradient-to-r from-green-600 to-emerald-500 rounded-3xl p-6 hover:opacity-90 active:scale-[0.98] transition-all">
          <div>
            <p className="text-green-100 text-xs font-bold uppercase tracking-widest mb-1">Parceiro</p>
            <h3 className="text-white font-black text-xl">iGreen Energia Renovável</h3>
            <p className="text-green-100 text-sm mt-1">Economize até 15% na conta de luz. Toque para saber mais!</p>
          </div>
          <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center shrink-0 ml-4">
            <FaWhatsapp className="w-7 h-7 text-white" />
          </div>
        </a>
      </section>

      {/* CADASTRO */}
      <section className="px-6 pb-20 max-w-5xl lg:max-w-7xl mx-auto" aria-label="Cadastro">
        <h2 className="text-3xl lg:text-4xl font-black text-center mb-10">
          Escolha seu <span className="text-primary">perfil</span>
        </h2>
        <div className="grid sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
          <ProfileCard
            onClick={() => setView('client-register')}
            icon={FaUserTie} title="Cliente"
            description="Solicite entregas rápidas de bicicleta e receba em minutos com segurança."
            buttonText="Cadastre-se" gradient="from-primary/80 to-transparent"
            accentColor="text-primary" borderColor="border-primary/40"
          />
          <ProfileCard
            onClick={() => setView('register')}
            icon={FaBiking} title="Entregador"
            description="Ganhe dinheiro pedalando e fazendo entregas pela cidade."
            buttonText="Cadastre-se" gradient="from-secondary/80 to-transparent"
            accentColor="text-secondary" borderColor="border-secondary/40"
          />
        </div>
      </section>

      {/* LOGIN */}
      <section className="px-6 pb-24 max-w-5xl mx-auto" aria-label="Login">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-black text-white mb-1">Bem-vindo de volta</h2>
          <p className="text-slate-400 text-sm">Acesse sua conta e continue</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-5 max-w-2xl mx-auto">
          <ProfileCard
            onClick={() => setView('client-login')}
            icon={FaUserTie} title="Entrar como Cliente"
            description="Acesse sua conta e acompanhe suas entregas."
            buttonText="Entrar" gradient="from-primary/80 to-transparent"
            accentColor="text-primary" borderColor="border-primary/40"
          />
          <ProfileCard
            onClick={() => setView('login')}
            icon={FaBiking} title="Entrar como Entregador"
            description="Acesse sua conta e receba novos pedidos."
            buttonText="Entrar" gradient="from-secondary/80 to-transparent"
            accentColor="text-secondary" borderColor="border-secondary/40"
          />
        </div>
      </section>

      {/* BOTÃO SUPORTE FLUTUANTE */}
      <a href={WA_SUPORTE} target="_blank" rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-green-500 hover:bg-green-600 active:bg-green-700 rounded-full flex items-center justify-center shadow-lg transition-colors"
        aria-label="Suporte WhatsApp">
        <FaWhatsapp className="w-7 h-7 text-white" />
      </a>

    </div>
  );
}