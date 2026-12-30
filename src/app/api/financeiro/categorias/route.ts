import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const categoriaSchema = z.object({
  nome: z.string().trim().min(1, { message: "Nome é obrigatório." }),
  tipo: z.enum(["PAGAR", "RECEBER"]),
  descricao: z.string().optional().nullable(),
  ordem: z.number().int().optional().nullable(),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tipo = searchParams.get("tipo");
  const incluirInativas = searchParams.get("inativas") === "1";
  try {
    const categorias = await prisma.categoriaFinanceira.findMany({
      where: {
        ...(tipo === "PAGAR" || tipo === "RECEBER" ? { tipo } : {}),
        ...(incluirInativas ? {} : { ativo: true }),
      },
      orderBy: [{ tipo: "asc" }, { ordem: { sort: "asc", nulls: "last" } }, { nome: "asc" }],
      include: { _count: { select: { lancamentos: true } } },
    });
    return NextResponse.json({ data: categorias });
  } catch (error) {
    console.error("Erro ao buscar categorias financeiras:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = categoriaSchema.parse(await request.json());
    const existente = await prisma.categoriaFinanceira.findUnique({
      where: { nome_tipo: { nome: data.nome, tipo: data.tipo } },
    });
    if (existente) {
      if (!existente.ativo) {
        const reativada = await prisma.categoriaFinanceira.update({
          where: { id_categoria: existente.id_categoria },
          data: { ativo: true, descricao: data.descricao ?? existente.descricao, ordem: data.ordem ?? existente.ordem },
        });
        return NextResponse.json(reativada, { status: 200 });
      }
      return NextResponse.json({ error: "Já existe uma categoria com esse nome." }, { status: 409 });
    }
    const categoria = await prisma.categoriaFinanceira.create({ data });
    return NextResponse.json(categoria, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    console.error("Erro ao criar categoria financeira:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
