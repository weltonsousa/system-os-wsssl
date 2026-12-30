import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const contaSchema = z.object({
  nome: z.string().trim().min(1, { message: "Nome é obrigatório." }),
  tipo: z.enum(["CAIXA", "BANCO", "CARTAO", "OUTRA"]),
  saldo_inicial: z.number().default(0),
  data_saldo_inicial: z.string().datetime({ offset: true }).optional().nullable(),
});

export async function GET(request: NextRequest) {
  const incluirInativas = new URL(request.url).searchParams.get("inativas") === "1";
  try {
    const contas = await prisma.contaFinanceira.findMany({
      where: incluirInativas ? {} : { ativo: true },
      orderBy: { nome: "asc" },
      include: { _count: { select: { lancamentos: true } } },
    });
    return NextResponse.json({ data: contas });
  } catch (error) {
    console.error("Erro ao buscar contas financeiras:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = contaSchema.parse(await request.json());
    const existente = await prisma.contaFinanceira.findUnique({ where: { nome: data.nome } });
    if (existente) return NextResponse.json({ error: "Já existe uma conta com esse nome." }, { status: 409 });
    const conta = await prisma.contaFinanceira.create({ data });
    return NextResponse.json(conta, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    console.error("Erro ao criar conta financeira:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
