import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { itemServicoSchema, movimentar } from "@/lib/estoque";

export const dynamic = "force-dynamic";

class ErroDeNegocio extends Error {
  constructor(mensagem: string, public status: number) {
    super(mensagem);
  }
}

const incluirProduto = {
  produto: { select: { id_produto: true, nome: true, codigo: true, unidade: true, estoque_atual: true } },
} as const;

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const itens = await prisma.itemServico.findMany({
    where: { id_servico: id },
    orderBy: { data_criacao: "asc" },
    include: incluirProduto,
  });
  return NextResponse.json({ data: itens });
}

// Adiciona um produto à OS e tira a quantidade do estoque, na mesma transação.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const dados = itemServicoSchema.parse(await request.json());
    const item = await prisma.$transaction(async (tx) => {
      const [servico, produto] = await Promise.all([
        tx.servico.findUnique({ where: { id_servico: id }, select: { id_servico: true } }),
        tx.produto.findUnique({ where: { id_produto: dados.id_produto } }),
      ]);
      if (!servico) throw new ErroDeNegocio("OS não encontrada.", 404);
      if (!produto) throw new ErroDeNegocio("Produto não encontrado.", 404);
      if (!produto.ativo) throw new ErroDeNegocio("Esse produto está inativo.", 400);
      const novo = await tx.itemServico.create({
        data: {
          id_servico: id,
          id_produto: produto.id_produto,
          quantidade: dados.quantidade,
          preco_unitario: dados.preco_unitario ?? produto.preco_venda,
          custo_unitario: produto.preco_custo,
        },
        include: incluirProduto,
      });
      await movimentar(tx, {
        id_produto: produto.id_produto,
        tipo: "SAIDA",
        quantidade: -dados.quantidade,
        custo_unitario: produto.preco_custo,
        id_servico: id,
      });
      return tx.itemServico.findUniqueOrThrow({ where: { id_item: novo.id_item }, include: incluirProduto });
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    if (error instanceof ErroDeNegocio) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    console.error("Erro ao adicionar produto na OS:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
