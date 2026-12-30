// Regras do estoque. Toda mudança de quantidade passa por movimentar(), dentro de uma transação,
// para o saldo do produto e o histórico de movimentos nunca ficarem diferentes.
import type { TipoMovimentoEstoque } from "@prisma/client";
import type { prisma } from "@/lib/prisma";
import { z } from "zod";

// O cliente do Prisma (com as extensões de lib/prisma) ou a transação aberta com ele.
type Transacao = Pick<typeof prisma, "produto" | "movimentoEstoque" | "itemServico">;

export const LABEL_MOVIMENTO: Record<TipoMovimentoEstoque, string> = {
  ENTRADA: "Entrada",
  SAIDA: "Saída na OS",
  AJUSTE: "Ajuste",
  ESTORNO: "Devolvido ao estoque",
};

export async function movimentar(
  tx: Transacao,
  dados: {
    id_produto: string;
    tipo: TipoMovimentoEstoque;
    /** Positivo entra no estoque, negativo sai. */
    quantidade: number;
    custo_unitario?: number | null;
    id_fornecedor?: string | null;
    id_servico?: string | null;
    observacao?: string | null;
  }
) {
  const produto = await tx.produto.update({
    where: { id_produto: dados.id_produto },
    data: { estoque_atual: { increment: dados.quantidade } },
    select: { estoque_atual: true },
  });
  return tx.movimentoEstoque.create({
    data: {
      id_produto: dados.id_produto,
      tipo: dados.tipo,
      quantidade: dados.quantidade,
      saldo_apos: produto.estoque_atual,
      custo_unitario: dados.custo_unitario ?? null,
      id_fornecedor: dados.id_fornecedor ?? null,
      id_servico: dados.id_servico ?? null,
      observacao: dados.observacao ?? null,
    },
  });
}

/** Devolve ao estoque os produtos de uma OS (antes de excluí-la). */
export async function devolverItensDaOS(tx: Transacao, id_servico: string, motivo: string) {
  const itens = await tx.itemServico.findMany({ where: { id_servico } });
  for (const item of itens) {
    await movimentar(tx, {
      id_produto: item.id_produto,
      tipo: "ESTORNO",
      quantidade: item.quantidade,
      id_servico,
      observacao: motivo,
    });
  }
  return itens.length;
}

const dinheiro = z.number().min(0).max(9_999_999_999.99).transform((v) => Math.round(v * 100) / 100);
const textoOpcional = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v ? v : null));

export const produtoSchema = z.object({
  nome: z.string().trim().min(1, { message: "Nome é obrigatório." }),
  codigo: textoOpcional,
  descricao: textoOpcional,
  categoria: textoOpcional,
  unidade: z.string().trim().min(1).max(10).default("UN"),
  preco_custo: dinheiro.default(0),
  preco_venda: dinheiro.default(0),
  estoque_minimo: z.number().int().min(0).default(0),
  id_fornecedor: z.string().optional().nullable().transform((v) => (v ? v : null)),
  ativo: z.boolean().default(true),
});

export const produtoNovoSchema = produtoSchema.extend({
  /** Quantidade que já existe hoje; vira um movimento de entrada inicial. */
  estoque_inicial: z.number().int().min(0).default(0),
});

export const movimentoManualSchema = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("ENTRADA"),
    quantidade: z.number().int().positive({ message: "A quantidade da entrada precisa ser maior que zero." }),
    custo_unitario: dinheiro.optional().nullable(),
    atualizar_custo: z.boolean().default(false),
    id_fornecedor: z.string().optional().nullable().transform((v) => (v ? v : null)),
    observacao: textoOpcional,
  }),
  z.object({
    tipo: z.literal("AJUSTE"),
    /** Quantidade contada; o sistema calcula a diferença. */
    saldo_contado: z.number().int().min(0),
    observacao: textoOpcional,
  }),
]);

export const itemServicoSchema = z.object({
  id_produto: z.string().min(1),
  quantidade: z.number().int().positive({ message: "A quantidade precisa ser maior que zero." }),
  preco_unitario: dinheiro.optional(),
});

export function abaixoDoMinimo(p: { estoque_atual: number; estoque_minimo: number; ativo?: boolean }) {
  return (p.ativo ?? true) && p.estoque_minimo > 0 && p.estoque_atual <= p.estoque_minimo;
}
