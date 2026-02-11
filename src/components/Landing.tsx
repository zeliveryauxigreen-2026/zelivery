import { FaBicycle, FaLeaf, FaBolt, FaShieldAlt, FaArrowRight, FaUserTie, FaBiking } from 'react-icons/fa';
import { useAppStore } from '../store';

export function Landing() {
  const setView = useAppStore((s) => s.setView);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden">
      {/* Hero */}
      <header className="relative">
        {/* Decorative circles */}
        <div className="absolute top-[-120px] right-[-80px] w-[400px] h-[400px] rounded-full bg-primary/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-60px] left-[-100px] w-[300px] h-[300px] rounded-full bg-secondary/20 blur-3xl pointer-events-none" />

        <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center">
              <FaBicycle className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black tracking-tight">Zelivery</span>
          </div>
          <button
            onClick={() => setView('login')}
            className="px-5 py-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl text-sm font-bold hover:bg-white/20 transition-all"
          >
            Entrar
          </button>
        </nav>

        <div className="relative z-10 text-center px-6 pt-12 pb-20 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 border border-primary/30 rounded-full text-sm font-semibold text-primary-300 mb-6">
            <FaLeaf className="w-3.5 h-3.5" />
            <span>Delivery 100% sustentável</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.05] mb-6">
            Entregas de <br />
            <span className="bg-gradient-to-r from-primary via-orange-400 to-secondary bg-clip-text text-transparent">
              bicicleta
            </span>{' '}
            rápidas
          </h1>

          <p className="text-lg sm:text-xl text-slate-400 mb-10 max-w-xl mx-auto leading-relaxed">
            Peça sua entrega agora e tenha seus produtos transportados de forma
            ecológica, rápida e econômica em Araguaína-TO.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => setView('login')}
              className="group px-8 py-4 bg-gradient-to-r from-primary to-orange-600 rounded-2xl font-black text-lg shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all flex items-center justify-center gap-2"
            >
              Solicitar Entrega
              <FaArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => setView('login')}
              className="px-8 py-4 bg-white/5 border-2 border-white/10 rounded-2xl font-bold text-lg hover:bg-white/10 transition-all"
            >
              Ser Entregador
            </button>
          </div>
        </div>
      </header>

      {/* Features */}
      <section className="relative z-10 px-6 pb-20 max-w-5xl mx-auto">
        <div className="grid sm:grid-cols-3 gap-6">
          {[
            {
              icon: <FaBolt className="w-6 h-6 text-primary" />,
              title: 'Super Rápido',
              desc: 'Entregas em até 40 minutos dentro da cidade',
              bg: 'bg-primary/10',
            },
            {
              icon: <FaLeaf className="w-6 h-6 text-green-400" />,
              title: 'Sustentável',
              desc: '100% movido a pedaladas',
              bg: 'bg-green-400/10',
            },
            {
              icon: <FaShieldAlt className="w-6 h-6 text-secondary" />,
              title: 'Seguro',
              desc: 'Acompanhe sua entrega em tempo real do início ao fim',
              bg: 'bg-secondary/10',
            },
          ].map((f) => (
            <div
              key={f.title}
              className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-6 hover:bg-white/10 transition-all"
            >
              <div className={`w-12 h-12 ${f.bg} rounded-2xl flex items-center justify-center mb-4`}>
                {f.icon}
              </div>
              <h3 className="font-bold text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Profiles */}
      <section className="relative z-10 px-6 pb-24 max-w-5xl mx-auto">
        <h2 className="text-3xl font-black text-center mb-10">
          Escolha seu <span className="text-primary">perfil</span>
        </h2>

        <div className="grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Cliente - Card Estilo Glass Limpo */}
          <button
            onClick={() => setView('login')}
            className="group relative bg-white/5 backdrop-blur-md border border-white/10 rounded-[32px] p-8 text-left hover:bg-white/10 hover:border-primary/40 transition-all duration-300 hover:-translate-y-2"
          >
            {/* Gradiente de brilho sutil no hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-[32px]" />
            <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center mb-6 group-hover:scale-110 shadow-lg shadow-primary/20 transition-transform">
                <FaUserTie className="w-7 h-7 text-white" />
              </div>
              
              <h3 className="font-black text-2xl mb-2 text-white">Cliente</h3>
              <p className="text-sm text-slate-400 mb-8 leading-relaxed">
                Solicite entregas rápidas de bicicleta e receba em minutos com segurança.
              </p>
              {/* Botão de ação interno (apenas visual, já que o card todo clica) */}
              <div className="flex items-center gap-2 text-primary font-black text-xs uppercase tracking-widest">
                <span>Acessar Demo</span>
                <div className="w-6 h-[2px] bg-primary group-hover:w-10 transition-all" />
              </div>
            </div>
          </button>

          {/* Entregador - Card Estilo Glass Limpo */}
          <button
            onClick={() => setView('register')}
            className="group relative bg-white/5 backdrop-blur-md border border-white/10 rounded-[32px] p-8 text-left hover:bg-white/10 hover:border-secondary/40 transition-all duration-300 hover:-translate-y-2"
          >
            {/* Gradiente de brilho sutil no hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-[32px]" />
            <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-secondary to-cyan-600 flex items-center justify-center mb-6 group-hover:scale-110 shadow-lg shadow-secondary/20 transition-transform">
                <FaBiking className="w-7 h-7 text-white" />
              </div>
              
              <h3 className="font-black text-2xl mb-2 text-white">Entregador</h3>
              <p className="text-sm text-slate-400 mb-8 leading-relaxed">
                Ganhe dinheiro pedalando e fazendo entregas pela cidade.
              </p>
              {/* Botão de ação interno (apenas visual, já que o card todo clica) */}
              <div className="flex items-center gap-2 text-secondary font-black text-xs uppercase tracking-widest">
                <span>Cadastre-se Grátis</span>
                <div className="w-6 h-[2px] bg-secondary group-hover:w-10 transition-all" />
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 text-center text-sm text-slate-500">
        <p>© 2026 Zelivery — Delivery sustentável de bicicleta 🚴</p>
      </footer>
    </div>
  );
}