-- Correção da venda do Daniel Silva (Nintendo Switch + webcam, 9x R$ 200 = R$ 1.800).
-- Hoje a venda está em 10 OS e o faturamento conta R$ 2.600 até dezembro.
-- Depois: 9 parcelas de R$ 200 (jul, set, set, out, nov, dez, jan, fev, mar).
BEGIN;

-- Cópias
CREATE TABLE backup_servicos_daniel_20261230 AS
  SELECT * FROM servicos WHERE id_servico IN ('cmricgqyf0002ju04asoqb0wb', 'cmtnoxcpq0001jv044dfhj740', 'cmu02dgnf000tjq04a16x3kma')
     OR id_servico = 'cmu02dabj0001jq04926mvw5n' OR id_servico_origem = 'cmu02dabj0001jq04926mvw5n';
CREATE TABLE backup_historico_daniel_20261230 AS
  SELECT * FROM historico_servico WHERE id_servico = 'cmu02dgnf000tjq04a16x3kma';
CREATE TABLE backup_lancamentos_daniel_20261230 AS
  SELECT * FROM lancamentos WHERE id_servico = 'cmu02dd1o000djq04k6girnme';
ALTER TABLE backup_servicos_daniel_20261230 ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_historico_daniel_20261230 ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_lancamentos_daniel_20261230 ENABLE ROW LEVEL SECURITY;

-- 1. OS de 12/07: total igual às peças (R$ 200, não R$ 1.800).
UPDATE servicos SET valor_servico = 200 WHERE id_servico = 'cmricgqyf0002ju04asoqb0wb' AND valor_servico = 1800;
-- 2. OS de 04/09 ("Parcela 2"): total igual às peças (R$ 200, hoje está zero e não entra no faturamento).
UPDATE servicos SET valor_servico = 200 WHERE id_servico = 'cmtnoxcpq0001jv044dfhj740' AND valor_servico = 0;
-- 3. Última parcela da cobrança recorrente (13/04/2027) é a parcela a mais: sai, e a série passa a ter 7.
DELETE FROM servicos WHERE id_servico = 'cmu02dgnf000tjq04a16x3kma';
UPDATE servicos SET total_recorrencias = 7
  WHERE id_servico = 'cmu02dabj0001jq04926mvw5n' OR id_servico_origem = 'cmu02dabj0001jq04926mvw5n';
-- 4. Conta a receber da OS de 13/12: vencimento e competência em 13/12 (estavam em 13/09).
UPDATE lancamentos SET data_vencimento = '2026-12-13T03:00:00Z', data_competencia = '2026-12-13T03:00:00Z'
  WHERE id_servico = 'cmu02dd1o000djq04k6girnme';

COMMIT;
