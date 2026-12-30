// Datas no fuso da empresa (Fortaleza, UTC-03:00, sem horário de verão).
// O banco grava instantes (timestamptz); estas funções decidem em que dia e mês
// cada instante cai para a empresa, no servidor (UTC na Vercel) e no navegador.

export const FUSO_EMPRESA = "America/Fortaleza";
const OFFSET_EMPRESA = "-03:00";

const pad = (n: number) => String(n).padStart(2, "0");

/** Meia-noite de um dia ("AAAA-MM-DD") em Fortaleza. */
export function inicioDoDia(dia: string): Date {
  return new Date(`${dia}T00:00:00.000${OFFSET_EMPRESA}`);
}

/** Último milissegundo de um dia ("AAAA-MM-DD") em Fortaleza. */
export function fimDoDia(dia: string): Date {
  return new Date(`${dia}T23:59:59.999${OFFSET_EMPRESA}`);
}

/** Primeiro instante do mês (mes de 1 a 12) em Fortaleza. */
export function inicioDoMes(ano: number, mes: number): Date {
  return new Date(`${ano}-${pad(mes)}-01T00:00:00.000${OFFSET_EMPRESA}`);
}

/** Primeiro instante do mês seguinte em Fortaleza (limite exclusivo do mês). */
export function inicioDoMesSeguinte(ano: number, mes: number): Date {
  return mes === 12 ? inicioDoMes(ano + 1, 1) : inicioDoMes(ano, mes + 1);
}

/** Converte o valor de um <input type="date"> para ISO, como meia-noite em Fortaleza. */
export function diaParaISO(dia: string | null | undefined): string | null {
  return dia ? inicioDoDia(dia).toISOString() : null;
}

/** Dia ("AAAA-MM-DD") em Fortaleza de um instante, para preencher um <input type="date">. */
export function diaDoInstante(valor: Date | string | null | undefined): string {
  if (!valor) return "";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "";
  // en-CA formata como AAAA-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_EMPRESA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
}

/** Data no padrão brasileiro (dd/mm/aaaa), no fuso de Fortaleza. */
export function formatarData(valor: Date | string | null | undefined): string {
  if (!valor) return "";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleDateString("pt-BR", { timeZone: FUSO_EMPRESA });
}

/** Data e hora no padrão brasileiro, no fuso de Fortaleza. */
export function formatarDataHora(valor: Date | string | null | undefined): string {
  if (!valor) return "";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleString("pt-BR", { timeZone: FUSO_EMPRESA });
}

/**
 * Soma meses mantendo o dia e o horário de Fortaleza.
 * Se o mês de destino não tem o dia (ex.: 31), usa o último dia desse mês.
 */
export function adicionarMeses(data: Date, meses: number): Date {
  // Fortaleza não tem horário de verão: deslocar 3 h dá a "hora local" em UTC.
  const local = new Date(data.getTime() - 3 * 60 * 60 * 1000);
  const ano = local.getUTCFullYear();
  const mes = local.getUTCMonth() + meses;
  const dia = local.getUTCDate();
  const ultimoDia = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const resultadoLocal = Date.UTC(
    ano,
    mes,
    Math.min(dia, ultimoDia),
    local.getUTCHours(),
    local.getUTCMinutes(),
    local.getUTCSeconds(),
    local.getUTCMilliseconds()
  );
  return new Date(resultadoLocal + 3 * 60 * 60 * 1000);
}
