-- Fase 2, passo 4: status com papel inicial e final.
BEGIN;

-- Migration 20261230030000_status_inicial_final (mesmo texto do arquivo do repositório)
-- Cada status ganha um papel: "inicial" (dado a toda OS nova) e "final" (OS concluída).
-- O sistema deixa de procurar os status pelo nome.
-- AlterTable
ALTER TABLE "status_servico" ADD COLUMN "inicial" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "final" BOOLEAN NOT NULL DEFAULT false;

-- Papéis e ordem dos status que já existem (num banco novo, sem status, nada muda).
UPDATE "status_servico" SET "inicial" = true, "ordem" = 1 WHERE "nome_status" = 'Pendente';
UPDATE "status_servico" SET "ordem" = 2 WHERE "nome_status" = 'Aberto';
UPDATE "status_servico" SET "final" = true, "ordem" = 3 WHERE "nome_status" = 'Fechado';

INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
VALUES (gen_random_uuid()::text, '34a7bc6c6f1cc35fbc756faca6bd36e1638e522efb899b45ef4d062fc8fa4ba1', now(), '20261230030000_status_inicial_final', NULL, NULL, now(), 1);

COMMIT;
