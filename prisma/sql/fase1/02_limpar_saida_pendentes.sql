-- Fase 1: limpa a data de saída das OS pendentes (decisão: só as pendentes)

-- 1) Conferir antes: quantas OS pendentes têm data de saída (esperado hoje: 48)
SELECT count(*) AS pendentes_com_saida
FROM servicos s
JOIN status_servico st ON st.id_status_servico = s.id_status_atual
WHERE st.nome_status = 'Pendente'
  AND s.data_efetiva_saida IS NOT NULL;

BEGIN;

-- 2) Cópia de segurança dos valores atuais
CREATE TABLE IF NOT EXISTS backup_saida_pendentes_20261230 AS
SELECT s.id_servico, s.data_efetiva_saida
FROM servicos s
JOIN status_servico st ON st.id_status_servico = s.id_status_atual
WHERE st.nome_status = 'Pendente'
  AND s.data_efetiva_saida IS NOT NULL;

-- A tabela de cópia fica sem acesso pela API pública
ALTER TABLE backup_saida_pendentes_20261230 ENABLE ROW LEVEL SECURITY;

-- 3) Limpeza
UPDATE servicos s
SET data_efetiva_saida = NULL
FROM status_servico st
WHERE st.id_status_servico = s.id_status_atual
  AND st.nome_status = 'Pendente'
  AND s.data_efetiva_saida IS NOT NULL;

COMMIT;

-- 4) Conferir depois (esperado: 0)
SELECT count(*) AS pendentes_com_saida
FROM servicos s
JOIN status_servico st ON st.id_status_servico = s.id_status_atual
WHERE st.nome_status = 'Pendente'
  AND s.data_efetiva_saida IS NOT NULL;
