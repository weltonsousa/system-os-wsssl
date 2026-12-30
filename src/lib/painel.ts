// Números do painel inicial: OS em aberto e atrasadas, faturamento do mês e dos últimos 12 meses,
// próximas entregas. O financeiro (a pagar e a receber) vem de lib/financeiro-resumo.
import { prisma } from "@/lib/prisma";
import { inicioDoMes, inicioDoMesSeguinte, FUSO_EMPRESA } from "@/lib/datas";
import { hojeNaEmpresa, inicioDeHoje } from "@/lib/financeiro";
import { dataReferencia, filtroFaturamento } from "@/lib/faturamento";
import { somarValores } from "@/lib/valores";

const NOMES_MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Mês ("AAAA-MM") em Fortaleza de um instante. */
function mesDoInstante(data: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO_EMPRESA, year: "numeric", month: "2-digit" }).format(data);
}

export async function montarPainel() {
  const agora = new Date();
  const hoje = inicioDeHoje();
  const [ano, mes] = hojeNaEmpresa().split("-").map(Number);

  // Os últimos 12 meses, do mais antigo ao atual.
  const meses = Array.from({ length: 12 }, (_, i) => {
    const deslocamento = mes - 12 + i; // pode ser negativo
    const a = ano + Math.floor((deslocamento) / 12);
    const m = ((deslocamento % 12) + 12) % 12 + 1;
    return { ano: a, mes: m, chave: `${a}-${String(m).padStart(2, "0")}` };
  });
  const inicio12 = inicioDoMes(meses[0].ano, meses[0].mes);
  const fimMes = inicioDoMesSeguinte(ano, mes);
  const inicioMes = inicioDoMes(ano, mes);
  const mesAnterior = meses[10];

  const naoConcluida = { status_atual: { final: false } };

  const [faturadas, emAberto, porStatus, atrasadas, proximasEntregas, statusLista] = await Promise.all([
    prisma.servico.findMany({
      where: filtroFaturamento(inicio12, new Date(fimMes.getTime() - 1), agora),
      select: { valor_servico: true, data_entrada: true, data_efetiva_saida: true, data_cobranca: true },
    }),
    prisma.servico.count({ where: naoConcluida }),
    prisma.servico.groupBy({ by: ["id_status_atual"], where: naoConcluida, _count: { _all: true } }),
    prisma.servico.findMany({
      where: { ...naoConcluida, data_previsao_saida: { lt: hoje } },
      orderBy: { data_previsao_saida: "asc" },
      select: {
        id_servico: true,
        data_previsao_saida: true,
        equipamento_descricao: true,
        descricao_problema: true,
        valor_servico: true,
        cliente: { select: { nome_completo: true, razao_social: true, nome_fantasia: true } },
        status_atual: { select: { nome_status: true } },
      },
    }),
    prisma.servico.findMany({
      where: { ...naoConcluida, data_previsao_saida: { gte: hoje } },
      orderBy: { data_previsao_saida: "asc" },
      take: 6,
      select: {
        id_servico: true,
        data_previsao_saida: true,
        equipamento_descricao: true,
        descricao_problema: true,
        valor_servico: true,
        cliente: { select: { nome_completo: true, razao_social: true, nome_fantasia: true } },
        status_atual: { select: { nome_status: true } },
      },
    }),
    prisma.statusServico.findMany({ select: { id_status_servico: true, nome_status: true, ordem: true } }),
  ]);

  const porMes = new Map<string, number[]>();
  for (const s of faturadas) {
    const chave = mesDoInstante(dataReferencia(s));
    const lista = porMes.get(chave) ?? [];
    lista.push(s.valor_servico ?? 0);
    porMes.set(chave, lista);
  }
  const serie = meses.map((m) => ({
    chave: m.chave,
    rotulo: `${NOMES_MES[m.mes - 1]}/${String(m.ano).slice(2)}`,
    valor: somarValores(porMes.get(m.chave) ?? []),
    quantidade: (porMes.get(m.chave) ?? []).length,
  }));
  const faturadoMes = serie[11];
  const faturadoAnterior = serie.find((s) => s.chave === mesAnterior.chave)!;

  // Produtos no estoque mínimo ou abaixo (só os que têm mínimo definido).
  const estoqueBaixo = await prisma.produto.findMany({
    where: { ativo: true, estoque_minimo: { gt: 0 }, estoque_atual: { lte: prisma.produto.fields.estoque_minimo } },
    orderBy: { estoque_atual: "asc" },
    take: 6,
    select: { id_produto: true, nome: true, unidade: true, estoque_atual: true, estoque_minimo: true },
  });
  const quantidadeEstoqueBaixo =
    estoqueBaixo.length < 6
      ? estoqueBaixo.length
      : await prisma.produto.count({
          where: { ativo: true, estoque_minimo: { gt: 0 }, estoque_atual: { lte: prisma.produto.fields.estoque_minimo } },
        });

  // Pendente de cobrar: OS em aberto com valor (o que ainda vai virar faturamento).
  const valorEmAberto = await prisma.servico.aggregate({
    where: { ...naoConcluida, valor_servico: { gt: 0 } },
    _sum: { valor_servico: true },
  });

  const nomeStatus = new Map(statusLista.map((s) => [s.id_status_servico, s]));
  const abertasPorStatus = porStatus
    .map((g) => ({
      nome: nomeStatus.get(g.id_status_atual)?.nome_status ?? "Sem status",
      ordem: nomeStatus.get(g.id_status_atual)?.ordem ?? 99,
      quantidade: g._count._all,
    }))
    .sort((a, b) => a.ordem - b.ordem);

  return {
    mes: { ano, mes, inicio: inicioMes },
    os: {
      emAberto,
      abertasPorStatus,
      atrasadas: atrasadas.length,
      listaAtrasadas: atrasadas.slice(0, 6),
      proximasEntregas,
      valorEmAberto: valorEmAberto._sum.valor_servico ? Number(valorEmAberto._sum.valor_servico) : 0,
    },
    estoque: { baixo: estoqueBaixo, quantidadeBaixo: quantidadeEstoqueBaixo },
    faturamento: {
      mes: faturadoMes.valor,
      quantidadeMes: faturadoMes.quantidade,
      mesAnterior: faturadoAnterior.valor,
      variacao: faturadoAnterior.valor > 0 ? (faturadoMes.valor - faturadoAnterior.valor) / faturadoAnterior.valor : null,
      serie,
      total12Meses: somarValores(serie.map((s) => s.valor)),
    },
  };
}

export type DadosPainel = Awaited<ReturnType<typeof montarPainel>>;
