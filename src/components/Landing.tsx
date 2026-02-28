import { useEffect, useRef } from 'react';
import { FaBicycle, FaLeaf, FaBolt, FaBox, FaUserTie, FaBiking } from 'react-icons/fa';
import { useAppStore } from '../store';

const FEATURES = [
  {
    icon: FaBolt,
    title: 'Super Rápido',
    desc: 'Entregas em até 40 minutos',
    bg: 'bg-primary/10',
    color: 'text-primary',
  },
  {
    icon: FaLeaf,
    title: 'Sustentável',
    desc: '100% movido a pedaladas',
    bg: 'bg-green-400/10',
    color: 'text-green-400',
  },
  {
    icon: FaBox,
    title: 'Pra Tudo',
    desc: 'Comida, documento, presente, medicamento... tudo cabe ',
    bg: 'bg-secondary/10',
    color: 'text-secondary',
  },
];

const ActionArrow = ({ color }: { color: string }) => (
  <div className="flex items-center gap-2">
    <div className={`w-6 h-[2px] ${color} group-hover:w-10 transition-all`} />
    <svg className={`w-4 h-4 ${color} transition-transform group-hover:translate-x-1`} viewBox="0 0 24 24" fill="none">
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

const ProfileCard = ({
  onClick,
  icon: Icon,
  title,
  description,
  buttonText,
  gradient,
  accentColor,
  borderHover,
}: {
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  buttonText: string;
  gradient: string;
  accentColor: string;
  borderHover: string;
}) => (
  <button
    onClick={onClick}
    className={`group relative bg-white/5 backdrop-blur-md border border-white/10 rounded-[32px] p-8 text-left hover:bg-white/10 ${borderHover} transition-all duration-300 hover:-translate-y-2 w-full`}
  >
    <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-100 transition-opacity rounded-[32px]`} />
    <div className="relative z-10">
      <div
        className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${
          gradient.includes('/5') ? gradient.replace('/5', '/80') : gradient
        } flex items-center justify-center mb-6 group-hover:scale-110 shadow-lg transition-transform`}
      >
        <Icon className="w-7 h-7 text-white" />
      </div>
      <h3 className="font-black text-3xl mb-2 text-white">{title}</h3>
      <p className="text-base text-slate-300 mb-8 leading-relaxed">{description}</p>
      <div className={`flex items-center gap-3 ${accentColor} font-black text-sm uppercase tracking-widest`}>
        <span>{buttonText}</span>
        <ActionArrow color={accentColor} />
      </div>
    </div>
  </button>
);

// Roda SVG pura de bike
const BikeWheelSVG = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="200" cy="200" r="190" stroke="currentColor" strokeWidth="18" opacity="0.95" />
    <circle cx="200" cy="200" r="170" stroke="currentColor" strokeWidth="2" opacity="0.2" />
    <circle cx="200" cy="200" r="148" stroke="currentColor" strokeWidth="1" opacity="0.12" />
    <circle cx="200" cy="200" r="28" stroke="currentColor" strokeWidth="5" opacity="0.9" />
    <circle cx="200" cy="200" r="13" fill="currentColor" opacity="0.9" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
      const rad = (angle * Math.PI) / 180;
      const x2 = 200 + Math.cos(rad) * 148;
      const y2 = 200 + Math.sin(rad) * 148;
      const x1 = 200 + Math.cos(rad) * 28;
      const y1 = 200 + Math.sin(rad) * 28;
      return <line key={`m-${angle}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="2" opacity="0.8" />;
    })}
    {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((angle) => {
      const rad = (angle * Math.PI) / 180;
      const x2 = 200 + Math.cos(rad) * 148;
      const y2 = 200 + Math.sin(rad) * 148;
      const radOff = ((angle - 20) * Math.PI) / 180;
      const x1 = 200 + Math.cos(radOff) * 28;
      const y1 = 200 + Math.sin(radOff) * 28;
      return <line key={`c-${angle}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="1.5" opacity="0.45" />;
    })}
    <rect x="196" y="12" width="8" height="16" rx="4" fill="currentColor" opacity="0.6" />
  </svg>
);

export function Landing() {
  const setView = useAppStore((s) => s.setView);
  const heroWheelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = heroWheelRef.current;
    if (!el) return;

    let currentRotation = 0;
    let targetRotation = 0;
    let rafId: number;

    const onScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) return;
      targetRotation = (window.scrollY / maxScroll) * 360 * 8;
    };

    const animate = () => {
      currentRotation += (targetRotation - currentRotation) * 0.08;
      el.style.transform = `rotate(${currentRotation}deg)`;
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = requestAnimationFrame(animate);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">

      {/* ── FOTO DE FUNDO: igual ao original, limpa, sem nada em cima ── */}
      <header
        className="relative bg-cover h-48 sm:h-[320px] md:h-[420px] lg:h-[560px] xl:h-[680px]"
        style={{ backgroundImage: "url('/hero.jpg')", backgroundPosition: 'center 20%' }}
      >
        {/* Só o NAV em cima da foto, igual ao original */}
        <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center">
              <FaBicycle className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black tracking-tight">Zelivery</span>
          </div>
        </nav>
      </header>

      {/* ── CONTEÚDO ABAIXO DA FOTO ── */}
      <div className="relative z-10 px-6 pt-10 pb-20 max-w-3xl lg:max-w-5xl mx-auto">

        {/* Texto + Roda lado a lado */}
        <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-16 mb-16">

          {/* Texto */}
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 border border-primary/30 rounded-full text-base font-semibold text-primary-300 mb-6">
              <FaLeaf className="w-3.5 h-3.5" />
              <span>Delivery 100% sustentável</span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-black leading-[1.05] mb-6 lg:mb-8">
              Entregas de <br />
              <span className="bg-gradient-to-r from-primary via-orange-400 to-secondary bg-clip-text text-transparent">
                bicicleta
              </span>{' '}
              rápidas
            </h1>

            <p className="text-xl sm:text-2xl lg:text-3xl text-slate-300 leading-relaxed">
              Peça sua entrega agora e tenha seus produtos transportados de forma
              ecológica, rápida e econômica em Araguaína-TO.
            </p>
          </div>

          {/* ── RODA GIRANDO (ao lado do texto, abaixo da foto) ── */}
          <div className="flex-shrink-0 select-none pointer-events-none">
            <div className="relative w-56 h-56 sm:w-72 sm:h-72 lg:w-80 lg:h-80">
              {/* Glow */}
              <div className="absolute inset-0 rounded-full bg-primary/15 blur-3xl" />
              {/* Roda que gira */}
              <div
                ref={heroWheelRef}
                className="absolute inset-0 text-white"
                style={{ willChange: 'transform' }}
              >
                <BikeWheelSVG className="w-full h-full" />
              </div>
              {/* Logo central fixo */}
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center shadow-xl">
                  <FaBicycle className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── FEATURES ── */}
      <section className="relative z-10 px-6 pb-20 lg:pb-32 max-w-5xl lg:max-w-7xl mx-auto">
        <div className="grid sm:grid-cols-3 gap-6 lg:gap-8">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-6 hover:bg-white/10 transition-all"
            >
              <div className={`w-12 h-12 ${f.bg} rounded-2xl flex items-center justify-center mb-4`}>
                <f.icon className={`w-6 h-6 ${f.color}`} />
              </div>
              <h3 className="font-bold text-xl mb-2">{f.title}</h3>
              <p className="text-base text-slate-300 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── PERFIS ── */}
      <section className="relative z-10 px-6 pb-24 lg:pb-36 max-w-5xl lg:max-w-7xl mx-auto">
        <h2 className="text-4xl lg:text-5xl font-black text-center mb-10 lg:mb-14">
          Escolha seu <span className="text-primary">perfil</span>
        </h2>
        <div className="grid sm:grid-cols-2 gap-6 max-w-3xl lg:max-w-4xl mx-auto">
          <ProfileCard
            onClick={() => setView('client-register')}
            icon={FaUserTie}
            title="Cliente"
            description="Solicite entregas rápidas de bicicleta e receba em minutos com segurança."
            buttonText="Cadastre-se"
            gradient="from-primary/80 to-transparent"
            accentColor="text-primary"
            borderHover="hover:border-primary/40"
          />
          <ProfileCard
            onClick={() => setView('register')}
            icon={FaBiking}
            title="Entregador"
            description="Ganhe dinheiro pedalando e fazendo entregas pela cidade."
            buttonText="Cadastre-se"
            gradient="from-secondary/80 to-transparent"
            accentColor="text-secondary"
            borderHover="hover:border-secondary/40"
          />
        </div>
      </section>

      {/* ── LOGIN ── */}
      <section className="relative z-10 px-6 pb-24 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-black text-white mb-2">Bem vindo de volta</h2>
          <p className="text-slate-300">Acesse sua conta e continue</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
          <ProfileCard
            onClick={() => setView('client-login')}
            icon={FaUserTie}
            title="Entrar"
            description="Acesse sua conta como cliente e faça suas entregas."
            buttonText="Entrar"
            gradient="from-primary/80 to-transparent"
            accentColor="text-primary"
            borderHover="hover:border-primary/40"
          />
          <ProfileCard
            onClick={() => setView('login')}
            icon={FaBiking}
            title="Entrar"
            description="Acesse sua conta como entregador e receba pedidos."
            buttonText="Entrar"
            gradient="from-secondary/80 to-transparent"
            accentColor="text-secondary"
            borderHover="hover:border-secondary/40"
          />
        </div>
      </section>
    </div>
  );
}