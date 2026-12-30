# Fase 1 do plano de melhoria: scripts do banco

Rodar no SQL Editor do Supabase (projeto supabase-wsservice-solutions), **nesta ordem**, só depois da revisão:

1. `01_estrutura.sql` — tira o `DEFAULT now()` da coluna `data_efetiva_saida` e cria os 7 índices das chaves estrangeiras. Não altera nenhum dado.
2. `02_limpar_saida_pendentes.sql` — guarda uma cópia e limpa a data de saída das OS com status "Pendente". As OS fechadas não mudam.

Os índices usam os mesmos nomes que o Prisma gera a partir do `schema.prisma`, então o schema e o banco ficam iguais.

Para desfazer o passo 2:

```sql
UPDATE servicos s
SET data_efetiva_saida = b.data_efetiva_saida
FROM backup_saida_pendentes_20261230 b
WHERE b.id_servico = s.id_servico;
```
