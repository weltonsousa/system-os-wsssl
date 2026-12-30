import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  WrenchScrewdriverIcon,
  ExclamationTriangleIcon,
  BanknotesIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CalendarDaysIcon,
  ArchiveBoxIcon,
} from "@heroicons/react/24/outline";
import { resumoFinanceiro } from "@/lib/financeiro-resumo";
import { montarPainel } from "@/lib/painel";
import { formatarMoeda } from "@/lib/financeiro";
import { formatarData } from "@/lib/datas";
import { nomePessoa } from "@/components/financeiro/estilos";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import StatusBadge from "@/components/ui/StatusBadge";
import GraficoBarras from "@/components/ui/GraficoBarras";

export const dynamic = "force-dynamic";

const NOMES_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function Painel({ titulo, acao, children }: { titulo: string; acao?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-slate-200/80 bg-white shadow-card">
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <h2 className="font-display text-base font-semibold text-slate-900">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

function LinkVerTudo({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-sm font-medium text-brand-600 hover:text-brand-800">
      {children}
    </Link>
  );
}

function saudacao() {
  const hora = Number(
    new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", hour: "numeric", hourCycle: "h23" }).format(new Date())
  );
  return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
}

type OSResumo = Awaited<ReturnType<typeof montarPainel>>["os"]["proximasEntregas"][number];

function ListaOS({ itens, atrasadas, vazio }: { itens: OSResumo[]; atrasadas?: boolean; vazio: string }) {
  if (itens.length === 0) return <p className="px-5 pb-5 text-sm text-slate-500">{vazio}</p>;
  return (
    <ul className="divide-y divide-slate-100 border-t border-slate-100">
      {itens.map((os) => (
        <li key={os.id_servico}>
          <Link href={`/servicos/${os.id_servico}`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50 transition-colors">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{nomePessoa(os.cliente) || "Cliente sem nome"}</p>
              <p className="truncate text-xs text-slate-500">{os.equipamento_descricao || os.descricao_problema}</p>
            </div>
            <span className="hidden sm:inline-flex">
              <StatusBadge status={os.status_atual} />
            </span>
            <div className="text-right shrink-0 w-28">
              <p className={`text-sm tabular ${atrasadas ? "font-medium text-rose-600" : "text-slate-700"}`}>
                {formatarData(os.data_previsao_saida)}
              </p>
              <p className="text-xs text-slate-500 tabular">{formatarMoeda(os.valor_servico ?? 0)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function PainelPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [painel, financeiro] = await Promise.all([
    montarPainel(),
    resumoFinanceiro().catch((erro) => {
      console.error("Erro ao montar o resumo financeiro do painel:", erro);
      return null;
    }),
  ]);

  const primeiroNome = String(user.user_metadata?.full_name ?? "").split(" ")[0];
  const { faturamento, os, estoque } = painel;
  const variacao = faturamento.variacao;
  const contas = financeiro ? [...financeiro.atrasados.itens, ...financeiro.proximos7Dias.itens].slice(0, 6) : [];

  return (
    <div className="animar-entrada space-y-6">
      <PageHeader
        titulo={`${saudacao()}${primeiroNome ? `, ${primeiroNome}` : ""}`}
        descricao={`Resumo de ${NOMES_MES[painel.mes.mes - 1]} de ${painel.mes.ano}.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          rotulo="OS em aberto"
          valor={os.emAberto}
          icone={WrenchScrewdriverIcon}
          href="/servicos"
          apoio={
            os.abertasPorStatus.length > 0
              ? os.abertasPorStatus.map((s) => `${s.quantidade} ${s.nome.toLowerCase()}`).join(" · ")
              : "Nenhuma OS em aberto"
          }
        />
        <StatCard
          rotulo="OS atrasadas"
          valor={os.atrasadas}
          icone={ExclamationTriangleIcon}
          tom={os.atrasadas > 0 ? "perigo" : "positivo"}
          apoio={os.atrasadas > 0 ? "Com a previsão de entrega vencida" : "Nenhuma entrega vencida"}
        />
        <StatCard
          rotulo="Faturado no mês"
          valor={formatarMoeda(faturamento.mes)}
          icone={variacao !== null && variacao < 0 ? ArrowTrendingDownIcon : ArrowTrendingUpIcon}
          tom={variacao !== null && variacao < 0 ? "alerta" : "positivo"}
          href="/relatorios"
          apoio={
            variacao === null ? (
              `${faturamento.quantidadeMes} OS concluídas`
            ) : (
              <>
                <span className={variacao < 0 ? "text-rose-600 font-medium" : "text-emerald-600 font-medium"}>
                  {variacao >= 0 ? "+" : ""}
                  {(variacao * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%
                </span>{" "}
                sobre o mês passado ({formatarMoeda(faturamento.mesAnterior)})
              </>
            )
          }
        />
        <StatCard
          rotulo="A receber em 7 dias"
          valor={financeiro ? formatarMoeda(financeiro.proximos7Dias.receber) : "—"}
          icone={BanknotesIcon}
          href="/financeiro"
          tom={financeiro && financeiro.atrasados.receber > 0 ? "alerta" : "neutro"}
          apoio={
            financeiro
              ? financeiro.atrasados.receber > 0
                ? `${formatarMoeda(financeiro.atrasados.receber)} já vencidos`
                : `A pagar em 7 dias: ${formatarMoeda(financeiro.proximos7Dias.pagar)}`
              : "Financeiro indisponível agora"
          }
        />
      </div>

      {estoque.quantidadeBaixo > 0 && (
        <Link
          href="/produtos"
          className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 hover:bg-amber-100 transition-colors"
        >
          <ArchiveBoxIcon className="h-5 w-5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">
            {estoque.quantidadeBaixo === 1 ? "1 produto está" : `${estoque.quantidadeBaixo} produtos estão`} no estoque mínimo ou abaixo:{" "}
            {estoque.baixo.map((p) => `${p.nome} (${p.estoque_atual} ${p.unidade})`).join(", ")}
          </span>
          <span className="shrink-0 font-medium">Ver produtos</span>
        </Link>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Painel titulo="Faturamento dos últimos 12 meses" acao={<LinkVerTudo href="/relatorios">Relatório</LinkVerTudo>}>
            <div className="px-5 pb-2 flex flex-wrap gap-x-8 gap-y-1 text-sm">
              <p className="text-slate-500">
                Total no período{" "}
                <span className="ml-1 font-semibold text-slate-900 tabular">{formatarMoeda(faturamento.total12Meses)}</span>
              </p>
              <p className="text-slate-500">
                Em aberto nas OS{" "}
                <span className="ml-1 font-semibold text-slate-900 tabular">{formatarMoeda(os.valorEmAberto)}</span>
              </p>
            </div>
            <div className="px-3 pb-4">
              <GraficoBarras dados={faturamento.serie} />
            </div>
          </Painel>
        </div>

        <Painel titulo="Financeiro" acao={<LinkVerTudo href="/financeiro">Ver contas</LinkVerTudo>}>
          {financeiro ? (
            <>
              <dl className="grid grid-cols-2 gap-px bg-slate-100 border-y border-slate-100">
                <div className="bg-white px-5 py-3">
                  <dt className="text-xs text-slate-500">Recebido no mês</dt>
                  <dd className="mt-0.5 font-semibold text-emerald-600 tabular">{formatarMoeda(financeiro.mesAtual.recebido)}</dd>
                </div>
                <div className="bg-white px-5 py-3">
                  <dt className="text-xs text-slate-500">Pago no mês</dt>
                  <dd className="mt-0.5 font-semibold text-rose-600 tabular">{formatarMoeda(financeiro.mesAtual.pago)}</dd>
                </div>
                <div className="bg-white px-5 py-3">
                  <dt className="text-xs text-slate-500">Atrasado a pagar</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular">{formatarMoeda(financeiro.atrasados.pagar)}</dd>
                </div>
                <div className="bg-white px-5 py-3">
                  <dt className="text-xs text-slate-500">A pagar em 7 dias</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular">{formatarMoeda(financeiro.proximos7Dias.pagar)}</dd>
                </div>
              </dl>
              {contas.length === 0 ? (
                <p className="px-5 py-4 text-sm text-slate-500">Nenhuma conta atrasada ou vencendo nos próximos 7 dias.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {contas.map((l) => (
                    <li key={l.id_lancamento} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                      <span className={`w-2 h-2 shrink-0 rounded-full ${l.tipo === "PAGAR" ? "bg-rose-500" : "bg-emerald-500"}`} />
                      <span className="min-w-0 flex-1 truncate text-slate-800">{l.descricao}</span>
                      <span className="shrink-0 text-right">
                        <span className="block tabular text-slate-900">{formatarMoeda(l.valor)}</span>
                        <span className={`block text-xs ${l.situacao === "ATRASADO" ? "text-rose-600" : "text-slate-500"}`}>
                          {l.situacao === "ATRASADO" ? "venceu" : "vence"} {formatarData(l.data_vencimento)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="px-5 pb-5 text-sm text-slate-500">Não consegui carregar o financeiro agora.</p>
          )}
        </Painel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Painel titulo="Próximas entregas" acao={<CalendarDaysIcon className="w-5 h-5 text-slate-400" />}>
          <ListaOS itens={os.proximasEntregas} vazio="Nenhuma OS em aberto com previsão de entrega." />
        </Painel>
        <Painel
          titulo="Entregas atrasadas"
          acao={os.atrasadas > 6 ? <LinkVerTudo href="/servicos">Ver todas</LinkVerTudo> : undefined}
        >
          <ListaOS itens={os.listaAtrasadas} atrasadas vazio="Nenhuma entrega atrasada." />
        </Painel>
      </div>
    </div>
  );
}
