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
