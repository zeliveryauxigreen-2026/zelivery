-- FASE 5 - Pagamentos + Índices de Performance

-- Garantir que a tabela payments existe com todos os campos necessários
-- (já deve existir do schema inicial, apenas verificar)

-- Adicionar índices de performance para relatórios de ganhos
CREATE INDEX IF NOT EXISTS idx_payments_user_type
  ON public.payments(user_id, type, status);

CREATE INDEX IF NOT EXISTS idx_payments_ride
  ON public.payments(ride_id);

-- Índices para queries de rides com filtros de data
CREATE INDEX IF NOT EXISTS idx_rides_deliverer_status
  ON public.rides(deliverer_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_rides_status_date
  ON public.rides(status, created_at DESC);

-- View para facilitar consulta de ganhos por entregador
CREATE OR REPLACE VIEW public.deliverer_earnings_summary AS
SELECT
  r.deliverer_id,
  COUNT(*)                                          AS total_rides,
  SUM(r.deliverer_earning)                          AS total_earned,
  SUM(CASE WHEN r.created_at >= NOW() - INTERVAL '15 days'
           THEN r.deliverer_earning ELSE 0 END)     AS last_15_days,
  SUM(CASE WHEN DATE_TRUNC('month', r.created_at) = DATE_TRUNC('month', NOW())
           THEN r.deliverer_earning ELSE 0 END)     AS current_month,
  MAX(r.updated_at)                                 AS last_activity
FROM public.rides r
WHERE r.status IN ('delivered', 'completed')
  AND r.deliverer_id IS NOT NULL
GROUP BY r.deliverer_id;

-- Comentário para documentação
COMMENT ON VIEW public.deliverer_earnings_summary IS
  'Summary of earnings per deliverer over different time periods (15 days, current month, total)';

-- Trigger para atualizar ride.deliverer_earning automaticamente
-- (se ainda não existir)
CREATE OR REPLACE FUNCTION public.calculate_deliverer_earning()
RETURNS TRIGGER AS $$
BEGIN
  -- Se o valor foi alterado, recalcular os ganhos (85% do valor)
  IF NEW.value IS NOT NULL THEN
    NEW.deliverer_earning := NEW.value * 0.85;
    NEW.platform_fee := NEW.value * 0.15;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_calculate_deliverer_earning ON public.rides;

CREATE TRIGGER trigger_calculate_deliverer_earning
  BEFORE INSERT OR UPDATE ON public.rides
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_deliverer_earning();

-- Grant permissões (se necessário)
GRANT SELECT ON public.deliverer_earnings_summary TO authenticated;
GRANT SELECT ON public.payments TO authenticated;
