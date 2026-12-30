-- Dinheiro passa de double precision (Float) para numeric(12,2) (Decimal).
-- Os valores atuais têm no máximo 2 casas, então o arredondamento não muda nenhum deles.
-- AlterTable
ALTER TABLE "servicos" ALTER COLUMN "valor_servico" SET DATA TYPE DECIMAL(12,2) USING round("valor_servico"::numeric, 2),
ALTER COLUMN "valor_servico" SET DEFAULT 0,
ALTER COLUMN "valor_pecas" SET DATA TYPE DECIMAL(12,2) USING round("valor_pecas"::numeric, 2),
ALTER COLUMN "valor_pecas" SET DEFAULT 0,
ALTER COLUMN "valor_mao_de_obra" SET DATA TYPE DECIMAL(12,2) USING round("valor_mao_de_obra"::numeric, 2),
ALTER COLUMN "valor_mao_de_obra" SET DEFAULT 0;
