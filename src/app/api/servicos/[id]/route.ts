import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { devolverItensDaOS } from "@/lib/estoque";
import { z } from "zod";
import { calcularTotalOS } from "@/lib/valores";

// Reutilizando o schema de atualização para PUT, pois GET e DELETE não têm body
const servicoUpdateSchema = z.object({
  id_cliente: z.string().cuid({ message: "ID de cliente inválido." }).optional(),
  id_tipo_servico: z.string().cuid({ message: "ID de tipo de serviço inválido." }).optional(),
  descricao_problema: z.string().min(1, { message: "Descrição do problema é obrigatória." }).optional(),
  equipamento_descricao: z.string().optional().nullable(),
  equipamento_marca: z.string().optional().nullable(),
  equipamento_modelo: z.string().optional().nullable(),
  equipamento_num_serie: z.string().optional().nullable(),
  data_previsao_saida: z.string().datetime({ offset: true }).optional().nullable(),
  data_efetiva_saida: z.string().datetime({ offset: true }).optional().nullable(),
  data_cobranca: z.string().datetime({ offset: true }).optional().nullable(),
  id_status_atual: z.string().cuid({ message: "ID de status inválido." }).optional(),
  valor_servico: z.number().optional().nullable(),
  valor_pecas: z.number().optional().nullable(),
  valor_mao_de_obra: z.number().optional().nullable(),
  descricao_solucao: z.string().optional().nullable(),
  observacoes_internas: z.string().optional().nullable(),
});

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_servico = (await params).id;

  try {
    const servico = await prisma.servico.findUnique({
      where: { id_servico },
      include: {
        cliente: {
          select: { id_cliente: true, nome_completo: true, razao_social: true, tipo_pessoa: true, email: true, telefone_principal: true },
        },
        tipo_servico: true,
        status_atual: true,
        historico: {
          orderBy: { data_alteracao: "desc" },
          include: {
            status_anterior: { select: { nome_status: true } },
            status_novo: { select: { nome_status: true } },
          },
        },
        servico_origem: {
          select: { id_servico: true, data_entrada: true, numero_recorrencia: true },
        },
        repeticoes: {
          select: {
            id_servico: true,
            data_entrada: true,
            numero_recorrencia: true,
            valor_servico: true,
            status_atual: { select: { nome_status: true } },
          },
          orderBy: { numero_recorrencia: "asc" },
        },
      },
    });

    if (!servico) {
      return NextResponse.json({ error: "Serviço não encontrado." }, { status: 404 });
    }

    // Monta a lista com todas as ocorrências da série (origem + repetições), incluindo a própria OS atual
    let repeticoes: typeof servico.repeticoes = [];
    if (servico.recorrente) {
      const idOrigem = servico.id_servico_origem ?? servico.id_servico;
      const origem = await prisma.servico.findUnique({
        where: { id_servico: idOrigem },
        select: {
          id_servico: true,
          data_entrada: true,
          numero_recorrencia: true,
          valor_servico: true,
          status_atual: { select: { nome_status: true } },
          repeticoes: {
            select: {
              id_servico: true,
              data_entrada: true,
              numero_recorrencia: true,
              valor_servico: true,
              status_atual: { select: { nome_status: true } },
            },
          },
        },
      });
      if (origem) {
        const { repeticoes: outrasRepeticoes, ...origemResumo } = origem;
        repeticoes = [origemResumo, ...outrasRepeticoes].sort(
          (a, b) => (a.numero_recorrencia ?? 0) - (b.numero_recorrencia ?? 0)
        );
      }
    }

    return NextResponse.json({ ...servico, repeticoes });
  } catch (error) {
    console.error(`Erro ao buscar serviço ${id_servico}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_servico = (await params).id;

  try {
    const body = await request.json();
    const data = servicoUpdateSchema.parse(body);

    const servicoAtual = await prisma.servico.findUnique({
      where: { id_servico },
    });

    if (!servicoAtual) {
      return NextResponse.json({ error: "Serviço não encontrado." }, { status: 404 });
    }

    const mudouStatus = !!data.id_status_atual && data.id_status_atual !== servicoAtual.id_status_atual;
    const { valor_servico: _totalIgnorado, ...dadosRecebidos } = data;
    void _totalIgnorado;
    const dadosAtualizacao: Omit<typeof data, "valor_servico"> & { valor_servico?: number } = { ...dadosRecebidos };

    // O total da OS é sempre calculado: peças + mão de obra (com os valores novos ou os que já estavam gravados).
    if (data.valor_pecas !== undefined || data.valor_mao_de_obra !== undefined) {
      dadosAtualizacao.valor_servico = calcularTotalOS(
        data.valor_pecas !== undefined ? data.valor_pecas : servicoAtual.valor_pecas,
        data.valor_mao_de_obra !== undefined ? data.valor_mao_de_obra : servicoAtual.valor_mao_de_obra
      );
    }

    // Ao concluir a OS (status com papel final) sem informar a data de saída, registra o momento do fechamento.
    if (mudouStatus && !data.data_efetiva_saida && !servicoAtual.data_efetiva_saida) {
      const statusNovo = await prisma.statusServico.findUnique({
        where: { id_status_servico: data.id_status_atual! },
        select: { final: true },
      });
      if (statusNovo?.final) {
        dadosAtualizacao.data_efetiva_saida = new Date().toISOString();
      }
    }

    // Histórico e atualização na mesma transação, para não ficar um sem o outro.
    const servicoAtualizado = await prisma.$transaction(async (tx) => {
      if (mudouStatus) {
        await tx.historicoServico.create({
          data: {
            id_servico: id_servico,
            id_status_anterior: servicoAtual.id_status_atual,
            id_status_novo: data.id_status_atual!,
            observacao: body.observacao_mudanca_status || "Status alterado via API", // Opcional: permitir uma observação específica para a mudança
          },
        });
      }

      return tx.servico.update({
        where: { id_servico },
        data: dadosAtualizacao,
      });
    });

    return NextResponse.json(servicoAtualizado);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    console.error(`Erro ao atualizar serviço ${id_servico}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_servico = (await params).id;

  try {
    // A exclusão em cascata do histórico e dos itens é definida no schema do Prisma.
    // Antes de apagar, os produtos da OS voltam para o estoque.
    await prisma.$transaction(async (tx) => {
      await devolverItensDaOS(tx, id_servico, "OS excluída");
      await tx.servico.delete({ where: { id_servico } });
    });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(`Erro ao deletar serviço ${id_servico}:`, error);
    // Verificar se o erro é devido a restrições de chave estrangeira (ex: se houver pagamentos vinculados, etc.)
    // Por enquanto, um erro genérico é suficiente.
    return NextResponse.json({ error: "Erro interno do servidor ao tentar deletar o serviço." }, { status: 500 });
  }
}

