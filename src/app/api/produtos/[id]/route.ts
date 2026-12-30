import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { produtoSchema } from "@/lib/estoque";

export const dynamic = "force-dynamic";

type Contexto = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;
  const produto = await prisma.produto.findUnique({
    where: { id_produto: id },
    include: {
      fornecedor: { select: { id_fornecedor: true, razao_social: true, nome_fantasia: true, nome_completo: true } },
      movimentos: {
        orderBy: { data_movimento: "desc" },
        take: 50,
        include: {
          fornecedor: { select: { razao_social: true, nome_fantasia: true, nome_completo: true } },
          servico: {
            select: {
              id_servico: true,
              cliente: { select: { nome_completo: true, razao_social: true, nome_fantasia: true } },
            },
          },
        },
      },
      _count: { select: { itens: true } },
    },
  });
  if (!produto) return NextResponse.json({ error: "Produto não encontrado." }, { status: 404 });
  return NextResponse.json(produto);
}

// O estoque não muda por aqui: entradas e ajustes vão por /movimentos, e as saídas pela OS.
export async function PUT(request: NextRequest, { params }: Contexto) {
  const { id } = await params;
  try {
    const dados = produtoSchema.parse(await request.json());
    if (dados.codigo) {
      const outro = await prisma.produto.findUnique({ where: { codigo: dados.codigo } });
      if (outro && outro.id_produto !== id) {
        return NextResponse.json({ error: "Já existe outro produto com esse código." }, { status: 409 });
      }
    }
    const atualizado = await prisma.produto.update({ where: { id_produto: id }, data: dados });
    return NextResponse.json(atualizado);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos", details: error.flatten() }, { status: 400 });
    }
    console.error("Erro ao atualizar produto:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

// Só apaga produto que nunca foi usado numa OS; os demais ficam inativos, para não perder o histórico.
export async function DELETE(_request: NextRequest, { params }: Contexto) {
  const { id } = await params;
  try {
    // Conta itens em OS e saídas antigas (de OS que já foram excluídas), para não apagar o histórico.
    const [itens, saidas] = await Promise.all([
      prisma.itemServico.count({ where: { id_produto: id } }),
      prisma.movimentoEstoque.count({ where: { id_produto: id, tipo: "SAIDA" } }),
    ]);
    if (itens + saidas > 0) {
      await prisma.produto.update({ where: { id_produto: id }, data: { ativo: false } });
      return NextResponse.json({ desativado: true, message: "O produto já foi usado em OS, então ficou inativo em vez de ser apagado." });
    }
    await prisma.produto.delete({ where: { id_produto: id } });
    return NextResponse.json({ apagado: true });
  } catch (error) {
    console.error("Erro ao excluir produto:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
