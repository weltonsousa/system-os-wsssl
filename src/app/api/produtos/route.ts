import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { movimentar, produtoNovoSchema } from "@/lib/estoque";

export const dynamic = "force-dynamic";

// GET /api/produtos?busca=&situacao=ativos|inativos|todos&estoque=baixo&page=&limit=
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const busca = searchParams.get("busca")?.trim() ?? "";
  const situacao = searchParams.get("situacao") ?? "ativos";
  const somenteBaixo = searchParams.get("estoque") === "baixo";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));

  const where: Prisma.ProdutoWhereInput = {};
  if (situacao === "ativos") where.ativo = true;
  if (situacao === "inativos") where.ativo = false;
  if (busca) {
    where.OR = [
      { nome: { contains: busca, mode: "insensitive" } },
      { codigo: { contains: busca, mode: "insensitive" } },
      { categoria: { contains: busca, mode: "insensitive" } },
      { descricao: { contains: busca, mode: "insensitive" } },
    ];
  }
  if (somenteBaixo) {
    // Estoque no mínimo ou abaixo (só produtos com mínimo definido).
    where.estoque_minimo = { gt: 0 };
    where.estoque_atual = { lte: prisma.produto.fields.estoque_minimo };
  }

  try {
    const [produtos, total, abaixoMinimo] = await Promise.all([
      prisma.produto.findMany({
        where,
        orderBy: { nome: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { fornecedor: { select: { id_fornecedor: true, razao_social: true, nome_fantasia: true, nome_completo: true } } },
      }),
      prisma.produto.count({ where }),
      prisma.produto.count({
        where: { ativo: true, estoque_minimo: { gt: 0 }, estoque_atual: { lte: prisma.produto.fields.estoque_minimo } },
      }),
    ]);
    return NextResponse.json({
      data: produtos,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      abaixoMinimo,
    });
  } catch (error) {
    console.error("Erro ao listar produtos:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const dados = produtoNovoSchema.parse(await request.json());
    const { estoque_inicial, ...produto } = dados;
    if (produto.codigo) {
      const existe = await prisma.produto.findUnique({ where: { codigo: produto.codigo } });
      if (existe) return NextResponse.json({ error: "Já existe um produto com esse código." }, { status: 409 });
    }
    const criado = await prisma.$transaction(async (tx) => {
      const novo = await tx.produto.create({ data: produto });
      if (estoque_inicial > 0) {
        await movimentar(tx, {
          id_produto: novo.id_produto,
          tipo: "AJUSTE",
          quantidade: estoque_inicial,
          custo_unitario: produto.preco_custo,
          observacao: "Estoque inicial no cadastro",
        });
      }
      return tx.produto.findUniqueOrThrow({ where: { id_produto: novo.id_produto } });
    });
    return NextResponse.json(criado, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos", details: error.flatten() }, { status: 400 });
    }
    console.error("Erro ao cadastrar produto:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
