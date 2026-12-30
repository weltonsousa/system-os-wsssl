-- Fase 3, passo 1: financeiro (categorias, contas e lançamentos a pagar e a receber).
-- Só cria tabelas novas e as categorias iniciais: nenhum dado existente muda.
BEGIN;

-- Migration 20261230040000_financeiro (mesmo texto do arquivo do repositório)
-- Fase 3: financeiro (contas a pagar e a receber, categorias e contas onde o dinheiro está).
-- CreateEnum
CREATE TYPE "TipoLancamento" AS ENUM ('PAGAR', 'RECEBER');

-- CreateEnum
CREATE TYPE "StatusLancamento" AS ENUM ('ABERTO', 'PAGO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoContaFinanceira" AS ENUM ('CAIXA', 'BANCO', 'CARTAO', 'OUTRA');

-- CreateTable
CREATE TABLE "categorias_financeiras" (
    "id_categoria" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoLancamento" NOT NULL,
    "descricao" TEXT,
    "ordem" INTEGER,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "data_criacao" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categorias_financeiras_pkey" PRIMARY KEY ("id_categoria")
);

-- CreateTable
CREATE TABLE "contas_financeiras" (
    "id_conta" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoContaFinanceira" NOT NULL DEFAULT 'BANCO',
    "saldo_inicial" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "data_saldo_inicial" TIMESTAMPTZ(3),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "data_criacao" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contas_financeiras_pkey" PRIMARY KEY ("id_conta")
);

-- CreateTable
CREATE TABLE "lancamentos" (
    "id_lancamento" TEXT NOT NULL,
    "tipo" "TipoLancamento" NOT NULL,
    "descricao" TEXT NOT NULL,
    "id_categoria" TEXT NOT NULL,
    "id_conta" TEXT,
    "valor" DECIMAL(12,2) NOT NULL,
    "data_competencia" TIMESTAMPTZ(3) NOT NULL,
    "data_vencimento" TIMESTAMPTZ(3) NOT NULL,
    "data_pagamento" TIMESTAMPTZ(3),
    "valor_pago" DECIMAL(12,2),
    "status" "StatusLancamento" NOT NULL DEFAULT 'ABERTO',
    "forma_pagamento" TEXT,
    "id_cliente" TEXT,
    "id_fornecedor" TEXT,
    "id_servico" TEXT,
    "parcela" INTEGER,
    "total_parcelas" INTEGER,
    "id_grupo" TEXT,
    "recorrente" BOOLEAN NOT NULL DEFAULT false,
    "observacao" TEXT,
    "data_criacao" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_atualizacao" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "lancamentos_pkey" PRIMARY KEY ("id_lancamento")
);

-- CreateIndex
CREATE UNIQUE INDEX "categorias_financeiras_nome_tipo_key" ON "categorias_financeiras"("nome", "tipo");

-- CreateIndex
CREATE UNIQUE INDEX "contas_financeiras_nome_key" ON "contas_financeiras"("nome");

-- CreateIndex
CREATE INDEX "lancamentos_tipo_status_data_vencimento_idx" ON "lancamentos"("tipo", "status", "data_vencimento");

-- CreateIndex
CREATE INDEX "lancamentos_data_pagamento_idx" ON "lancamentos"("data_pagamento");

-- CreateIndex
CREATE INDEX "lancamentos_id_categoria_idx" ON "lancamentos"("id_categoria");

-- CreateIndex
CREATE INDEX "lancamentos_id_conta_idx" ON "lancamentos"("id_conta");

-- CreateIndex
CREATE INDEX "lancamentos_id_cliente_idx" ON "lancamentos"("id_cliente");

-- CreateIndex
CREATE INDEX "lancamentos_id_fornecedor_idx" ON "lancamentos"("id_fornecedor");

-- CreateIndex
CREATE INDEX "lancamentos_id_servico_idx" ON "lancamentos"("id_servico");

-- CreateIndex
CREATE INDEX "lancamentos_id_grupo_idx" ON "lancamentos"("id_grupo");

-- AddForeignKey
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_id_categoria_fkey" FOREIGN KEY ("id_categoria") REFERENCES "categorias_financeiras"("id_categoria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_id_conta_fkey" FOREIGN KEY ("id_conta") REFERENCES "contas_financeiras"("id_conta") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "clientes"("id_cliente") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_id_fornecedor_fkey" FOREIGN KEY ("id_fornecedor") REFERENCES "fornecedores"("id_fornecedor") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamentos" ADD CONSTRAINT "lancamentos_id_servico_fkey" FOREIGN KEY ("id_servico") REFERENCES "servicos"("id_servico") ON DELETE SET NULL ON UPDATE CASCADE;

-- Como nas outras tabelas: RLS ligado e sem políticas, para a API pública do Supabase
-- não ler nada. O sistema acessa o banco direto pelo Prisma.
ALTER TABLE "categorias_financeiras" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contas_financeiras" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lancamentos" ENABLE ROW LEVEL SECURITY;

-- Categorias iniciais (dá para renomear, desativar ou criar outras na tela de categorias).
INSERT INTO "categorias_financeiras" ("id_categoria", "nome", "tipo", "ordem") VALUES
  (gen_random_uuid()::text, 'Contabilidade', 'PAGAR', 1),
  (gen_random_uuid()::text, 'Impostos e taxas', 'PAGAR', 2),
  (gen_random_uuid()::text, 'Fornecedores e peças', 'PAGAR', 3),
  (gen_random_uuid()::text, 'Aluguel e coworking', 'PAGAR', 4),
  (gen_random_uuid()::text, 'Internet e telefone', 'PAGAR', 5),
  (gen_random_uuid()::text, 'Software e assinaturas', 'PAGAR', 6),
  (gen_random_uuid()::text, 'Pró-labore', 'PAGAR', 7),
  (gen_random_uuid()::text, 'Tarifas bancárias', 'PAGAR', 8),
  (gen_random_uuid()::text, 'Outras despesas', 'PAGAR', 99),
  (gen_random_uuid()::text, 'Serviços', 'RECEBER', 1),
  (gen_random_uuid()::text, 'Vendas', 'RECEBER', 2),
  (gen_random_uuid()::text, 'Contratos mensais', 'RECEBER', 3),
  (gen_random_uuid()::text, 'Outras receitas', 'RECEBER', 99)
ON CONFLICT ("nome", "tipo") DO NOTHING;

INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
VALUES (gen_random_uuid()::text, '9b06612f57b1e0279c1a5fe28de584595d3d9ba328883945be6caa82f1787892', now(), '20261230040000_financeiro', NULL, NULL, now(), 1);

COMMIT;
