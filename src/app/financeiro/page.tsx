"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { useAlert } from "@/components/ui/AlertContext";
import BaixaDialog from "@/components/financeiro/BaixaDialog";
import { corSituacao, nomePessoa } from "@/components/financeiro/estilos";
import { formatarData } from "@/lib/datas";
import { formatarMoeda, hojeNaEmpresa, LABEL_SITUACAO } from "@/lib/financeiro";
import type { CategoriaFinanceira, ContaFinanceira, Lancamento, PaginatedResponse, TotaisLancamentos } from "@/types";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

type Filtros = {
  tipo: string;
  situacao: string;
  ano: string;
  mes: string;
  campo_data: string;
  id_categoria: string;
  search: string;
};

export default function FinanceiroPage() {
  const { showSuccess, showError } = useAlert();
  const [anoAtual, mesAtual] = hojeNaEmpresa().split("-");
  const [filtros, setFiltros] = useState<Filtros>({
    tipo: "",
    situacao: "",
    ano: anoAtual,
    mes: String(Number(mesAtual)),
    campo_data: "vencimento",
    id_categoria: "",
    search: "",
  });
  const [pagina, setPagina] = useState(1);
  const [dados, setDados] = useState<(PaginatedResponse<Lancamento> & { totais: TotaisLancamentos }) | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [categorias, setCategorias] = useState<CategoriaFinanceira[]>([]);
  const [contas, setContas] = useState<ContaFinanceira[]>([]);
  const [baixando, setBaixando] = useState<Lancamento | null>(null);

  const parametros = useCallback(
    (extra: Record<string, string> = {}) => {
      const p = new URLSearchParams();
      Object.entries({ ...filtros, ...extra }).forEach(([k, v]) => v && p.set(k, v));
      return p.toString();
    },
    [filtros]
  );

  const recarregar = useCallback(() => {
    setCarregando(true);
    fetch(`/api/financeiro/lancamentos?${parametros({ page: String(pagina), limit: "20" })}`)
      .then((r) => r.json())
      .then(setDados)
      .catch(() => showError("Não foi possível carregar os lançamentos."))
      .finally(() => setCarregando(false));
  }, [parametros, pagina, showError]);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  useEffect(() => {
    fetch("/api/financeiro/categorias").then((r) => r.json()).then((j) => setCategorias(j.data ?? []));
    fetch("/api/financeiro/contas").then((r) => r.json()).then((j) => setContas(j.data ?? []));
  }, []);

  const mudar = (campo: keyof Filtros, valor: string) => {
    setFiltros((f) => ({ ...f, [campo]: valor, ...(campo === "tipo" ? { id_categoria: "" } : {}) }));
    setPagina(1);
  };

  const acao = async (l: Lancamento, tipo: "cancelar" | "reabrir" | "estornar" | "excluir") => {
    const perguntas = {
      cancelar: "Cancelar este lançamento? Ele deixa de contar nos totais, mas fica no histórico.",
      reabrir: "Reabrir este lançamento cancelado?",
      estornar: "Desfazer a baixa? O lançamento volta para em aberto.",
      excluir: "Excluir este lançamento? Esta ação não pode ser desfeita.",
    };
    if (!window.confirm(perguntas[tipo])) return;
    const url = `/api/financeiro/lancamentos/${l.id_lancamento}`;
    let req: Promise<Response>;
    if (tipo === "estornar") {
      req = fetch(`${url}/baixa`, { method: "DELETE" });
    } else if (tipo === "excluir") {
      const proximos =
        !!l.id_grupo && !!l.parcela && l.parcela < (l.total_parcelas ?? 0) &&
        window.confirm("Excluir também os próximos lançamentos em aberto desta série? OK exclui os próximos; Cancelar exclui só este.");
      req = fetch(`${url}${proximos ? "?escopo=PROXIMOS" : ""}`, { method: "DELETE" });
    } else {
      req = fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: tipo === "cancelar" ? "CANCELADO" : "ABERTO" }) });
    }
    const res = await req;
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return showError(json.error || "Não foi possível concluir.");
    const excluidos = tipo === "excluir" && json.excluidos > 1 ? `${json.excluidos} lançamentos excluídos.` : null;
    showSuccess(excluidos ?? { cancelar: "Lançamento cancelado.", reabrir: "Lançamento reaberto.", estornar: "Baixa desfeita.", excluir: "Lançamento excluído." }[tipo]);
    recarregar();
  };

  const categoriasFiltro = categorias.filter((c) => !filtros.tipo || c.tipo === filtros.tipo);
  const t = dados?.totais;
  const anos = Array.from({ length: 6 }, (_, i) => String(Number(anoAtual) - 3 + i));

  return (
    <div className="container mx-auto p-4 max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-800">Financeiro</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/financeiro/fluxo-caixa" className="border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2 px-4 rounded-md text-sm">Fluxo de caixa</Link>
          <Link href="/financeiro/cadastros" className="border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2 px-4 rounded-md text-sm">Categorias e contas</Link>
          <Link href="/financeiro/lancar?tipo=RECEBER" className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-md text-sm">+ A receber</Link>
          <Link href="/financeiro/lancar?tipo=PAGAR" className="bg-rose-600 hover:bg-rose-700 text-white font-medium py-2 px-4 rounded-md text-sm">+ A pagar</Link>
        </div>
      </div>

      {t && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="!p-4"><p className="text-xs text-slate-500">A pagar em aberto</p><p className="text-xl font-semibold text-slate-800">{formatarMoeda(t.pagar.aberto)}</p></Card>
          <Card className="!p-4"><p className="text-xs text-slate-500">A pagar em atraso</p><p className="text-xl font-semibold text-rose-600">{formatarMoeda(t.pagar.atrasado)}</p></Card>
          <Card className="!p-4"><p className="text-xs text-slate-500">A receber em aberto e atrasado</p><p className="text-xl font-semibold text-slate-800">{formatarMoeda(t.receber.aberto + t.receber.atrasado)}</p></Card>
          <Card className="!p-4"><p className="text-xs text-slate-500">Pago / recebido no filtro</p><p className="text-xl font-semibold text-slate-800"><span className="text-rose-600">{formatarMoeda(t.pagar.pago)}</span> / <span className="text-emerald-600">{formatarMoeda(t.receber.pago)}</span></p></Card>
        </div>
      )}

      <Card>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4 text-sm">
          <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" value={filtros.tipo} onChange={(e) => mudar("tipo", e.target.value)} aria-label="Tipo">
            <option value="">A pagar e a receber</option>
            <option value="PAGAR">Só a pagar</option>
            <option value="RECEBER">Só a receber</option>
          </select>
          <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" value={filtros.situacao} onChange={(e) => mudar("situacao", e.target.value)} aria-label="Situação">
            <option value="">Todas (sem canceladas)</option>
            <option value="PENDENTE">Em aberto e atrasadas</option>
            <option value="ATRASADO">Só atrasadas</option>
            <option value="PAGO">Pagas / recebidas</option>
            <option value="CANCELADO">Canceladas</option>
          </select>
          <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" value={filtros.id_categoria} onChange={(e) => mudar("id_categoria", e.target.value)} aria-label="Categoria">
            <option value="">Todas as categorias</option>
            {categoriasFiltro.map((c) => <option key={c.id_categoria} value={c.id_categoria}>{c.nome}</option>)}
          </select>
          <input className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" placeholder="Buscar descrição, cliente ou fornecedor" defaultValue={filtros.search} onKeyDown={(e) => e.key === "Enter" && mudar("search", (e.target as HTMLInputElement).value)} onBlur={(e) => e.target.value !== filtros.search && mudar("search", e.target.value)} />
          <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" value={filtros.campo_data} onChange={(e) => mudar("campo_data", e.target.value)} aria-label="Data usada no filtro do mês">
            <option value="vencimento">Mês pelo vencimento</option>
            <option value="pagamento">Mês pelo pagamento</option>
            <option value="competencia">Mês pela competência</option>
          </select>
          <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" value={filtros.mes} onChange={(e) => mudar("mes", e.target.value)} aria-label="Mês">
            <option value="">Todos os meses</option>
            {MESES.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
          </select>
          <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" value={filtros.ano} onChange={(e) => mudar("ano", e.target.value)} aria-label="Ano" disabled={!filtros.mes}>
            {anos.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <a href={`/api/financeiro/lancamentos?${parametros({ formato: "csv" })}`} className="border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2 px-4 rounded-md text-center">Exportar CSV</a>
        </div>

        {carregando && !dados ? (
          <p className="text-slate-600">Carregando lançamentos...</p>
        ) : !dados || dados.data.length === 0 ? (
          <div className="text-center py-10 text-slate-600">
            <p>Nenhum lançamento neste filtro.</p>
            <Link href="/financeiro/lancar?tipo=PAGAR" className="inline-block mt-3 text-brand-600 hover:text-brand-700 font-medium">Lançar a primeira conta a pagar &rarr;</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="py-2 px-3 text-left">Vencimento</th>
                  <th className="py-2 px-3 text-left">Descrição</th>
                  <th className="py-2 px-3 text-left">Categoria</th>
                  <th className="py-2 px-3 text-right">Valor</th>
                  <th className="py-2 px-3 text-left">Situação</th>
                  <th className="py-2 px-3 text-left">Ações</th>
                </tr>
              </thead>
              <tbody>
                {dados.data.map((l) => (
                  <tr key={l.id_lancamento} className="border-b border-slate-100 hover:bg-slate-50 text-slate-800">
                    <td className="py-2 px-3 whitespace-nowrap">{formatarData(l.data_vencimento)}</td>
                    <td className="py-2 px-3">
                      <span className={`mr-2 inline-block w-2 h-2 rounded-full ${l.tipo === "PAGAR" ? "bg-rose-500" : "bg-emerald-500"}`} title={l.tipo === "PAGAR" ? "A pagar" : "A receber"} />
                      {l.descricao}
                      {l.parcela && <span className="ml-1 text-xs text-slate-500">({l.parcela}/{l.total_parcelas})</span>}
                      {(l.fornecedor || l.cliente) && <span className="block text-xs text-slate-500 ml-4">{nomePessoa(l.fornecedor) || nomePessoa(l.cliente)}</span>}
                      {l.id_servico && <Link href={`/servicos/${l.id_servico}`} className="block text-xs text-brand-600 ml-4">Ver OS</Link>}
                    </td>
                    <td className="py-2 px-3">{l.categoria?.nome}</td>
                    <td className={`py-2 px-3 text-right whitespace-nowrap font-medium ${l.tipo === "PAGAR" ? "text-rose-700" : "text-emerald-700"}`}>
                      {formatarMoeda(l.valor)}
                      {l.status === "PAGO" && l.valor_pago !== null && l.valor_pago !== l.valor && <span className="block text-xs text-slate-500">pago {formatarMoeda(l.valor_pago)}</span>}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${corSituacao[l.situacao]}`}>{LABEL_SITUACAO[l.situacao]}</span>
                      {l.data_pagamento && <span className="block text-xs text-slate-500">em {formatarData(l.data_pagamento)}</span>}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap space-x-2">
                      {l.status === "ABERTO" && <button onClick={() => setBaixando(l)} className="text-emerald-700 hover:text-emerald-800 font-medium">{l.tipo === "PAGAR" ? "Pagar" : "Receber"}</button>}
                      {l.status === "PAGO" && <button onClick={() => acao(l, "estornar")} className="text-slate-600 hover:text-slate-800">Desfazer baixa</button>}
                      {l.status !== "PAGO" && <Link href={`/financeiro/${l.id_lancamento}/editar`} className="text-brand-600 hover:text-brand-700">Editar</Link>}
                      {l.status === "ABERTO" && <button onClick={() => acao(l, "cancelar")} className="text-slate-600 hover:text-slate-800">Cancelar</button>}
                      {l.status === "CANCELADO" && <button onClick={() => acao(l, "reabrir")} className="text-slate-600 hover:text-slate-800">Reabrir</button>}
                      {l.status !== "PAGO" && <button onClick={() => acao(l, "excluir")} className="text-rose-600 hover:text-rose-700">Excluir</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {dados && dados.totalPages > 1 && (
          <div className="mt-4 flex justify-center items-center gap-3 text-sm">
            <button onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={pagina === 1} className="border border-slate-300 rounded-md py-1.5 px-3 disabled:opacity-50">Anterior</button>
            <span className="text-slate-700">Página {pagina} de {dados.totalPages}</span>
            <button onClick={() => setPagina((p) => Math.min(dados.totalPages, p + 1))} disabled={pagina === dados.totalPages} className="border border-slate-300 rounded-md py-1.5 px-3 disabled:opacity-50">Próxima</button>
          </div>
        )}
      </Card>

      {baixando && (
        <BaixaDialog
          lancamento={baixando}
          contas={contas}
          onFechar={() => setBaixando(null)}
          onErro={showError}
          onConcluir={() => {
            setBaixando(null);
            showSuccess("Baixa registrada.");
            recarregar();
          }}
        />
      )}
    </div>
  );
}
