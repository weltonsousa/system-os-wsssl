// Parte do financeiro que roda só no servidor (usa o Prisma).
import { randomUUID } from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { adicionarMeses, inicioDoMes, inicioDoMesSeguinte } from "@/lib/datas";
import {
  dividirEmParcelas,
  inicioDeHoje,
  situacaoDoLancamento,
  type StatusLancamento,
  type TipoLancamento,
} from "@/lib/financeiro";
import { somarValores } from "@/lib/valores";

type Db = Pick<typeof prisma, "lancamento" | "categoriaFinanceira">;

const pessoaResumo = { nome_completo: true, razao_social: true, nome_fantasia: true } as const;

export const includeLancamento = {
  categoria: { select: { id_categoria: true, nome: true } },
  conta: { select: { id_conta: true, nome: true } },
  cliente: { select: { id_cliente: true, ...pessoaResumo } },
  fornecedor: { select: { id_fornecedor: true, ...pessoaResumo } },
  servico: { select: { id_servico: true, descricao_problema: true } },
} satisfies Prisma.LancamentoInclude;

/** Acrescenta a situação (com o atraso calculado) ao lançamento que vai para a tela. */
export function comSituacao<T extends { status: StatusLancamento; data_vencimento: Date }>(l: T, hoje = inicioDeHoje()) {
  return { ...l, situacao: situacaoDoLancamento(l.status, l.data_vencimento, hoje) };
}

export type FiltroLancamentos = {
  tipo?: string | null;
  situacao?: string | null; // ABERTO | ATRASADO | PENDENTE (aberto + atrasado) | PAGO | CANCELADO
  ano?: number | null;
  mes?: number | null;
  campoData?: string | null; // vencimento | pagamento | competencia
  id_categoria?: string | null;
  id_conta?: string | null;
  id_servico?: string | null;
  id_cliente?: string | null;
  id_fornecedor?: string | null;
  busca?: string | null;
};

/** Filtro do Prisma a partir dos parâmetros da tela de lançamentos. */
export function montarFiltro(f: FiltroLancamentos, hoje = inicioDeHoje()): Prisma.LancamentoWhereInput {
  const where: Prisma.LancamentoWhereInput = {};
  if (f.tipo === "PAGAR" || f.tipo === "RECEBER") where.tipo = f.tipo;

  switch (f.situacao) {
    case "ABERTO":
      where.status = "ABERTO";
      where.data_vencimento = { gte: hoje };
      break;
    case "ATRASADO":
      where.status = "ABERTO";
      where.data_vencimento = { lt: hoje };
      break;
    case "PENDENTE":
      where.status = "ABERTO";
      break;
    case "PAGO":
    case "CANCELADO":
      where.status = f.situacao;
      break;
    case "TODOS":
      break;
    default:
      // Sem filtro de situação, os cancelados ficam de fora.
      where.status = { not: "CANCELADO" };
  }

  if (f.ano && f.mes) {
    const periodo = { gte: inicioDoMes(f.ano, f.mes), lt: inicioDoMesSeguinte(f.ano, f.mes) };
    const campo =
      f.campoData === "pagamento" ? "data_pagamento" : f.campoData === "competencia" ? "data_competencia" : "data_vencimento";
    // Junta com o filtro de atraso/aberto quando os dois usam o vencimento.
    if (campo === "data_vencimento" && where.data_vencimento) {
      where.AND = [{ data_vencimento: where.data_vencimento }, { data_vencimento: periodo }];
      delete where.data_vencimento;
    } else {
      where[campo] = periodo;
    }
  }

  if (f.id_categoria) where.id_categoria = f.id_categoria;
  if (f.id_conta) where.id_conta = f.id_conta;
  if (f.id_servico) where.id_servico = f.id_servico;
  if (f.id_cliente) where.id_cliente = f.id_cliente;
  if (f.id_fornecedor) where.id_fornecedor = f.id_fornecedor;

  if (f.busca) {
    const contem = { contains: f.busca, mode: "insensitive" as const };
    where.OR = [
      { descricao: contem },
      { observacao: contem },
      { cliente: { OR: [{ nome_completo: contem }, { razao_social: contem }, { nome_fantasia: contem }] } },
      { fornecedor: { OR: [{ nome_completo: contem }, { razao_social: contem }, { nome_fantasia: contem }] } },
    ];
  }
  return where;
}

/** Totais por tipo e situação de um conjunto de lançamentos (cancelados não somam). */
export async function calcularTotais(where: Prisma.LancamentoWhereInput, hoje = inicioDeHoje()) {
  const itens = await prisma.lancamento.findMany({
    where,
    select: { tipo: true, status: true, valor: true, valor_pago: true, data_vencimento: true },
  });
  const vazio = () => ({ aberto: [] as number[], atrasado: [] as number[], pago: [] as number[] });
  const grupos = { PAGAR: vazio(), RECEBER: vazio() };
  for (const l of itens) {
    const g = grupos[l.tipo];
    const situacao = situacaoDoLancamento(l.status, l.data_vencimento, hoje);
    if (situacao === "ABERTO") g.aberto.push(l.valor);
    else if (situacao === "ATRASADO") g.atrasado.push(l.valor);
    else if (situacao === "PAGO") g.pago.push(l.valor_pago ?? l.valor);
  }
  const resumir = (g: ReturnType<typeof vazio>) => {
    const aberto = somarValores(g.aberto);
    const atrasado = somarValores(g.atrasado);
    const pago = somarValores(g.pago);
    return { aberto, atrasado, pago, previsto: somarValores([aberto, atrasado, pago]) };
  };
  return { pagar: resumir(grupos.PAGAR), receber: resumir(grupos.RECEBER), quantidade: itens.length };
}

export type NovoLancamento = {
  tipo: TipoLancamento;
  descricao: string;
  id_categoria: string;
  id_conta?: string | null;
  valor: number;
  data_vencimento: Date;
  data_competencia?: Date | null;
  forma_pagamento?: string | null;
  id_cliente?: string | null;
  id_fornecedor?: string | null;
  id_servico?: string | null;
  observacao?: string | null;
  // UNICO: um lançamento. PARCELADO: divide o valor em N parcelas mensais.
  // RECORRENTE: repete o mesmo valor por N meses (contas fixas, como contabilidade).
  modo: "UNICO" | "PARCELADO" | "RECORRENTE";
  quantidade?: number;
  // Só para lançamento único: já nasce pago.
  pagamento?: { data_pagamento: Date; valor_pago?: number | null; id_conta?: string | null; forma_pagamento?: string | null } | null;
};

export class ErroFinanceiro extends Error {}

/** Cria o lançamento (ou as parcelas / repetições) numa única transação. */
export async function criarLancamentos(dados: NovoLancamento, db: Db = prisma) {
  const categoria = await db.categoriaFinanceira.findUnique({ where: { id_categoria: dados.id_categoria } });
  if (!categoria) throw new ErroFinanceiro("Categoria não encontrada.");
  if (categoria.tipo !== dados.tipo) {
    throw new ErroFinanceiro(
      dados.tipo === "PAGAR" ? "Escolha uma categoria de despesa." : "Escolha uma categoria de receita."
    );
  }

  const quantidade = dados.modo === "UNICO" ? 1 : Math.max(2, Math.min(60, dados.quantidade ?? 2));
  if (dados.pagamento && quantidade > 1) {
    throw new ErroFinanceiro("Só dá para lançar já pago um lançamento único. Dê baixa nas parcelas depois.");
  }
  const valores = dados.modo === "PARCELADO" ? dividirEmParcelas(dados.valor, quantidade) : Array(quantidade).fill(dados.valor);
  const id_grupo = quantidade > 1 ? randomUUID() : null;
  const competenciaBase = dados.data_competencia ?? dados.data_vencimento;

  const linhas: Prisma.LancamentoCreateManyInput[] = valores.map((valor, i) => ({
    tipo: dados.tipo,
    descricao: dados.descricao,
    id_categoria: dados.id_categoria,
    id_conta: dados.pagamento?.id_conta ?? dados.id_conta ?? null,
    valor,
    data_vencimento: adicionarMeses(dados.data_vencimento, i),
    data_competencia: dados.modo === "PARCELADO" ? competenciaBase : adicionarMeses(competenciaBase, i),
    forma_pagamento: dados.pagamento?.forma_pagamento ?? dados.forma_pagamento ?? null,
    id_cliente: dados.id_cliente ?? null,
    id_fornecedor: dados.id_fornecedor ?? null,
    id_servico: dados.id_servico ?? null,
    observacao: dados.observacao ?? null,
    parcela: quantidade > 1 ? i + 1 : null,
    total_parcelas: quantidade > 1 ? quantidade : null,
    id_grupo,
    recorrente: dados.modo === "RECORRENTE",
    ...(dados.pagamento
      ? { status: "PAGO" as const, data_pagamento: dados.pagamento.data_pagamento, valor_pago: dados.pagamento.valor_pago ?? valor }
      : {}),
  }));

  return db.lancamento.createManyAndReturn({ data: linhas });
}

/** Período de um mês (para relatórios). */
export function periodoDoMes(ano: number, mes: number) {
  return { inicio: inicioDoMes(ano, mes), fim: inicioDoMesSeguinte(ano, mes) };
}
