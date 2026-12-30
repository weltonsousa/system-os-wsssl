-- Fase 4: produtos, movimentos de estoque e itens da OS (tabelas novas). Não muda nenhum dado existente.
BEGIN;
-- Fase 4: produtos e estoque. Só cria tabelas novas; não mexe nas OS existentes.
-- CreateEnum
CREATE TYPE "TipoMovimentoEstoque" AS ENUM ('ENTRADA', 'SAIDA', 'AJUSTE', 'ESTORNO');

-- CreateTable
CREATE TABLE "produtos" (
    "id_produto" TEXT NOT NULL,
    "codigo" TEXT,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "categoria" TEXT,
    "unidade" TEXT NOT NULL DEFAULT 'UN',
    "preco_custo" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "preco_venda" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "estoque_atual" INTEGER NOT NULL DEFAULT 0,
    "estoque_minimo" INTEGER NOT NULL DEFAULT 0,
    "id_fornecedor" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "data_criacao" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_atualizacao" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "produtos_pkey" PRIMARY KEY ("id_produto")
);

-- CreateTable
CREATE TABLE "movimentos_estoque" (
    "id_movimento" TEXT NOT NULL,
    "id_produto" TEXT NOT NULL,
    "tipo" "TipoMovimentoEstoque" NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "saldo_apos" INTEGER NOT NULL,
    "custo_unitario" DECIMAL(12,2),
    "id_fornecedor" TEXT,
    "id_servico" TEXT,
    "observacao" TEXT,
    "data_movimento" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimentos_estoque_pkey" PRIMARY KEY ("id_movimento")
);

-- CreateTable
CREATE TABLE "itens_servico" (
    "id_item" TEXT NOT NULL,
    "id_servico" TEXT NOT NULL,
    "id_produto" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "preco_unitario" DECIMAL(12,2) NOT NULL,
    "custo_unitario" DECIMAL(12,2) NOT NULL,
    "data_criacao" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "itens_servico_pkey" PRIMARY KEY ("id_item")
);

-- CreateIndex
CREATE UNIQUE INDEX "produtos_codigo_key" ON "produtos"("codigo");

-- CreateIndex
CREATE INDEX "produtos_nome_idx" ON "produtos"("nome");

-- CreateIndex
CREATE INDEX "produtos_id_fornecedor_idx" ON "produtos"("id_fornecedor");

-- CreateIndex
CREATE INDEX "movimentos_estoque_id_produto_data_movimento_idx" ON "movimentos_estoque"("id_produto", "data_movimento" DESC);

-- CreateIndex
CREATE INDEX "movimentos_estoque_id_servico_idx" ON "movimentos_estoque"("id_servico");

-- CreateIndex
CREATE INDEX "movimentos_estoque_id_fornecedor_idx" ON "movimentos_estoque"("id_fornecedor");

-- CreateIndex
CREATE INDEX "itens_servico_id_servico_idx" ON "itens_servico"("id_servico");

-- CreateIndex
CREATE INDEX "itens_servico_id_produto_idx" ON "itens_servico"("id_produto");

-- AddForeignKey
ALTER TABLE "produtos" ADD CONSTRAINT "produtos_id_fornecedor_fkey" FOREIGN KEY ("id_fornecedor") REFERENCES "fornecedores"("id_fornecedor") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentos_estoque" ADD CONSTRAINT "movimentos_estoque_id_produto_fkey" FOREIGN KEY ("id_produto") REFERENCES "produtos"("id_produto") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentos_estoque" ADD CONSTRAINT "movimentos_estoque_id_fornecedor_fkey" FOREIGN KEY ("id_fornecedor") REFERENCES "fornecedores"("id_fornecedor") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentos_estoque" ADD CONSTRAINT "movimentos_estoque_id_servico_fkey" FOREIGN KEY ("id_servico") REFERENCES "servicos"("id_servico") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "itens_servico" ADD CONSTRAINT "itens_servico_id_servico_fkey" FOREIGN KEY ("id_servico") REFERENCES "servicos"("id_servico") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "itens_servico" ADD CONSTRAINT "itens_servico_id_produto_fkey" FOREIGN KEY ("id_produto") REFERENCES "produtos"("id_produto") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Como nas outras tabelas: RLS ligado e sem políticas, para a API pública do Supabase
-- não ler nada. O sistema acessa o banco direto pelo Prisma.
ALTER TABLE "produtos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "movimentos_estoque" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "itens_servico" ENABLE ROW LEVEL SECURITY;

INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
VALUES (gen_random_uuid()::text, '15ea8426594f8b29fcc71f46ccc672b9fe3cb081a07f17ce2997808d3b276d6d', now(), '20261230060000_produtos_estoque', NULL, NULL, now(), 1);
COMMIT;
