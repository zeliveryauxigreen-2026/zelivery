# Zelivery - Delivery Sustentável de Bicicleta 🚴

## Sobre o Projeto
Plataforma web de delivery com bicicletas para Araguaína-TO. Sistema completo com 3 perfis de usuário (Cliente, Entregador, Admin) e cálculo automático de preços baseado em distância.

## Stack Técnica
- **React 18** + **TypeScript**
- **Vite 7** (build)
- **Tailwind CSS 3** (estilos)
- **react-icons** (ícones - FontAwesome icons via FaXxx)
- **Zustand** (gerenciamento de estado)

## ❌ Proibido
- `lucide-react` (causa erros de ícones quadrados)
- `framer-motion` (não necessário)

## Cores
- **Primary (Laranja)**: `#FF6B35`
- **Secondary (Ciano)**: `#00D9FF`
- **Success**: `#4CAF50`
- **Danger**: `#F44336`

## Funcionalidades Implementadas

### 3 Perfis de Usuário
1. **Cliente** - Cria corridas, vê preço automático, acompanha entregas
2. **Entregador** - Aceita corridas, inicia/finaliza entregas, carteira com saldo
3. **Admin** - Dashboard com stats, gerencia clientes, entregadores e corridas

### Cálculo de Preço Automático
- Fórmula: `(R$ 5,00 base + distância × R$ 2,50) × multiplicador_carga`
- 8 tipos de carga com multiplicadores diferentes
- Mínimo R$ 8,00 / Máximo R$ 100,00
- Taxa plataforma: 15% / Entregador: 85%

### Contas Demo (Login)
- **Cliente**: cliente@zelivery.com / 123456
- **Entregador**: entregador@zelivery.com / 123456
- **Admin**: admin@zelivery.com / 123456

## Estrutura de Arquivos
```
src/
├── App.tsx                        # Roteamento principal
├── main.tsx                       # Entry point
├── index.css                      # Estilos globais
├── types/index.ts                 # TypeScript interfaces
├── store/index.ts                 # Zustand store (estado global)
├── services/
│   ├── pricing.ts                 # Cálculo de preços
│   ├── maps.ts                    # Mock de cálculo de distância
│   └── mockData.ts                # Dados de demonstração
└── components/
    ├── Landing.tsx                # Página inicial
    ├── Login.tsx                  # Tela de login
    ├── CreateRide.tsx             # Criar nova corrida (formulário + preview)
    ├── ClientDashboard.tsx        # Painel do cliente
    ├── DelivererDashboard.tsx     # Painel do entregador
    └── AdminDashboard.tsx         # Painel administrativo
```

## Build
```bash
npm run build
```
