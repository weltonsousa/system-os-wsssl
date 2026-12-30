-- Migration de base: o banco de produção como estava em 30/12/2026, depois da fase 1.
-- Substitui as migrations antigas (20250603160250_first_migrate e
-- 20260913132612_add_recorrencia_servico), cuja segunda nunca foi para o repositório.
-- Num banco que já existe, ela é só registrada como aplicada; num banco novo, cria tudo.

-- CreateEnum
CREATE TYPE "TipoPessoa" AS ENUM ('FISICA', 'JURIDICA');

-- CreateEnum
CREATE TYPE "TipoFornecedor" AS ENUM ('TI', 'PECAS', 'SERVICO', 'GERAL');

-- CreateTable
CREATE TABLE "clientes" (
    "id_cliente" TEXT NOT NULL,
    "tipo_pessoa" "TipoPessoa" NOT NULL,
    "nome_completo" TEXT,
    "cpf" TEXT,
    "razao_social" TEXT,
    "nome_fantasia" TEXT,
    "cnpj" TEXT,
    "inscricao_estadual" TEXT,
    "inscricao_municipal" TEXT,
    "nome_contato_pj" TEXT,
    "telefone_principal" TEXT NOT NULL,
    "telefone_secundario" TEXT,
    "email" TEXT NOT NULL,
    "cep" TEXT,
    "rua" TEXT,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "estado_uf" TEXT,
    "observacoes" TEXT,
    "data_cadastro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_atualizacao" TIMESTAMP(3) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id_cliente")
);

-- CreateTable
CREATE TABLE "tipos_servico" (
    "id_tipo_servico" TEXT NOT NULL,
    "nome_tipo_servico" TEXT NOT NULL,
    "descricao" TEXT,

    CONSTRAINT "tipos_servico_pkey" PRIMARY KEY ("id_tipo_servico")
);

-- CreateTable
CREATE TABLE "status_servico" (
    "id_status_servico" TEXT NOT NULL,
    "nome_status" TEXT NOT NULL,
    "descricao" TEXT,
    "ordem" INTEGER,

    CONSTRAINT "status_servico_pkey" PRIMARY KEY ("id_status_servico")
);

-- CreateTable
CREATE TABLE "servicos" (
    "id_servico" TEXT NOT NULL,
    "id_cliente" TEXT NOT NULL,
    "id_tipo_servico" TEXT NOT NULL,
    "descricao_problema" TEXT NOT NULL,
    "equipamento_descricao" TEXT,
    "equipamento_marca" TEXT,
    "equipamento_modelo" TEXT,
    "equipamento_num_serie" TEXT,
    "data_entrada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_previsao_saida" TIMESTAMP(3),
    "data_efetiva_saida" TIMESTAMP(3),
    "id_status_atual" TEXT NOT NULL,
    "valor_servico" DOUBLE PRECISION DEFAULT 0.0,
    "valor_pecas" DOUBLE PRECISION DEFAULT 0.0,
    "valor_mao_de_obra" DOUBLE PRECISION DEFAULT 0.0,
    "descricao_solucao" TEXT,
    "observacoes_internas" TEXT,
    "data_criacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_atualizacao" TIMESTAMP(3) NOT NULL,
    "recorrente" BOOLEAN NOT NULL DEFAULT false,
    "id_servico_origem" TEXT,
    "numero_recorrencia" INTEGER,
    "total_recorrencias" INTEGER,

    CONSTRAINT "servicos_pkey" PRIMARY KEY ("id_servico")
);

-- CreateTable
CREATE TABLE "historico_servico" (
    "id_historico_servico" TEXT NOT NULL,
    "id_servico" TEXT NOT NULL,
    "id_status_anterior" TEXT,
    "id_status_novo" TEXT NOT NULL,
    "data_alteracao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observacao" TEXT,

    CONSTRAINT "historico_servico_pkey" PRIMARY KEY ("id_historico_servico")
);

-- CreateTable
CREATE TABLE "fornecedores" (
    "id_fornecedor" TEXT NOT NULL,
    "tipo_pessoa" "TipoPessoa" NOT NULL DEFAULT 'JURIDICA',
    "tipo_fornecedor" "TipoFornecedor" NOT NULL DEFAULT 'GERAL',
    "nome_completo" TEXT,
    "cpf" TEXT,
    "razao_social" TEXT,
    "nome_fantasia" TEXT,
    "cnpj" TEXT,
    "inscricao_estadual" TEXT,
    "inscricao_municipal" TEXT,
    "nome_contato_pj" TEXT,
    "telefone_principal" TEXT NOT NULL,
    "telefone_secundario" TEXT,
    "email" TEXT NOT NULL,
    "website" TEXT,
    "cep" TEXT,
    "rua" TEXT,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "estado_uf" TEXT,
    "produtos_servicos" TEXT,
    "prazo_entrega" TEXT,
    "condicoes_pagamento" TEXT,
    "observacoes" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "data_cadastro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_atualizacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fornecedores_pkey" PRIMARY KEY ("id_fornecedor")
);

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_token" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "clientes_cpf_key" ON "clientes"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_cnpj_key" ON "clientes"("cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_email_key" ON "clientes"("email");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_servico_nome_tipo_servico_key" ON "tipos_servico"("nome_tipo_servico");

-- CreateIndex
CREATE UNIQUE INDEX "status_servico_nome_status_key" ON "status_servico"("nome_status");

-- CreateIndex
CREATE INDEX "servicos_id_cliente_idx" ON "servicos"("id_cliente");

-- CreateIndex
CREATE INDEX "servicos_id_tipo_servico_idx" ON "servicos"("id_tipo_servico");

-- CreateIndex
CREATE INDEX "servicos_id_status_atual_idx" ON "servicos"("id_status_atual");

-- CreateIndex
CREATE INDEX "servicos_id_servico_origem_idx" ON "servicos"("id_servico_origem");

-- CreateIndex
CREATE INDEX "historico_servico_id_servico_idx" ON "historico_servico"("id_servico");

-- CreateIndex
CREATE INDEX "historico_servico_id_status_anterior_idx" ON "historico_servico"("id_status_anterior");

-- CreateIndex
CREATE INDEX "historico_servico_id_status_novo_idx" ON "historico_servico"("id_status_novo");

-- CreateIndex
CREATE UNIQUE INDEX "fornecedores_cpf_key" ON "fornecedores"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "fornecedores_cnpj_key" ON "fornecedores"("cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "fornecedores_email_key" ON "fornecedores"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_providerAccountId_key" ON "accounts"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "session"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "verification_token"("token");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_identifier_token_key" ON "verification_token"("identifier", "token");

-- AddForeignKey
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "clientes"("id_cliente") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_id_tipo_servico_fkey" FOREIGN KEY ("id_tipo_servico") REFERENCES "tipos_servico"("id_tipo_servico") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_id_status_atual_fkey" FOREIGN KEY ("id_status_atual") REFERENCES "status_servico"("id_status_servico") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "servicos" ADD CONSTRAINT "servicos_id_servico_origem_fkey" FOREIGN KEY ("id_servico_origem") REFERENCES "servicos"("id_servico") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_servico" ADD CONSTRAINT "historico_servico_id_servico_fkey" FOREIGN KEY ("id_servico") REFERENCES "servicos"("id_servico") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_servico" ADD CONSTRAINT "historico_servico_id_status_anterior_fkey" FOREIGN KEY ("id_status_anterior") REFERENCES "status_servico"("id_status_servico") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_servico" ADD CONSTRAINT "historico_servico_id_status_novo_fkey" FOREIGN KEY ("id_status_novo") REFERENCES "status_servico"("id_status_servico") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS ligado em todas as tabelas, sem políticas: a API pública do Supabase não lê nada,
-- e o sistema acessa o banco direto pelo Prisma (como em produção).
ALTER TABLE "clientes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tipos_servico" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "status_servico" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "servicos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "historico_servico" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "fornecedores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "verification_token" ENABLE ROW LEVEL SECURITY;
