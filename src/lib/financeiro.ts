// Regras do financeiro (fase 3): contas a pagar e a receber.
import { diaDoInstante, inicioDoDia } from "@/lib/datas";
import { arredondarCentavos } from "@/lib/valores";

export const TIPOS_LANCAMENTO = ["PAGAR", "RECEBER"] as const;
export type TipoLancamento = (typeof TIPOS_LANCAMENTO)[number];

export const STATUS_LANCAMENTO = ["ABERTO", "PAGO", "CANCELADO"] as const;
export type StatusLancamento = (typeof STATUS_LANCAMENTO)[number];

/** Situação mostrada na tela: o banco só grava ABERTO/PAGO/CANCELADO; ATRASADO é calculado. */
export type SituacaoLancamento = StatusLancamento | "ATRASADO";

export const TIPOS_CONTA = ["CAIXA", "BANCO", "CARTAO", "OUTRA"] as const;
export type TipoContaFinanceira = (typeof TIPOS_CONTA)[number];

export const FORMAS_PAGAMENTO = ["Pix", "Boleto", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Transferência", "Débito automático"] as const;

export const LABEL_TIPO_LANCAMENTO: Record<TipoLancamento, string> = {
  PAGAR: "A pagar",
  RECEBER: "A receber",
};

export const LABEL_SITUACAO: Record<SituacaoLancamento, string> = {
  ABERTO: "Em aberto",
  ATRASADO: "Atrasado",
  PAGO: "Pago",
  CANCELADO: "Cancelado",
};

export const LABEL_TIPO_CONTA: Record<TipoContaFinanceira, string> = {
  CAIXA: "Caixa",
  BANCO: "Conta bancária",
  CARTAO: "Cartão",
  OUTRA: "Outra",
};

/** Hoje (AAAA-MM-DD) em Fortaleza. */
export function hojeNaEmpresa(): string {
  return diaDoInstante(new Date());
}

/** Primeiro instante de hoje em Fortaleza: vencimento antes disso é atraso. */
export function inicioDeHoje(): Date {
  return inicioDoDia(hojeNaEmpresa());
}

/** Situação de um lançamento, com o atraso calculado no fuso da empresa. */
export function situacaoDoLancamento(
  status: StatusLancamento,
  dataVencimento: Date | string,
  referencia: Date = inicioDeHoje()
): SituacaoLancamento {
  if (status === "ABERTO" && new Date(dataVencimento).getTime() < referencia.getTime()) return "ATRASADO";
  return status;
}

/**
 * Divide um valor em parcelas iguais em centavos; a diferença dos centavos fica na primeira.
 * Ex.: 100 em 3 → 33,34 + 33,33 + 33,33.
 */
export function dividirEmParcelas(valor: number, parcelas: number): number[] {
  const totalCentavos = Math.round(valor * 100);
  const base = Math.floor(totalCentavos / parcelas);
  const resto = totalCentavos - base * parcelas;
  return Array.from({ length: parcelas }, (_, i) => arredondarCentavos((base + (i === 0 ? resto : 0)) / 100));
}

export function formatarMoeda(valor: number | null | undefined): string {
  return (valor ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
