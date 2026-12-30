// Itens da barra lateral, em grupos. Para um módulo novo (Produtos, Vendas, Orçamentos), basta incluir aqui.
import type { ComponentType, SVGProps } from "react";
import {
  HomeIcon,
  WrenchScrewdriverIcon,
  UsersIcon,
  TruckIcon,
  BanknotesIcon,
  PresentationChartLineIcon,
  ChartBarIcon,
  TagIcon,
  Cog6ToothIcon,
  ArchiveBoxIcon,
} from "@heroicons/react/24/outline";

export type ItemMenu = {
  href: string;
  rotulo: string;
  icone: ComponentType<SVGProps<SVGSVGElement>>;
  /** Rotas que também acendem este item (ex.: /servicos/123). Padrão: href e tudo abaixo dele. */
  exato?: boolean;
};

export type GrupoMenu = { titulo: string; itens: ItemMenu[] };

export const MENU: GrupoMenu[] = [
  {
    titulo: "Operação",
    itens: [
      { href: "/painel", rotulo: "Painel", icone: HomeIcon },
      { href: "/servicos", rotulo: "Ordens de serviço", icone: WrenchScrewdriverIcon },
      { href: "/clientes", rotulo: "Clientes", icone: UsersIcon },
    ],
  },
  {
    titulo: "Comercial",
    itens: [
      { href: "/produtos", rotulo: "Produtos e estoque", icone: ArchiveBoxIcon },
      { href: "/fornecedores", rotulo: "Fornecedores", icone: TruckIcon },
    ],
  },
  {
    titulo: "Financeiro",
    itens: [
      { href: "/financeiro", rotulo: "Contas", icone: BanknotesIcon, exato: true },
      { href: "/financeiro/fluxo-caixa", rotulo: "Fluxo de caixa", icone: PresentationChartLineIcon },
      { href: "/relatorios", rotulo: "Relatórios", icone: ChartBarIcon },
    ],
  },
  {
    titulo: "Configuração",
    itens: [
      { href: "/financeiro/cadastros", rotulo: "Categorias e contas", icone: TagIcon },
      { href: "/configuracao", rotulo: "Tipos e status", icone: Cog6ToothIcon },
    ],
  },
];

export function itemAtivo(item: ItemMenu, caminho: string) {
  if (caminho === item.href) return true;
  if (item.exato) {
    // /financeiro acende em /financeiro, /financeiro/lancar e /financeiro/[id]/editar, mas não nas outras telas do grupo.
    const outros = ["/financeiro/fluxo-caixa", "/financeiro/cadastros"];
    return caminho.startsWith(item.href + "/") && !outros.some((o) => caminho.startsWith(o));
  }
  return caminho.startsWith(item.href + "/");
}

/** Rotas que abrem sem a barra lateral. */
export const ROTAS_SEM_MENU = ["/", "/login", "/register"];
