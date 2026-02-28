# 🚀 GUIA DE DEPLOY — ZELIVERY 2.0

## 📋 PRÉ-REQUISITOS

1. **Conta Vercel** — https://vercel.com (login com GitHub recomendado)
2. **Vercel CLI** instalado localmente
3. **Mercado Pago** — Credenciais de teste obtidas
4. **Supabase** — Edge Functions ativadas
5. **GitHub** — Repositório sincronizado (opcional, mas recomendado)

---

## 🔑 PASSO 1: Obter Credenciais do Mercado Pago

1. Acesse https://www.mercadopago.com.br/developers
2. Faça login ou crie conta
3. Vá para **Credenciais de Teste**
4. Copie:
   - `Public Key` (começa com `TEST-`)
   - `Access Token` (começa com `TEST-`)

### ⚠️ Importante
- **Nunca** coloque `ACCESS_TOKEN` no arquivo `.env.local`
- `ACCESS_TOKEN` vai **apenas** nas **Environment Secrets** do Supabase
- `PUBLIC_KEY` vai nas **variáveis públicas** (começa com `VITE_`)

---

## 📱 PASSO 2: Configurar Supabase (Environment Secrets)

1. Abra Supabase Console → Seu projeto
2. Vá para **Settings** → **Secrets**
3. Adicione novo secret:
   - **Name**: `MP_ACCESS_TOKEN`
   - **Value**: Cole seu `Access Token` do Mercado Pago

4. Adicione outro secret:
   - **Name**: `APP_URL`
   - **Value**: `http://localhost:5174` (para testes locais)
   - *Depois mudar para a URL da Vercel*

---

## 🧪 PASSO 3: Testar Localmente

### Executar a Edge Function localmente

```bash
# Na pasta do projeto
supabase start

# Em outro terminal, testar a função
curl http://localhost:54321/functions/v1/create-payment \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "rideId": "test-123",
    "amount": 50.00,
    "clientEmail": "test@example.com",
    "description": "Teste de pagamento"
  }'
```

**Esperado**: Resposta com `preferenceId` e URLs de checkout

---

## 🔼 PASSO 4: Fazer Push para GitHub (Opcional)

Se quiser deploy automático a cada push:

```bash
git add .
git commit -m "feat: phase 5 - mercado pago payment integration"
git push origin main
```

---

## ⬆️ PASSO 5: Deploy no Vercel (Manual)

### Opção A: Via CLI

```bash
# 1. Instalar Vercel CLI (se não tiver)
npm install -g vercel

# 2. Fazer login
vercel login

# 3. Na pasta do projeto, fazer deploy
cd "/home/miqueias/Documentos/zelivery 2.0 oficial. "
vercel

# Responder as perguntas:
# - Set up and deploy? → Y
# - Which scope? → Sua conta pessoal
# - Link to existing project? → N
# - Project name? → zelivery
# - Directory? → ./
# - Override settings? → N
```

**Resultado**: URL como `https://zelivery.vercel.app`

### Opção B: Via GitHub (Recomendado)

1. Abra https://vercel.com
2. Clique em **Add New** → **Project**
3. Selecione seu repositório GitHub (zelivery)
4. Vercel detectará Vite automaticamente
5. Clique **Deploy**

**Resultado**: Deploy automático a cada push para `main`

---

## 🔐 PASSO 6: Configurar Variáveis de Ambiente no Vercel

### Via CLI

```bash
vercel env add VITE_SUPABASE_URL
# Cole a URL do Supabase

vercel env add VITE_SUPABASE_ANON_KEY
# Cole a chave anônima

vercel env add VITE_MAPS_API_KEY
# Cole a chave do Google Maps

vercel env add VITE_MP_PUBLIC_KEY
# Cole a PUBLIC KEY do Mercado Pago (TEST-xxxx)

vercel env add VITE_OWNER_WHATSAPP
# Cole o número WhatsApp do dono (5563999999...)

vercel env add VITE_CALLMEBOT_APIKEY
# Cole a API key do CallMeBot

vercel env add VITE_APP_URL
# Cole https://zelivery.vercel.app
```

### Via Dashboard Vercel

1. Abra https://vercel.com
2. Selecione projeto **zelivery**
3. Vá para **Settings** → **Environment Variables**
4. Adicione todas as variáveis acima

---

## 📤 PASSO 7: Atualizar APP_URL no Supabase

Depois de obter a URL da Vercel:

1. Vá para Supabase Console → **Settings** → **Secrets**
2. Edite o secret `APP_URL`
3. Mude de `http://localhost:5174` para `https://zelivery.vercel.app`
4. Salve

---

## 🔄 PASSO 8: Redeploy com Variáveis Corretas

Depois de configurar as variáveis, faire um redeploy:

### Via CLI

```bash
vercel --prod
```

### Via Dashboard

1. Abra projeto no Vercel
2. Vá para **Deployments**
3. Clique em **... → Redeploy** no último deploy

---

## ✅ PASSO 9: Testar o Deploy

1. Abra `https://zelivery.vercel.app`
2. Faça login como **Cliente**
3. Crie uma corrida
4. Verifique se aparece a tela de **Pagamento**
5. Clique em **Pagar com Cartão ou Pix**
6. Verifique se abre a janela do Mercado Pago

### Credenciais de Teste (Mercado Pago Sandbox)

**Cartão de crédito válido:**
- Número: `4111 1111 1111 1111`
- Vencimento: `12/25`
- CVV: `123`
- Nome: Qualquer um

**Pix (Sandbox):**
- Continue normalmente
- Sistema de teste aceita qualquer Pix

---

## 🐛 TROUBLESHOOTING

### Erro: "Edge Function not found"

**Causa**: Edge Function não foi deployada

**Solução**:
```bash
# Faça deploy da seu Function no Supabase
supabase functions deploy create-payment
```

### Erro: "Variável de ambiente não definida"

**Causa**: Variáveis não configuradas no Vercel

**Solução**:
```bash
vercel env list  # Ver variáveis atuais
vercel env pull  # Puxar variáveis para .env.local
```

### Erro: "401 Unauthorized" ao chamar Mercado Pago

**Causa**: `MP_ACCESS_TOKEN` inválido ou expirado

**Solução**:
1. Obtenha novo token em https://www.mercadopago.com.br/developers
2. Atualize no Supabase Secrets
3. Faça redeploy

### App não atualiza após push

**Causa**: Cache do Vercel

**Solução**:
```bash
vercel --prod --yes  # Force rebuild
```

---

## 📊 MONITORAMENTO

### Ver logs da Edge Function

```bash
supabase functions fetch create-payment  # Ver metadados
```

### Ver logs do Vercel

```bash
vercel logs  # Ver logs de deployment
```

### Ver erros da aplicação

1. Abra `https://zelivery.vercel.app`
2. DevTools → **Console** (F12)
3. Veja mensagens de erro

---

## 🎉 PRÓXIMOS PASSOS

1. ✅ Testar fluxo de pagamento completamente
2. ✅ Migrar de credenciais de TESTE para PRODUÇÃO
   - Obter `PUBLIC_KEY` e `ACCESS_TOKEN` produção
   - Atualizar variáveis no Vercel
3. ✅ Ativar webhooks de pagamento no Mercado Pago
   - Configurar `notification_url` para processar pagamentos
   - Atualizar rides automaticamente quando pagamento confirmado
4. ✅ Implementar tela de saque do entregador (já feita!)
5. ✅ Adicionar histórico de ganhos com filtros

---

## 📞 SUPORTE

Qualquer dúvida com Vercel:
- Docs: https://vercel.com/docs
- Chat: https://vercel.com/support

Dúvida com Mercado Pago:
- Docs: https://www.mercadopago.com.br/developers
- Sandbox tester: Qualquer credencial vale

---

**Última atualização**: FASE 5 - Pagamentos + Vercel Deploy
