// Regra do faturamento, usada pelo relatório e pelo painel.
// Faturado = OS com status final (concluída) e com valor, contada no dia de referência:
// - a data de cobrança, quando existe (agora ou a data futura informada na OS);
// - senão a data de saída, quando ela existe e não é anterior à entrada;
// - senão a data de entrada (OS sem saída, ou repetições recorrentes antigas gravadas com a saída
//   do dia em que a série foi criada).
// Nunca conta datas no futuro (ex.: parcelas ainda não cobradas).
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { filtroStatusFinal } from "@/lib/status";

export function filtroFaturamento(inicio: Date, fim: Date, agora: Date = new Date()): Prisma.ServicoWhereInput {
  const fimEfetivo = fim > agora ? agora : fim;
  const campos = prisma.servico.fields;
  return {
    status_atual: filtroStatusFinal,
    valor_servico: { gt: 0 },
    OR: [
      { data_cobranca: { gte: inicio, lte: fimEfetivo } },
      {
        data_cobranca: null,
        AND: [
          { data_efetiva_saida: { gte: inicio, lte: fimEfetivo } },
          { data_efetiva_saida: { gte: campos.data_entrada } },
        ],
      },
      {
        data_cobranca: null,
        data_entrada: { gte: inicio, lte: fimEfetivo },
        OR: [{ data_efetiva_saida: null }, { data_efetiva_saida: { lt: campos.data_entrada } }],
      },
    ],
  };
}

/** Dia em que a OS conta no faturamento (a mesma regra do filtro acima). */
export function dataReferencia(s: { data_entrada: Date; data_efetiva_saida: Date | null; data_cobranca: Date | null }) {
  return (
    s.data_cobranca ??
    (s.data_efetiva_saida && s.data_efetiva_saida >= s.data_entrada ? s.data_efetiva_saida : s.data_entrada)
  );
}
