// Regras de valores da OS. Dinheiro é gravado como numeric(12,2) no banco.

/** Arredonda para centavos, evitando resíduos como 0.1 + 0.2 = 0.30000000000000004. */
export function arredondarCentavos(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/** Soma valores em centavos inteiros e devolve em reais. */
export function somarValores(valores: Array<number | null | undefined>): number {
  const centavos = valores.reduce<number>((acc, v) => acc + Math.round((v ?? 0) * 100), 0);
  return centavos / 100;
}

/** Total da OS: sempre peças + mão de obra (regra definida em 30/12/2026). */
export function calcularTotalOS(valorPecas: number | null | undefined, valorMaoDeObra: number | null | undefined): number {
  return somarValores([valorPecas, valorMaoDeObra]);
}
