import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { movimentar } from "@/lib/estoque";

export const dynamic = "force-dynamic";

// Tira o produto da OS e devolve a quantidade ao estoque.
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string; idItem: string }> }) {
  const { id, idItem } = await params;
  try {
    const ok = await prisma.$transaction(async (tx) => {
      const item = await tx.itemServico.findUnique({ where: { id_item: idItem } });
      if (!item || item.id_servico !== id) return false;
      await tx.itemServico.delete({ where: { id_item: idItem } });
      await movimentar(tx, {
        id_produto: item.id_produto,
        tipo: "ESTORNO",
        quantidade: item.quantidade,
        id_servico: id,
        observacao: "Produto tirado da OS",
      });
      return true;
    });
    if (!ok) return NextResponse.json({ error: "Item não encontrado nesta OS." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao tirar produto da OS:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
