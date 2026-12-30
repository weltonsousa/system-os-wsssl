import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { comSituacao, includeLancamento } from "@/lib/financeiro-servidor";

const dataISO = z.string().datetime({ offset: true });

const lancamentoUpdateSchema = z.object({
  descricao: z.string().trim().min(1, { message: "Descrição é obrigatória." }).optional(),
  id_categoria: z.string().min(1).optional(),
  id_conta: z.string().optional().nullable(),
  valor: z.number().positive({ message: "O valor deve ser maior que zero." }).optional(),
  data_vencimento: dataISO.optional(),
  data_competencia: dataISO.optional(),
  forma_pagamento: z.string().optional().nullable(),
  id_cliente: z.string().optional().nullable(),
  id_fornecedor: z.string().optional().nullable(),
  observacao: z.string().optional().nullable(),
  // Cancelar ou reabrir. Para marcar como pago, use a baixa.
  status: z.enum(["ABERTO", "CANCELADO"]).optional(),
  // ESTE: só este lançamento. PROXIMOS: este e os seguintes em aberto do mesmo grupo
  // (descrição, categoria, conta, valor, forma de pagamento, pessoa e observação; as datas não mudam nos outros).
  escopo: z.enum(["ESTE", "PROXIMOS"]).default("ESTE"),
});

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_lancamento = (await params).id;
  try {
    const lancamento = await prisma.lancamento.findUnique({ where: { id_lancamento }, include: includeLancamento });
    if (!lancamento) return NextResponse.json({ error: "Lançamento não encontrado." }, { status: 404 });
    const grupo = lancamento.id_grupo
      ? await prisma.lancamento.findMany({
          where: { id_grupo: lancamento.id_grupo },
          orderBy: { parcela: "asc" },
          select: { id_lancamento: true, parcela: true, total_parcelas: true, valor: true, valor_pago: true, data_vencimento: true, status: true },
        })
      : [];
    return NextResponse.json({ ...comSituacao(lancamento), grupo: grupo.map((g) => comSituacao(g)) });
  } catch (error) {
    console.error(`Erro ao buscar lançamento ${id_lancamento}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_lancamento = (await params).id;
  try {
    const { escopo, status, data_vencimento, data_competencia, ...campos } = lancamentoUpdateSchema.parse(await request.json());
    const atual = await prisma.lancamento.findUnique({ where: { id_lancamento } });
    if (!atual) return NextResponse.json({ error: "Lançamento não encontrado." }, { status: 404 });

    if (status && atual.status === "PAGO") {
      return NextResponse.json({ error: "Este lançamento já está pago. Desfaça a baixa antes de cancelar ou reabrir." }, { status: 400 });
    }
    if (campos.id_categoria && campos.id_categoria !== atual.id_categoria) {
      const categoria = await prisma.categoriaFinanceira.findUnique({ where: { id_categoria: campos.id_categoria } });
      if (!categoria || categoria.tipo !== atual.tipo) {
        return NextResponse.json({ error: "Categoria inválida para este tipo de lançamento." }, { status: 400 });
      }
    }

    const dados: Prisma.LancamentoUncheckedUpdateManyInput = { ...campos };
    if (atual.tipo === "PAGAR") dados.id_cliente = null;
    if (atual.tipo === "RECEBER") dados.id_fornecedor = null;

    const atualizado = await prisma.$transaction(async (tx) => {
      if (escopo === "PROXIMOS" && atual.id_grupo && atual.parcela) {
        await tx.lancamento.updateMany({
          where: { id_grupo: atual.id_grupo, parcela: { gt: atual.parcela }, status: "ABERTO" },
          data: dados,
        });
      }
      return tx.lancamento.update({
        where: { id_lancamento },
        data: {
          ...dados,
          ...(status ? { status } : {}),
          ...(data_vencimento ? { data_vencimento: new Date(data_vencimento) } : {}),
          ...(data_competencia ? { data_competencia: new Date(data_competencia) } : {}),
        },
        include: includeLancamento,
      });
    });
    return NextResponse.json(comSituacao(atualizado));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    console.error(`Erro ao atualizar lançamento ${id_lancamento}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

/**
 * Exclui o lançamento. Com ?escopo=PROXIMOS, exclui também os seguintes em aberto do mesmo grupo.
 * Lançamento pago não é excluído: desfaça a baixa antes.
 */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_lancamento = (await params).id;
  const escopo = new URL(request.url).searchParams.get("escopo") === "PROXIMOS" ? "PROXIMOS" : "ESTE";
  try {
    const atual = await prisma.lancamento.findUnique({ where: { id_lancamento } });
    if (!atual) return NextResponse.json({ error: "Lançamento não encontrado." }, { status: 404 });
    if (atual.status === "PAGO") {
      return NextResponse.json({ error: "Este lançamento já está pago. Desfaça a baixa antes de excluir." }, { status: 400 });
    }
    const resultado = await prisma.$transaction(async (tx) => {
      let outros = 0;
      if (escopo === "PROXIMOS" && atual.id_grupo && atual.parcela) {
        outros = (
          await tx.lancamento.deleteMany({
            where: { id_grupo: atual.id_grupo, parcela: { gt: atual.parcela }, status: { not: "PAGO" } },
          })
        ).count;
      }
      await tx.lancamento.delete({ where: { id_lancamento } });
      return outros + 1;
    });
    return NextResponse.json({ excluidos: resultado });
  } catch (error) {
    console.error(`Erro ao excluir lançamento ${id_lancamento}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
