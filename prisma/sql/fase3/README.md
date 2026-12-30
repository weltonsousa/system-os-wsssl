# Fase 3 — Financeiro (script para o banco de produção)

| Script | O que faz |
|---|---|
| 01_financeiro.sql | Cria as tabelas `categorias_financeiras`, `contas_financeiras` e `lancamentos` (RLS ligado, sem políticas), os índices e as categorias iniciais, e registra a migration `20261230040000_financeiro` no Prisma |

Roda numa transação: se algo falhar, nada muda. Não altera nenhuma tabela que já existe,
então pode rodar antes da publicação do código (o código antigo ignora as tabelas novas).
O texto é o mesmo do arquivo de migration, com o checksum que o Prisma espera.

Para desfazer (só se ainda não houver lançamentos que importem):

```sql
BEGIN;
DROP TABLE "lancamentos";
DROP TABLE "contas_financeiras";
DROP TABLE "categorias_financeiras";
DROP TYPE "TipoLancamento";
DROP TYPE "StatusLancamento";
DROP TYPE "TipoContaFinanceira";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261230040000_financeiro';
COMMIT;
```
