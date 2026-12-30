import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diaDoInstante } from "@/lib/datas";
import { hojeNaEmpresa } from "@/lib/financeiro";
import { periodoDoMes } from "@/lib/financeiro-servidor";
import { somarValores } from "@/lib/valores";

type Dia = {
  dia: string;
  entradas_realizadas: number;
  saidas_realizadas: number;
  entradas_previstas: number;
  saidas_previstas: number;
  saldo_realizado: number;
  saldo_projetado: number;
};

/**
 * Fluxo de caixa do mês, dia a dia: o realizado (lançamentos pagos, pela data do pagamento)
 * e o previsto (em aberto, pelo vencimento), com o saldo acumulado.
 * O saldo de partida é o saldo inicial das contas mais tudo o que foi pago antes do mês.
 * Pagamentos anteriores à data do saldo inicial de uma conta não contam, porque já estão nesse saldo.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const [anoHoje, mesHoje] = hojeNaEmpresa().split("-").map(Number);
  const ano = parseInt(searchParams.get("ano") || "", 10) || anoHoje;
  const mes = parseInt(searchParams.get("mes") || "", 10) || mesHoje;
  const id_conta = searchParams.get("id_conta") || null;
  const { inicio, fim } = periodoDoMes(ano, mes);

  try {
    const contas = await prisma.contaFinanceira.findMany({
      where: id_conta ? { id_conta } : { ativo: true },
      select: { id_conta: true, saldo_inicial: true, data_saldo_inicial: true },
    });
    const inicioDaConta = new Map(contas.map((c) => [c.id_conta, c.data_saldo_inicial]));
    const filtroConta = id_conta ? { id_conta } : {};

    const [pagos, abertosNoMes, atrasadosAntes] = await Promise.all([
      prisma.lancamento.findMany({
        where: { ...filtroConta, status: "PAGO", data_pagamento: { lt: fim } },
        select: { tipo: true, valor: true, valor_pago: true, data_pagamento: true, id_conta: true },
      }),
      prisma.lancamento.findMany({
        where: { ...filtroConta, status: "ABERTO", data_vencimento: { gte: inicio, lt: fim } },
        select: { tipo: true, valor: true, data_vencimento: true },
      }),
      prisma.lancamento.groupBy({
        by: ["tipo"],
        where: { ...filtroConta, status: "ABERTO", data_vencimento: { lt: inicio } },
        _sum: { valor: true },
        _count: true,
      }),
    ]);

    const contaNoSaldo = (l: { id_conta: string | null; data_pagamento: Date | null }) => {
      if (!l.id_conta) return true;
      const desde = inicioDaConta.get(l.id_conta);
      return !desde || (l.data_pagamento !== null && l.data_pagamento >= desde);
    };

    const sinal = (tipo: "PAGAR" | "RECEBER") => (tipo === "RECEBER" ? 1 : -1);
    let saldoInicial = somarValores(contas.map((c) => c.saldo_inicial));
    const dias = new Map<string, Dia>();
    const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    for (let d = 1; d <= ultimoDia; d++) {
      const dia = `${ano}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      dias.set(dia, { dia, entradas_realizadas: 0, saidas_realizadas: 0, entradas_previstas: 0, saidas_previstas: 0, saldo_realizado: 0, saldo_projetado: 0 });
    }

    for (const l of pagos) {
      if (!contaNoSaldo(l)) continue;
      const valor = l.valor_pago ?? l.valor;
      if (l.data_pagamento! < inicio) {
        saldoInicial = somarValores([saldoInicial, sinal(l.tipo) * valor]);
        continue;
      }
      const d = dias.get(diaDoInstante(l.data_pagamento));
      if (!d) continue;
      if (l.tipo === "RECEBER") d.entradas_realizadas = somarValores([d.entradas_realizadas, valor]);
      else d.saidas_realizadas = somarValores([d.saidas_realizadas, valor]);
    }
    for (const l of abertosNoMes) {
      const d = dias.get(diaDoInstante(l.data_vencimento));
      if (!d) continue;
      if (l.tipo === "RECEBER") d.entradas_previstas = somarValores([d.entradas_previstas, l.valor]);
      else d.saidas_previstas = somarValores([d.saidas_previstas, l.valor]);
    }

    let realizado = saldoInicial;
    let projetado = saldoInicial;
    for (const d of dias.values()) {
      realizado = somarValores([realizado, d.entradas_realizadas, -d.saidas_realizadas]);
      projetado = somarValores([projetado, d.entradas_realizadas, -d.saidas_realizadas, d.entradas_previstas, -d.saidas_previstas]);
      d.saldo_realizado = realizado;
      d.saldo_projetado = projetado;
    }

    const lista = [...dias.values()];
    const soma = (campo: keyof Omit<Dia, "dia">) => somarValores(lista.map((d) => d[campo]));
    const atrasado = (tipo: "PAGAR" | "RECEBER") => {
      const g = atrasadosAntes.find((a) => a.tipo === tipo);
      return { valor: g?._sum.valor?.toNumber() ?? 0, quantidade: g?._count ?? 0 };
    };

    return NextResponse.json({
      ano,
      mes,
      saldo_inicial: saldoInicial,
      totais: {
        entradas_realizadas: soma("entradas_realizadas"),
        saidas_realizadas: soma("saidas_realizadas"),
        entradas_previstas: soma("entradas_previstas"),
        saidas_previstas: soma("saidas_previstas"),
        saldo_realizado: realizado,
        saldo_projetado: projetado,
      },
      atrasados_de_meses_anteriores: { receber: atrasado("RECEBER"), pagar: atrasado("PAGAR") },
      dias: lista,
    });
  } catch (error) {
    console.error("Erro ao montar o fluxo de caixa:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
