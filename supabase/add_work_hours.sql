-- SQL para executar no Supabase SQL Editor
-- Adiciona coluna de horários de trabalho na tabela users

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS work_hours TEXT;

-- Comentário descritivo
COMMENT ON COLUMN public.users.work_hours IS
  'Horários disponíveis do entregador. Ex: Manhã (6h-12h), Tarde (12h-18h)';
