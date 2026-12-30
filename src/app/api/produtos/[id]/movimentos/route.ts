import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { movimentar, movimentoManualSchema } from "@/lib/estoque";

export const dynamic = "force-dynamic";

// Entrada (compra) ou ajuste por contagem. As saídas acontecem quando o produto entra numa OS.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const dados = movimentoManualSchema.parse(await request.json());
    const resultado = await prisma.$transaction(async (tx) => {
      const produto = await tx.produto.findUnique({ where: { id_produto: id } });
      if (!produto) return null;
      if (dados.tipo === "ENTRADA") {
        const mov = await movimentar(tx, {
          id_produto: id,
          tipo: "ENTRADA",
          quantidade: dados.quantidade,
          custo_unitario: dados.custo_unitario ?? null,
          id_fornecedor: dados.id_fornecedor,
          observacao: dados.observacao,
        });
        if (dados.atualizar_custo && dados.custo_unitario != null) {
          await tx.produto.update({ where: { id_produto: id }, data: { preco_custo: dados.custo_unitario } });
        }
        return mov;
      }
      const diferenca = dados.saldo_contado - produto.estoque_atual;
      if (diferenca === 0) return { sem_mudanca: true, saldo_apos: produto.estoque_atual };
      return movimentar(tx, {
        id_produto: id,
        tipo: "AJUSTE",
        quantidade: diferenca,
        observacao: dados.observacao ?? `Contagem: ${dados.saldo_contado}`,
      });
    });
    if (!resultado) return NextResponse.json({ error: "Produto não encontrado." }, { status: 404 });
    return NextResponse.json(resultado, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos", details: error.flatten() }, { status: 400 });
    }
    console.error("Erro ao movimentar estoque:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
