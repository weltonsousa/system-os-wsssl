// Resumo do financeiro para o painel: atrasados, a vencer nos próximos 7 dias e o mês atual.
import { prisma } from "@/lib/prisma";
import { inicioDoDia } from "@/lib/datas";
import { hojeNaEmpresa, inicioDeHoje } from "@/lib/financeiro";
import { comSituacao, includeLancamento, periodoDoMes } from "@/lib/financeiro-servidor";
import { somarValores } from "@/lib/valores";

export async function resumoFinanceiro() {
  const hoje = inicioDeHoje();
  const daqui8Dias = new Date(inicioDoDia(hojeNaEmpresa()).getTime() + 8 * 24 * 60 * 60 * 1000);
  const [ano, mes] = hojeNaEmpresa().split("-").map(Number);
  const { inicio, fim } = periodoDoMes(ano, mes);

  const [atrasados, proximos, pagosNoMes] = await Promise.all([
    prisma.lancamento.findMany({
      where: { status: "ABERTO", data_vencimento: { lt: hoje } },
      orderBy: { data_vencimento: "asc" },
      include: includeLancamento,
    }),
    prisma.lancamento.findMany({
      where: { status: "ABERTO", data_vencimento: { gte: hoje, lt: daqui8Dias } },
      orderBy: { data_vencimento: "asc" },
      include: includeLancamento,
    }),
    prisma.lancamento.findMany({
      where: { status: "PAGO", data_pagamento: { gte: inicio, lt: fim } },
      select: { tipo: true, valor: true, valor_pago: true },
    }),
  ]);

  const total = (itens: { tipo: string; valor: number }[], tipo: string) =>
    somarValores(itens.filter((l) => l.tipo === tipo).map((l) => l.valor));

  return {
    atrasados: {
      pagar: total(atrasados, "PAGAR"),
      receber: total(atrasados, "RECEBER"),
      itens: atrasados.slice(0, 8).map((l) => comSituacao(l, hoje)),
      quantidade: atrasados.length,
    },
    proximos7Dias: {
      pagar: total(proximos, "PAGAR"),
      receber: total(proximos, "RECEBER"),
      itens: proximos.slice(0, 8).map((l) => comSituacao(l, hoje)),
      quantidade: proximos.length,
    },
    mesAtual: {
      ano,
      mes,
      pago: somarValores(pagosNoMes.filter((l) => l.tipo === "PAGAR").map((l) => l.valor_pago ?? l.valor)),
      recebido: somarValores(pagosNoMes.filter((l) => l.tipo === "RECEBER").map((l) => l.valor_pago ?? l.valor)),
    },
  };
}
