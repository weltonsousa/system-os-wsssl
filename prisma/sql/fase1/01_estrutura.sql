-- Fase 1: estrutura (não altera dados)
BEGIN;

-- A OS não deve nascer com data de saída. O schema.prisma já não tem default nesta coluna.
ALTER TABLE servicos ALTER COLUMN data_efetiva_saida DROP DEFAULT;

-- Índices das chaves estrangeiras (apontados pelo advisor do Supabase)
CREATE INDEX IF NOT EXISTS "servicos_id_cliente_idx"         ON servicos ("id_cliente");
CREATE INDEX IF NOT EXISTS "servicos_id_tipo_servico_idx"    ON servicos ("id_tipo_servico");
CREATE INDEX IF NOT EXISTS "servicos_id_status_atual_idx"    ON servicos ("id_status_atual");
CREATE INDEX IF NOT EXISTS "servicos_id_servico_origem_idx"  ON servicos ("id_servico_origem");
CREATE INDEX IF NOT EXISTS "historico_servico_id_servico_idx"         ON historico_servico ("id_servico");
CREATE INDEX IF NOT EXISTS "historico_servico_id_status_anterior_idx" ON historico_servico ("id_status_anterior");
CREATE INDEX IF NOT EXISTS "historico_servico_id_status_novo_idx"     ON historico_servico ("id_status_novo");

COMMIT;
