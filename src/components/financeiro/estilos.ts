export const inputClass =
  "mt-1 block w-full border border-slate-300 rounded-md p-2 text-slate-900 bg-white focus:ring-indigo-500 focus:border-indigo-500 text-sm";

export const corSituacao: Record<string, string> = {
  ABERTO: "bg-sky-100 text-sky-800",
  ATRASADO: "bg-rose-100 text-rose-800",
  PAGO: "bg-emerald-100 text-emerald-800",
  CANCELADO: "bg-slate-200 text-slate-600",
};

export function nomePessoa(p?: { nome_completo?: string | null; razao_social?: string | null; nome_fantasia?: string | null } | null) {
  return p ? p.nome_fantasia || p.razao_social || p.nome_completo || "" : "";
}

/** Lê um campo de valor digitado em reais ("1.234,56" ou "1234.56") e devolve number. */
export function lerValor(texto: string): number {
  const limpo = texto.trim().replace(/\s|R\$/g, "");
  if (!limpo) return NaN;
  const normalizado = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  return Number(normalizado);
}

export function valorParaCampo(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? "" : valor.toFixed(2).replace(".", ",");
}
