import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { comSituacao, includeLancamento } from "@/lib/financeiro-servidor";

const baixaSchema = z.object({
  data_pagamento: z.string().datetime({ offset: true }),
  valor_pago: z.number().nonnegative().optional().nullable(),
  forma_pagamento: z.string().optional().nullable(),
  id_conta: z.string().optional().nullable(),
});

/** Dá baixa: marca como pago, com data, valor pago (padrão: o valor do lançamento), forma e conta. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_lancamento = (await params).id;
  try {
    const d = baixaSchema.parse(await request.json());
    const atual = await prisma.lancamento.findUnique({ where: { id_lancamento } });
    if (!atual) return NextResponse.json({ error: "Lançamento não encontrado." }, { status: 404 });
    if (atual.status !== "ABERTO") {
      return NextResponse.json(
        { error: atual.status === "PAGO" ? "Este lançamento já está pago." : "Este lançamento está cancelado." },
        { status: 400 }
      );
    }
    const atualizado = await prisma.lancamento.update({
      where: { id_lancamento },
      data: {
        status: "PAGO",
        data_pagamento: new Date(d.data_pagamento),
        valor_pago: d.valor_pago ?? atual.valor,
        ...(d.forma_pagamento !== undefined ? { forma_pagamento: d.forma_pagamento || null } : {}),
        ...(d.id_conta !== undefined ? { id_conta: d.id_conta || null } : {}),
      },
      include: includeLancamento,
    });
    return NextResponse.json(comSituacao(atualizado));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    console.error(`Erro ao dar baixa no lançamento ${id_lancamento}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

/** Desfaz a baixa: volta para em aberto e limpa data e valor pagos. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_lancamento = (await params).id;
  try {
    const atual = await prisma.lancamento.findUnique({ where: { id_lancamento } });
    if (!atual) return NextResponse.json({ error: "Lançamento não encontrado." }, { status: 404 });
    if (atual.status !== "PAGO") return NextResponse.json({ error: "Este lançamento não está pago." }, { status: 400 });
    const atualizado = await prisma.lancamento.update({
      where: { id_lancamento },
      data: { status: "ABERTO", data_pagamento: null, valor_pago: null },
      include: includeLancamento,
    });
    return NextResponse.json(comSituacao(atualizado));
  } catch (error) {
    console.error(`Erro ao desfazer a baixa do lançamento ${id_lancamento}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
