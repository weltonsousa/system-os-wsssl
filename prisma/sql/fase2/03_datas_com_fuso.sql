-- Fase 2, passo 3: datas com fuso (timestamptz).
-- Depois da troca de tipo, as datas escolhidas num campo de dia (previsão e saída efetiva)
-- que foram gravadas à meia-noite em UTC passam para a meia-noite em Fortaleza (03:00 UTC),
-- para aparecerem no dia certo. Cópia das datas antigas em backup_datas_os_20261230.
BEGIN;

CREATE TABLE backup_datas_os_20261230 AS
SELECT id_servico, data_previsao_saida, data_efetiva_saida FROM servicos;
ALTER TABLE backup_datas_os_20261230 ENABLE ROW LEVEL SECURITY;

-- Migration 20261230020000_datas_com_fuso (mesmo texto do arquivo do repositório)
-- Datas passam de "timestamp without time zone" para "timestamptz".
-- O Prisma sempre gravou essas colunas em UTC, então cada valor é lido como UTC
-- e continua sendo o mesmo instante. Só as tabelas do sistema mudam; as legadas
-- do login antigo (user, session, verification_token) ficam como estão.
-- AlterTable
ALTER TABLE "clientes" ALTER COLUMN "data_cadastro" SET DATA TYPE TIMESTAMPTZ(3) USING "data_cadastro" AT TIME ZONE 'UTC',
ALTER COLUMN "data_atualizacao" SET DATA TYPE TIMESTAMPTZ(3) USING "data_atualizacao" AT TIME ZONE 'UTC';

-- AlterTable
ALTER TABLE "fornecedores" ALTER COLUMN "data_cadastro" SET DATA TYPE TIMESTAMPTZ(3) USING "data_cadastro" AT TIME ZONE 'UTC',
ALTER COLUMN "data_atualizacao" SET DATA TYPE TIMESTAMPTZ(3) USING "data_atualizacao" AT TIME ZONE 'UTC';

-- AlterTable
ALTER TABLE "historico_servico" ALTER COLUMN "data_alteracao" SET DATA TYPE TIMESTAMPTZ(3) USING "data_alteracao" AT TIME ZONE 'UTC';

-- AlterTable
ALTER TABLE "servicos" ALTER COLUMN "data_entrada" SET DATA TYPE TIMESTAMPTZ(3) USING "data_entrada" AT TIME ZONE 'UTC',
ALTER COLUMN "data_previsao_saida" SET DATA TYPE TIMESTAMPTZ(3) USING "data_previsao_saida" AT TIME ZONE 'UTC',
ALTER COLUMN "data_efetiva_saida" SET DATA TYPE TIMESTAMPTZ(3) USING "data_efetiva_saida" AT TIME ZONE 'UTC',
ALTER COLUMN "data_criacao" SET DATA TYPE TIMESTAMPTZ(3) USING "data_criacao" AT TIME ZONE 'UTC',
ALTER COLUMN "data_atualizacao" SET DATA TYPE TIMESTAMPTZ(3) USING "data_atualizacao" AT TIME ZONE 'UTC';

INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
VALUES (gen_random_uuid()::text, '03a76f84d75370ec9bb01eafd279a9e5f76c71389a28d9e63c81e4f8b3ce0742', now(), '20261230020000_datas_com_fuso', NULL, NULL, now(), 1);

-- Dados: dias gravados como meia-noite UTC -> meia-noite em Fortaleza.
UPDATE servicos
SET data_previsao_saida = data_previsao_saida + interval '3 hours'
WHERE data_previsao_saida IS NOT NULL
  AND (data_previsao_saida AT TIME ZONE 'UTC')::time = '00:00';

UPDATE servicos
SET data_efetiva_saida = data_efetiva_saida + interval '3 hours'
WHERE data_efetiva_saida IS NOT NULL
  AND (data_efetiva_saida AT TIME ZONE 'UTC')::time = '00:00';

COMMIT;
