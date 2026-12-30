# Fase 2 — Base sólida (scripts para o banco de produção)

As migrations agora ficam em `prisma/migrations`, e daqui em diante toda mudança de
banco deve ser uma migration nova (`npx prisma migrate dev --name ...` num banco de teste,
`npx prisma migrate deploy` em produção).

Estes scripts aplicam a fase 2 no banco que já existe. Cada um roda numa transação:
se algo falhar, nada muda. Rodar na ordem, e publicar o código logo depois do 04,
porque o código novo depende das colunas novas e o código antigo espera valores em Float.

| Script | O que faz | Cópia guardada em |
|---|---|---|
| 01_registrar_base.sql | Troca o registro das 2 migrations antigas pela migration de base (só a tabela `_prisma_migrations`) | backup_prisma_migrations_20261230 |
| 02_valores_decimal.sql | Valores em numeric(12,2); OS só com total passam o valor para a mão de obra | backup_valores_os_20261230 |
| 03_datas_com_fuso.sql | Datas em timestamptz; dias gravados à meia-noite UTC passam para meia-noite em Fortaleza | backup_datas_os_20261230 |
| 04_status_inicial_final.sql | Colunas `inicial` e `final` nos status (Pendente inicial, Fechado final) e ordem | — |

Os scripts são gerados a partir dos arquivos de migration, com o checksum que o Prisma espera,
então `prisma migrate status` mostra tudo aplicado depois deles.

As tabelas de cópia podem ser apagadas quando não forem mais necessárias.
