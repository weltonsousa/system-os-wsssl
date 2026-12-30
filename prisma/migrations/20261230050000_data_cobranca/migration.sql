-- Data da cobrança da OS: cobrar agora ou numa data futura. O faturamento passa a usar esta data quando ela existe.
-- AlterTable
ALTER TABLE "servicos" ADD COLUMN     "data_cobranca" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "servicos_data_cobranca_idx" ON "servicos"("data_cobranca");

