-- Fase 2, passo 2: dinheiro em numeric(12,2) e total da OS calculado.
-- Regra (Welton, 30/12/2026): total = peças + mão de obra.
-- As OS que só tinham o total (peças e mão de obra zeradas) passam o valor para a mão de obra,
-- e o total continua igual. Cópia dos valores antigos em backup_valores_os_20261230.
BEGIN;

CREATE TABLE backup_valores_os_20261230 AS
SELECT id_servico, valor_servico, valor_pecas, valor_mao_de_obra FROM servicos;
ALTER TABLE backup_valores_os_20261230 ENABLE ROW LEVEL SECURITY;

-- Migration 20261230010000_valores_decimal (mesmo texto do arquivo do repositório)
-- Dinheiro passa de double precision (Float) para numeric(12,2) (Decimal).
-- Os valores atuais têm no máximo 2 casas, então o arredondamento não muda nenhum deles.
-- AlterTable
ALTER TABLE "servicos" ALTER COLUMN "valor_servico" SET DATA TYPE DECIMAL(12,2) USING round("valor_servico"::numeric, 2),
ALTER COLUMN "valor_servico" SET DEFAULT 0,
ALTER COLUMN "valor_pecas" SET DATA TYPE DECIMAL(12,2) USING round("valor_pecas"::numeric, 2),
ALTER COLUMN "valor_pecas" SET DEFAULT 0,
ALTER COLUMN "valor_mao_de_obra" SET DATA TYPE DECIMAL(12,2) USING round("valor_mao_de_obra"::numeric, 2),
ALTER COLUMN "valor_mao_de_obra" SET DEFAULT 0;

INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
VALUES (gen_random_uuid()::text, '5918c1deda70a0675b83d4763ff7e8e8bdd4f23142a09486c4420924a19c7431', now(), '20261230010000_valores_decimal', NULL, NULL, now(), 1);

-- Dados: OS só com total -> valor vai para a mão de obra.
UPDATE servicos
SET valor_mao_de_obra = valor_servico
WHERE COALESCE(valor_servico, 0) > 0
  AND COALESCE(valor_pecas, 0) = 0
  AND COALESCE(valor_mao_de_obra, 0) = 0;

COMMIT;
