import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Os status são escolhidos pelo papel (campos inicial e final da tabela status_servico),
// não pelo nome. Assim dá para renomear "Pendente" ou "Fechado" sem quebrar as regras.

type ClienteOuTransacao = Pick<typeof prisma, "statusServico">;

/** Status dado a toda OS nova. */
export function buscarStatusInicial(db: ClienteOuTransacao = prisma) {
  return db.statusServico.findFirst({ where: { inicial: true }, orderBy: { ordem: "asc" } });
}

/** Filtro de OS concluídas (status com papel final), para relatórios. */
export const filtroStatusFinal: Prisma.StatusServicoWhereInput = { final: true };
