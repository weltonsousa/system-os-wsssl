import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// Reutilizando o schema de atualização para PUT, pois GET e DELETE não têm body
const tipoServicoUpdateSchema = z.object({
  nome_status: z.string().min(1, "Nome do tipo de status é obrigatório"),
  descricao: z.string().min(1, "Descrição do status é obrigatória"),
  ordem: z.number().int().nullable().optional(),
  // Papel do status: o inicial é dado a toda OS nova; o final marca a OS concluída.
  inicial: z.boolean().optional(),
  final: z.boolean().optional(),
});

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_status_servico = (await params).id;
  //console.log(id_status);
  try {
    const statusServico = await prisma.statusServico.findUnique({
      where: { id_status_servico },
    });

    if (!statusServico) {
      return NextResponse.json({ error: "Serviço não encontrado." }, { status: 404 });
    }
    return NextResponse.json(statusServico);
  } catch (error) {
    console.error(`Erro ao buscar status de serviço ${id_status_servico}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_status_servico = (await params).id;

  try {
    const body = await request.json();
    const data = tipoServicoUpdateSchema.parse(body);

    const statusServicoAtual = await prisma.statusServico.findUnique({
      where: { id_status_servico },
    });

    if (!statusServicoAtual) {
      return NextResponse.json({ error: "Tipo de serviço não encontrado." }, { status: 404 });
    }

    if (statusServicoAtual.inicial && data.inicial === false) {
      return NextResponse.json(
        { error: "Este é o status inicial das OS novas. Marque outro status como inicial antes de desmarcar este." },
        { status: 400 }
      );
    }

    // Só um status pode ser o inicial: ao marcar este, os outros deixam de ser.
    const statusServicoAtualizado = await prisma.$transaction(async (tx) => {
      if (data.inicial) {
        await tx.statusServico.updateMany({
          where: { inicial: true, NOT: { id_status_servico } },
          data: { inicial: false },
        });
      }
      return tx.statusServico.update({
        where: { id_status_servico },
        data: data,
      });
    });

    return NextResponse.json(statusServicoAtualizado);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    console.error(`Erro ao atualizar tipo de serviço ${id_status_servico}:`, error);
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id_status_servico = (await params).id;

  try {
    // A exclusão em cascata do histórico é definida no schema do Prisma
    await prisma.statusServico.update({
      where: { id_status_servico },
      data: {
        nome_status: "",
        descricao: "",
      },
    });
    return NextResponse.json(null, { status: 204 });
  } catch (error) {
    console.error(`Erro ao deletar serviço ${id_status_servico}:`, error);
    // Verificar se o erro é devido a restrições de chave estrangeira (ex: se houver pagamentos vinculados, etc.)
    // Por enquanto, um erro genérico é suficiente.
    return NextResponse.json({ error: "Erro interno do servidor ao tentar deletar o serviço." }, { status: 500 });
  }
}

