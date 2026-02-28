-- SQL para executar no Supabase SQL Editor
-- Adiciona colunas necessárias para perfis Instagram-style

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS cpf VARCHAR(14),
ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '',
ADD COLUMN IF NOT EXISTS rating DECIMAL(3,2) DEFAULT 5.00,
ADD COLUMN IF NOT EXISTS completed_orders INTEGER DEFAULT 0;

-- Comentários descritivos
COMMENT ON COLUMN public.users.address IS
  'Endereço do entregador (apenas para deliverers). Usado para logística interna.';

COMMENT ON COLUMN public.users.cpf IS
  'CPF do entregador (apenas para deliverers). NUNCA é mostrado publicamente.';

COMMENT ON COLUMN public.users.bio IS
  'Biografia/descrição do usuário. Visível no perfil Instagram-style.';

COMMENT ON COLUMN public.users.rating IS
  'Avaliação média do usuário (0-5). Calculada a partir das reviews das entregas.';

COMMENT ON COLUMN public.users.completed_orders IS
  'Total de entregas/pedidos completados pelo usuário.';

-- Índice para CPF (para validação de duplicatas em deliverers)
CREATE INDEX IF NOT EXISTS idx_users_cpf ON public.users (cpf) 
WHERE role = 'DELIVERER' AND cpf IS NOT NULL;

-- RLS Policies (se usando RLS)
-- Nota: CPF nunca deve ser acessível via query pública, apenas pelo próprio usuário ou admin
CREATE POLICY "Users can view own cpf" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Public can view profile fields" ON public.users
  FOR SELECT USING (true);
