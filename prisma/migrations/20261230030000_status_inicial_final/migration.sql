-- Cada status ganha um papel: "inicial" (dado a toda OS nova) e "final" (OS concluída).
-- O sistema deixa de procurar os status pelo nome.
-- AlterTable
ALTER TABLE "status_servico" ADD COLUMN "inicial" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "final" BOOLEAN NOT NULL DEFAULT false;

-- Papéis e ordem dos status que já existem (num banco novo, sem status, nada muda).
UPDATE "status_servico" SET "inicial" = true, "ordem" = 1 WHERE "nome_status" = 'Pendente';
UPDATE "status_servico" SET "ordem" = 2 WHERE "nome_status" = 'Aberto';
UPDATE "status_servico" SET "final" = true, "ordem" = 3 WHERE "nome_status" = 'Fechado';
