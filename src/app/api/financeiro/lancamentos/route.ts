import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { formatarData } from "@/lib/datas";
import { inicioDeHoje, LABEL_SITUACAO, LABEL_TIPO_LANCAMENTO } from "@/lib/financeiro";
import {
  calcularTotais,
  comSituacao,
  criarLancamentos,
  ErroFinanceiro,
  includeLancamento,
  montarFiltro,
} from "@/lib/financeiro-servidor";

const dataISO = z.string().datetime({ offset: true });

const lancamentoSchema = z.object({
  tipo: z.enum(["PAGAR", "RECEBER"]),
  descricao: z.string().trim().min(1, { message: "Descrição é obrigatória." }),
  id_categoria: z.string().min(1, { message: "Categoria é obrigatória." }),
  id_conta: z.string().optional().nullable(),
  valor: z.number().positive({ message: "O valor deve ser maior que zero." }),
  data_vencimento: dataISO,
  data_competencia: dataISO.optional().nullable(),
  forma_pagamento: z.string().optional().nullable(),
  id_cliente: z.string().optional().nullable(),
  id_fornecedor: z.string().optional().nullable(),
  id_servico: z.string().optional().nullable(),
  observacao: z.string().optional().nullable(),
  modo: z.enum(["UNICO", "PARCELADO", "RECORRENTE"]).default("UNICO"),
  quantidade: z.number().int().min(2).max(60).optional(),
  pago: z.boolean().optional(),
  data_pagamento: dataISO.optional().nullable(),
  valor_pago: z.number().nonnegative().optional().nullable(),
});

function nomePessoa(p?: { nome_completo?: string | null; razao_social?: string | null; nome_fantasia?: string | null } | null) {
  return p ? p.nome_fantasia || p.razao_social || p.nome_completo || "" : "";
}

function celulaCSV(valor: string | number | null | undefined) {
  const texto = valor === null || valor === undefined ? "" : String(valor);
  return /[;"\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

const moedaCSV = (v: number | null | undefined) => (v === null || v === undefined ? "" : v.toFixed(2).replace(".", ","));

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));
  const ano = parseInt(searchParams.get("ano") || "", 10) || null;
  const mes = parseInt(searchParams.get("mes") || "", 10) || null;
  const hoje = inicioDeHoje();

  const where = montarFiltro(
    {
      tipo: searchParams.get("tipo"),
      situacao: searchParams.get("situacao"),
      ano,
      mes,
      campoData: searchParams.get("campo_data"),
      id_categoria: searchParams.get("id_categoria"),
      id_conta: searchParams.get("id_conta"),
      id_servico: searchParams.get("id_servico"),
      id_cliente: searchParams.get("id_cliente"),
      id_fornecedor: searchParams.get("id_fornecedor"),
      busca: searchParams.get("search"),
    },
    hoje
  );
  const ordem = searchParams.get("campo_data") === "pagamento"
    ? [{ data_pagamento: "asc" as const }, { data_vencimento: "asc" as const }]
    : [{ data_vencimento: "asc" as const }, { descricao: "asc" as const }];

  try {
    if (searchParams.get("formato") === "csv") {
      // Exportação para a contabilidade: todas as linhas do filtro, sem paginação.
      const lancamentos = await prisma.lancamento.findMany({ where, orderBy: ordem, include: includeLancamento });
      const cabecalho = ["Tipo", "Situação", "Descrição", "Categoria", "Cliente/Fornecedor", "Competência", "Vencimento", "Pagamento", "Valor", "Valor pago", "Forma de pagamento", "Conta", "Parcela", "Observação"];
      const linhas = lancamentos.map((l) => {
        const s = comSituacao(l, hoje);
        return [
          LABEL_TIPO_LANCAMENTO[l.tipo],
          LABEL_SITUACAO[s.situacao],
          l.descricao,
          l.categoria.nome,
          nomePessoa(l.cliente) || nomePessoa(l.fornecedor),
          formatarData(l.data_competencia),
          formatarData(l.data_vencimento),
          formatarData(l.data_pagamento),
          moedaCSV(l.valor),
          moedaCSV(l.valor_pago),
          l.forma_pagamento,
          l.conta?.nome,
          l.parcela ? `${l.parcela}/${l.total_parcelas}` : "",
          l.observacao,
        ].map(celulaCSV).join(";");
      });
      const csv = "\uFEFF" + [cabecalho.join(";"), ...linhas].join("\r\n");
      const sufixo = ano && mes ? `${ano}-${String(mes).padStart(2, "0")}` : "todos";
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="lancamentos-${sufixo}.csv"`,
        },
      });
    }

    const [lancamentos, totalItems, totais] = await Promise.all([
      prisma.lancamento.findMany({ where, orderBy: ordem, include: includeLancamento, skip: (page - 1) * limit, take: limit }),
      prisma.lancamento.count({ where }),
      calcularTotais(where, hoje),
    ]);

    return NextResponse.json({
      data: lancamentos.map((l) => comSituacao(l, hoje)),
      totalItems,
      currentPage: page,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      totais,
    });
  } catch (error) {
    console.error("Erro ao buscar lançamentos:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const d = lancamentoSchema.parse(await request.json());
    if (d.pago && !d.data_pagamento) {
      return NextResponse.json({ error: "Informe a data do pagamento." }, { status: 400 });
    }
    const criados = await prisma.$transaction((tx) =>
      criarLancamentos(
        {
          tipo: d.tipo,
          descricao: d.descricao,
          id_categoria: d.id_categoria,
          id_conta: d.id_conta || null,
          valor: d.valor,
          data_vencimento: new Date(d.data_vencimento),
          data_competencia: d.data_competencia ? new Date(d.data_competencia) : null,
          forma_pagamento: d.forma_pagamento || null,
          id_cliente: d.tipo === "RECEBER" ? d.id_cliente || null : null,
          id_fornecedor: d.tipo === "PAGAR" ? d.id_fornecedor || null : null,
          id_servico: d.id_servico || null,
          observacao: d.observacao || null,
          modo: d.modo,
          quantidade: d.quantidade,
          pagamento: d.pago
            ? { data_pagamento: new Date(d.data_pagamento!), valor_pago: d.valor_pago ?? null }
            : null,
        },
        tx
      )
    );
    return NextResponse.json({ data: criados, quantidade: criados.length }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "Dados inválidos." }, { status: 400 });
    }
    if (error instanceof ErroFinanceiro) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Erro ao criar lançamento:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}
