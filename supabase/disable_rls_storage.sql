-- ⚠️ EXECUTAR ESTE SCRIPT NO SUPABASE SQL EDITOR
-- Desabilita RLS na tabela storage.objects para permitir uploads durante signup

-- Desabilitar RLS na Storage (para avatars bucket funcionar)
ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;

-- Se precisar de RLS depois, execute:
-- ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;