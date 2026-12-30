import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const categoriaUpdateSchema = z.object({
  nome: z.string().trim().min(1, { message: "Nome é obrigatório." }).optional(),
  descricao: z.string().optional().nullable(),
  ordem: z.number().int().optional().nullable(),
  ativo: z.boolean().optional(),
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_categoria = (await params).id;
  try {
    const data = categoriaUpdateSchema.parse(await request.json());
    const atual = await prisma.categoriaFinanceira.findUnique({ where: { id_categoria } });
    if (!atual) return NextResponse.json({ error: "Categoria não encontrada." }, { status: 404 });
    if (data.nome && data.nome !== atual.nome) {
      const repetida = await prisma.categoriaFinanceira.findUnique({
        where: { nome_tipo: { nome: data.nome, tipo: atual.tipo } },
      });
      if (repetida) return NextResponse.json({ error: "Já existe uma categoria com esse nome." }, { status: 409 });
    }
    const categoria = await prisma.categoriaFinanceira.update({ where: { id_categoria }, data });
    return NextResponse.json(categoria);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    console.error(`Erro ao atualizar categoria ${id_categoria}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

/** Apaga a categoria se ela nunca foi usada; se já tem lançamentos, só desativa. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_categoria = (await params).id;
  try {
    const usos = await prisma.lancamento.count({ where: { id_categoria } });
    if (usos > 0) {
      await prisma.categoriaFinanceira.update({ where: { id_categoria }, data: { ativo: false } });
      return NextResponse.json({ desativada: true });
    }
    await prisma.categoriaFinanceira.delete({ where: { id_categoria } });
    return NextResponse.json({ apagada: true });
  } catch (error) {
    console.error(`Erro ao remover categoria ${id_categoria}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
