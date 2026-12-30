-- Fase 2, passo 1: o Prisma passa a conhecer a migration de base do repositório.
-- Não muda nenhuma tabela do sistema: só a tabela de controle _prisma_migrations.
-- As duas linhas antigas ficam guardadas em backup_prisma_migrations_20261230.
BEGIN;

CREATE TABLE backup_prisma_migrations_20261230 AS SELECT * FROM "_prisma_migrations";
ALTER TABLE backup_prisma_migrations_20261230 ENABLE ROW LEVEL SECURITY;

DELETE FROM "_prisma_migrations"
WHERE migration_name IN ('20250603160250_first_migrate', '20260913132612_add_recorrencia_servico');

-- 20261230000000_base: o banco já está assim, então ela é só registrada como aplicada
-- (equivale a "prisma migrate resolve --applied").
INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
VALUES (gen_random_uuid()::text, 'bf209de814aa8b73b618f1ccce745c5d142ae160859262720990ab028951f102', now(), '20261230000000_base', NULL, NULL, now(), 0);

COMMIT;
