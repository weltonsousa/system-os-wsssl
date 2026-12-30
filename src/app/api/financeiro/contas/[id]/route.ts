import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const contaUpdateSchema = z.object({
  nome: z.string().trim().min(1, { message: "Nome é obrigatório." }).optional(),
  tipo: z.enum(["CAIXA", "BANCO", "CARTAO", "OUTRA"]).optional(),
  saldo_inicial: z.number().optional(),
  data_saldo_inicial: z.string().datetime({ offset: true }).optional().nullable(),
  ativo: z.boolean().optional(),
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_conta = (await params).id;
  try {
    const data = contaUpdateSchema.parse(await request.json());
    const atual = await prisma.contaFinanceira.findUnique({ where: { id_conta } });
    if (!atual) return NextResponse.json({ error: "Conta não encontrada." }, { status: 404 });
    if (data.nome && data.nome !== atual.nome) {
      const repetida = await prisma.contaFinanceira.findUnique({ where: { nome: data.nome } });
      if (repetida) return NextResponse.json({ error: "Já existe uma conta com esse nome." }, { status: 409 });
    }
    const conta = await prisma.contaFinanceira.update({ where: { id_conta }, data });
    return NextResponse.json(conta);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    console.error(`Erro ao atualizar conta ${id_conta}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

/** Apaga a conta se ela nunca foi usada; se já tem lançamentos, só desativa. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_conta = (await params).id;
  try {
    const usos = await prisma.lancamento.count({ where: { id_conta } });
    if (usos > 0) {
      await prisma.contaFinanceira.update({ where: { id_conta }, data: { ativo: false } });
      return NextResponse.json({ desativada: true });
    }
    await prisma.contaFinanceira.delete({ where: { id_conta } });
    return NextResponse.json({ apagada: true });
  } catch (error) {
    console.error(`Erro ao remover conta ${id_conta}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
