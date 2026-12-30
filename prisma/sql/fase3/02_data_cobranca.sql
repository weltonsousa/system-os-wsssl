-- Data da cobrança da OS (coluna nova, vazia nas OS que já existem). Não muda nenhum dado.
BEGIN;
-- Data da cobrança da OS: cobrar agora ou numa data futura. O faturamento passa a usar esta data quando ela existe.
-- AlterTable
ALTER TABLE "servicos" ADD COLUMN     "data_cobranca" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "servicos_data_cobranca_idx" ON "servicos"("data_cobranca");


INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
VALUES (gen_random_uuid()::text, '4faf6075178e7dd1c3829cd866edb72fbc12073862527d92ea4be3b5d524b546', now(), '20261230050000_data_cobranca', NULL, NULL, now(), 1);
COMMIT;
