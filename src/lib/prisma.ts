import { Prisma, PrismaClient } from '@prisma/client';

// Os valores em dinheiro são numeric(12,2) no banco e chegam do Prisma como Decimal.
// Para o resto do código (telas, relatórios, JSON) eles continuam sendo number,
// já arredondados em centavos. Somas de dinheiro devem usar somarValores (lib/valores).
const paraNumero = (valor: Prisma.Decimal | null) => (valor === null ? null : valor.toNumber());

function criarCliente() {
  return new PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
  }).$extends({
    result: {
      servico: {
        valor_servico: { needs: { valor_servico: true }, compute: (s) => paraNumero(s.valor_servico) },
        valor_pecas: { needs: { valor_pecas: true }, compute: (s) => paraNumero(s.valor_pecas) },
        valor_mao_de_obra: { needs: { valor_mao_de_obra: true }, compute: (s) => paraNumero(s.valor_mao_de_obra) },
      },
    },
  });
}

type ClientePrisma = ReturnType<typeof criarCliente>;

declare global {
  // allow global `var` declarations
  // eslint-disable-next-line no-var
  var prisma: ClientePrisma | undefined;
}

export const prisma = global.prisma || criarCliente();

if (process.env.NODE_ENV !== 'production') global.prisma = prisma;
