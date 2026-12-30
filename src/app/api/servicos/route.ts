import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { buscarStatusInicial } from "@/lib/status";
import { adicionarMeses, inicioDoMes, inicioDoMesSeguinte } from "@/lib/datas";
import { calcularTotalOS } from "@/lib/valores";

const servicoSchema = z.object({
  id_cliente: z.string().cuid({ message: "ID de cliente inválido." }),
  id_tipo_servico: z.string().cuid({ message: "ID de tipo de serviço inválido." }),
  descricao_problema: z.string().min(1, { message: "Descrição do problema é obrigatória." }),
  equipamento_descricao: z.string().optional().nullable(),
  equipamento_marca: z.string().optional().nullable(),
  equipamento_modelo: z.string().optional().nullable(),
  equipamento_num_serie: z.string().optional().nullable(),
  data_previsao_saida: z.string().datetime({ offset: true }).optional().nullable(),
  valor_servico: z.number().optional().nullable(),
  valor_pecas: z.number().optional().nullable(),
  valor_mao_de_obra: z.number().optional().nullable(),
  descricao_solucao: z.string().optional().nullable(),
  observacoes_internas: z.string().optional().nullable(),
  recorrente: z.boolean().optional().default(false),
  quantidade_repeticoes: z.number().int().min(1).max(60).optional().nullable(),
  // Data da (primeira) cobrança. Vazia: cobra agora, na data de abertura da OS.
  data_cobranca: z.string().datetime({ offset: true }).optional().nullable(),
}).refine(
  (data) => !data.recorrente || (data.quantidade_repeticoes ?? 0) >= 1,
  { message: "Informe quantas vezes a cobrança deve se repetir nos meses seguintes.", path: ["quantidade_repeticoes"] }
);

// const servicoUpdateSchema = servicoSchema.partial().extend({
//   data_efetiva_saida: z.string().datetime({ offset: true }).optional().nullable(),
// });

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = servicoSchema.parse(body);

    // Validações adicionais (existência de cliente, tipo de serviço, status inicial)
    const cliente = await prisma.cliente.findUnique({ where: { id_cliente: data.id_cliente } });
    if (!cliente) {
      return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
    }
    const tipoServico = await prisma.tipoServico.findUnique({ where: { id_tipo_servico: data.id_tipo_servico } });
    if (!tipoServico) {
      return NextResponse.json({ error: "Tipo de serviço não encontrado." }, { status: 404 });
    }
    const statusInicial = await buscarStatusInicial();
    if (!statusInicial) {
      return NextResponse.json({ error: "Nenhum status está marcado como inicial. Configure os status primeiro." }, { status: 500 });
    }

    const { recorrente, quantidade_repeticoes, data_cobranca, ...dadosRecebidos } = data;
    // O total da OS é sempre calculado: peças + mão de obra. O valor enviado pela tela é ignorado.
    const dadosServico = {
      ...dadosRecebidos,
      valor_servico: calcularTotalOS(dadosRecebidos.valor_pecas, dadosRecebidos.valor_mao_de_obra),
    };
    const totalRecorrencias = recorrente ? (quantidade_repeticoes ?? 0) + 1 : undefined;
    const dataEntrada = new Date();
    // Cobrar agora (data de abertura) ou numa data futura informada. As repetições seguem mês a mês a partir dela.
    const primeiraCobranca = data_cobranca ? new Date(data_cobranca) : dataEntrada;
    const idStatusInicial = statusInicial.id_status_servico;

    // Tudo em uma única transação: se algo falhar, nenhuma OS, repetição ou histórico fica pela metade.
    const novoServico = await prisma.$transaction(async (tx) => {
      const servico = await tx.servico.create({
        data: {
          ...dadosServico,
          id_status_atual: idStatusInicial, // Toda OS nova começa no status marcado como inicial
          data_entrada: dataEntrada,
          data_cobranca: primeiraCobranca,
          // A OS acabou de ser aberta: ainda não saiu. O valor explícito evita o DEFAULT now() do banco.
          data_efetiva_saida: null,
          recorrente: !!recorrente,
          numero_recorrencia: recorrente ? 1 : undefined,
          total_recorrencias: totalRecorrencias,
        },
      });

      // Cria o primeiro registro no histórico
      await tx.historicoServico.create({
        data: {
          id_servico: servico.id_servico,
          id_status_novo: idStatusInicial,
          observacao: "Serviço criado",
        },
      });

      // Gera os lançamentos das repetições futuras (meses seguintes) de uma vez só
      if (recorrente && quantidade_repeticoes && quantidade_repeticoes >= 1) {
        const dadosRepeticoes = Array.from({ length: quantidade_repeticoes }, (_, indice) => {
          const i = indice + 1;
          return {
            id_cliente: dadosServico.id_cliente,
            id_tipo_servico: dadosServico.id_tipo_servico,
            descricao_problema: dadosServico.descricao_problema,
            equipamento_descricao: dadosServico.equipamento_descricao,
            equipamento_marca: dadosServico.equipamento_marca,
            equipamento_modelo: dadosServico.equipamento_modelo,
            equipamento_num_serie: dadosServico.equipamento_num_serie,
            // Cada repetição é uma cobrança do mês: entra e vence na data da sua cobrança.
            data_entrada: adicionarMeses(primeiraCobranca, i),
            data_cobranca: adicionarMeses(primeiraCobranca, i),
            data_previsao_saida: dadosServico.data_previsao_saida
              ? adicionarMeses(new Date(dadosServico.data_previsao_saida), i)
              : null,
            data_efetiva_saida: null,
            valor_servico: dadosServico.valor_servico,
            valor_pecas: dadosServico.valor_pecas,
            valor_mao_de_obra: dadosServico.valor_mao_de_obra,
            observacoes_internas: dadosServico.observacoes_internas,
            id_status_atual: idStatusInicial,
            recorrente: true,
            id_servico_origem: servico.id_servico,
            numero_recorrencia: i + 1,
            total_recorrencias: totalRecorrencias,
          };
        });

        const repeticoes = await tx.servico.createManyAndReturn({
          data: dadosRepeticoes,
          select: { id_servico: true, numero_recorrencia: true },
        });

        await tx.historicoServico.createMany({
          data: repeticoes.map((repeticao) => ({
            id_servico: repeticao.id_servico,
            id_status_novo: idStatusInicial,
            observacao: `Serviço gerado automaticamente (repetição ${repeticao.numero_recorrencia}/${totalRecorrencias} da cobrança recorrente)`,
          })),
        });
      }

      return servico;
    });

    return NextResponse.json(novoServico, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    console.error("Erro ao criar serviço:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);
  const search = searchParams.get("search") || "";
  const status_filter = searchParams.get("status_filter") || "";
  const mes_referencia = searchParams.get("mes_referencia") || ""; // formato "YYYY-MM"

  const skip = (page - 1) * limit;

  try {
    const whereClause: import("@prisma/client").Prisma.ServicoWhereInput = {};
    if (search) {
      whereClause.OR = [
        { id_servico: { contains: search, mode: "insensitive" } },
        { descricao_problema: { contains: search, mode: "insensitive" } },
        { equipamento_descricao: { contains: search, mode: "insensitive" } },
        { cliente: { nome_completo: { contains: search, mode: "insensitive" } } },
        { cliente: { razao_social: { contains: search, mode: "insensitive" } } },
        { cliente: { nome_fantasia: { contains: search, mode: "insensitive" } } },
      ];
    }
    if (status_filter) {
      whereClause.id_status_atual = status_filter;
    }
    if (/^\d{4}-\d{2}$/.test(mes_referencia)) {
      const [ano, mes] = mes_referencia.split("-").map(Number);
      // Mês no fuso de Fortaleza, e não no UTC do servidor. A OS entra no mês da cobrança;
      // as antigas, sem data de cobrança, no mês da entrada.
      const periodo = { gte: inicioDoMes(ano, mes), lt: inicioDoMesSeguinte(ano, mes) };
      whereClause.AND = [
        { OR: [{ data_cobranca: periodo }, { data_cobranca: null, data_entrada: periodo }] },
      ];
    }

    const servicos = await prisma.servico.findMany({
      where: whereClause,
      include: {
        cliente: {
          select: { id_cliente: true, nome_completo: true, razao_social: true, tipo_pessoa: true },
        },
        tipo_servico: {
          select: { id_tipo_servico: true, nome_tipo_servico: true },
        },
        status_atual: {
          select: { id_status_servico: true, nome_status: true, inicial: true, final: true },
        },
      },
      skip: skip,
      take: limit,
      orderBy: {
        data_entrada: "desc",
      },
    });

    const totalItems = await prisma.servico.count({
      where: whereClause,
    });

    return NextResponse.json({
      data: servicos,
      totalItems,
      currentPage: page,
      totalPages: Math.ceil(totalItems / limit),
    });
  } catch (error) {
    console.error("Erro ao buscar serviços:", error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

