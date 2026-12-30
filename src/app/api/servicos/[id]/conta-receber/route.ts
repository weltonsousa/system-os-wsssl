import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { criarLancamentos, ErroFinanceiro } from "@/lib/financeiro-servidor";

const contaReceberSchema = z.object({
  data_vencimento: z.string().datetime({ offset: true }),
  parcelas: z.number().int().min(1).max(60).default(1),
  id_categoria: z.string().optional().nullable(),
  id_conta: z.string().optional().nullable(),
  forma_pagamento: z.string().optional().nullable(),
  // Já recebido (só à vista): nasce pago nesta data.
  recebido: z.boolean().optional(),
  data_pagamento: z.string().datetime({ offset: true }).optional().nullable(),
});

/**
 * Gera a conta a receber de uma OS, com o total da OS, à vista ou parcelada.
 * A categoria padrão é "Vendas" para OS de venda e "Serviços" para as demais.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_servico = (await params).id;
  try {
    const d = contaReceberSchema.parse(await request.json());
    const servico = await prisma.servico.findUnique({
      where: { id_servico },
      include: { tipo_servico: { select: { nome_tipo_servico: true } }, cliente: { select: { nome_completo: true, razao_social: true, nome_fantasia: true } } },
    });
    if (!servico) return NextResponse.json({ error: "Serviço não encontrado." }, { status: 404 });
    const valor = servico.valor_servico ?? 0;
    if (valor <= 0) return NextResponse.json({ error: "A OS não tem valor total. Preencha peças ou mão de obra antes." }, { status: 400 });

    const jaLancado = await prisma.lancamento.count({ where: { id_servico, status: { not: "CANCELADO" } } });
    if (jaLancado > 0) return NextResponse.json({ error: "Esta OS já tem conta a receber lançada." }, { status: 409 });

    let id_categoria = d.id_categoria || null;
    if (!id_categoria) {
      const ehVenda = /venda/i.test(servico.tipo_servico.nome_tipo_servico);
      const categoria =
        (await prisma.categoriaFinanceira.findFirst({ where: { tipo: "RECEBER", ativo: true, nome: ehVenda ? "Vendas" : "Serviços" } })) ??
        (await prisma.categoriaFinanceira.findFirst({ where: { tipo: "RECEBER", ativo: true }, orderBy: { ordem: "asc" } }));
      if (!categoria) return NextResponse.json({ error: "Cadastre uma categoria de receita antes." }, { status: 400 });
      id_categoria = categoria.id_categoria;
    }
    if (d.recebido && (d.parcelas > 1 || !d.data_pagamento)) {
      return NextResponse.json({ error: "Para marcar como recebida, a conta deve ser à vista e ter a data do recebimento." }, { status: 400 });
    }

    const cliente = servico.cliente.nome_fantasia || servico.cliente.razao_social || servico.cliente.nome_completo || "";
    const descricao = `OS ${servico.tipo_servico.nome_tipo_servico}${cliente ? ` - ${cliente}` : ""}`;

    const criados = await prisma.$transaction((tx) =>
      criarLancamentos(
        {
          tipo: "RECEBER",
          descricao,
          id_categoria: id_categoria!,
          id_conta: d.id_conta || null,
          valor,
          data_vencimento: new Date(d.data_vencimento),
          // Competência pela mesma regra do faturamento: a saída, se não for anterior à entrada; senão a entrada.
          data_competencia:
            servico.data_cobranca ??
            (servico.data_efetiva_saida && servico.data_efetiva_saida >= servico.data_entrada
              ? servico.data_efetiva_saida
              : servico.data_entrada),
          forma_pagamento: d.forma_pagamento || null,
          id_cliente: servico.id_cliente,
          id_servico,
          modo: d.parcelas > 1 ? "PARCELADO" : "UNICO",
          quantidade: d.parcelas,
          pagamento: d.recebido ? { data_pagamento: new Date(d.data_pagamento!), id_conta: d.id_conta || null } : null,
        },
        tx
      )
    );
    return NextResponse.json({ data: criados, quantidade: criados.length }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    if (error instanceof ErroFinanceiro) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error(`Erro ao gerar conta a receber da OS ${id_servico}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
