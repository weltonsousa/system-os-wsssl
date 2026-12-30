export const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition bg-white focus:ring-brand-500 focus:border-brand-500 text-sm";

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
