"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowDownTrayIcon, AdjustmentsHorizontalIcon, ExclamationTriangleIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { buttonVariants } from "@/components/ui/Button";
import { useAlert } from "@/components/ui/AlertContext";
import ProdutoForm, { campoProduto } from "@/components/produtos/ProdutoForm";
import { formatarMoeda } from "@/lib/financeiro";
import { formatarDataHora } from "@/lib/datas";
import { lerValor, nomePessoa, valorParaCampo } from "@/components/financeiro/estilos";
import type { Fornecedor, MovimentoEstoque, Produto } from "@/types";

type ProdutoDetalhe = Produto & { movimentos: MovimentoEstoque[]; _count: { itens: number } };

const LABEL: Record<MovimentoEstoque["tipo"], string> = {
  ENTRADA: "Entrada",
  SAIDA: "Saída na OS",
  AJUSTE: "Ajuste",
  ESTORNO: "Devolvido ao estoque",
};

function DialogoEstoque({
  produto,
  tipo,
  aoFechar,
  aoSalvar,
}: {
  produto: ProdutoDetalhe;
  tipo: "ENTRADA" | "AJUSTE";
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const { showSuccess, showError } = useAlert();
  const [quantidade, setQuantidade] = useState(tipo === "AJUSTE" ? String(produto.estoque_atual) : "1");
  const [custo, setCusto] = useState(valorParaCampo(produto.preco_custo));
  const [atualizarCusto, setAtualizarCusto] = useState(true);
  const [idFornecedor, setIdFornecedor] = useState(produto.id_fornecedor ?? "");
  const [observacao, setObservacao] = useState("");
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (tipo !== "ENTRADA") return;
    fetch("/api/fornecedores?limit=100")
      .then((r) => r.json())
      .then((j) => setFornecedores(j.data ?? []))
      .catch(() => setFornecedores([]));
  }, [tipo]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    const qtd = parseInt(quantidade, 10);
    if (Number.isNaN(qtd) || (tipo === "ENTRADA" ? qtd <= 0 : qtd < 0)) return showError("Confira a quantidade.");
    const corpo =
      tipo === "ENTRADA"
        ? {
            tipo,
            quantidade: qtd,
            custo_unitario: custo.trim() ? lerValor(custo) : null,
            atualizar_custo: atualizarCusto,
            id_fornecedor: idFornecedor || null,
            observacao,
          }
        : { tipo, saldo_contado: qtd, observacao };
    setSalvando(true);
    try {
      const r = await fetch(`/api/produtos/${produto.id_produto}/movimentos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Não consegui registrar o movimento.");
      showSuccess(j.sem_mudanca ? "A contagem bate com o estoque, nada mudou." : `Estoque agora: ${j.saldo_apos} ${produto.unidade}.`);
      aoSalvar();
    } catch (erro) {
      showError(erro instanceof Error ? erro.message : "Não consegui registrar o movimento.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={aoFechar}>
      <form
        onSubmit={salvar}
        onClick={(e) => e.stopPropagation()}
        className="animar-entrada w-full max-w-md space-y-4 rounded-[var(--radius-card)] border border-slate-200 bg-white p-6 shadow-elevado"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">{tipo === "ENTRADA" ? "Entrada de estoque" : "Ajustar pela contagem"}</h2>
            <p className="text-sm text-slate-500">
              {produto.nome} · hoje {produto.estoque_atual} {produto.unidade}
            </p>
          </div>
          <button type="button" onClick={aoFechar} className="p-1 text-slate-400 hover:text-slate-700" aria-label="Fechar">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{tipo === "ENTRADA" ? "Quantidade que entrou" : "Quantidade contada"}</span>
          <input className={campoProduto} type="number" min={tipo === "ENTRADA" ? 1 : 0} step={1} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} autoFocus />
        </label>
        {tipo === "ENTRADA" && (
          <>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Custo unitário (R$)</span>
              <input className={campoProduto} inputMode="decimal" value={custo} onChange={(e) => setCusto(e.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={atualizarCusto} onChange={(e) => setAtualizarCusto(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
              Usar este valor como custo do produto
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Fornecedor</span>
              <select className={campoProduto} value={idFornecedor} onChange={(e) => setIdFornecedor(e.target.value)}>
                <option value="">Nenhum</option>
                {fornecedores.map((x) => (
                  <option key={x.id_fornecedor} value={x.id_fornecedor}>
                    {nomePessoa(x)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Observação</span>
          <input className={campoProduto} value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder={tipo === "ENTRADA" ? "Ex.: nota 1234" : "Ex.: contagem de fim de mês"} />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={aoFechar} className={buttonVariants("outline", "md")}>
            Cancelar
          </button>
          <button type="submit" disabled={salvando} className={buttonVariants("primary", "md")}>
            {salvando ? "Salvando..." : "Registrar"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ProdutoPage() {
  const { id } = useParams<{ id: string }>();
  const [produto, setProduto] = useState<ProdutoDetalhe | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [dialogo, setDialogo] = useState<"ENTRADA" | "AJUSTE" | null>(null);
  const [versao, setVersao] = useState(0);

  const carregar = useCallback(() => {
    fetch(`/api/produtos/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error || "Produto não encontrado.");
        return r.json();
      })
      .then((p) => setProduto(p))
      .catch((e) => setErro(e.message));
  }, [id]);

  useEffect(() => carregar(), [carregar]);

  if (erro) return <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{erro}</p>;
  if (!produto) return <p className="text-sm text-slate-500">Carregando produto...</p>;

  const baixo = produto.estoque_minimo > 0 && produto.estoque_atual <= produto.estoque_minimo;

  return (
    <div className="animar-entrada space-y-6">
      <PageHeader
        titulo={produto.nome}
        descricao={
          <>
            <Link href="/produtos" className="text-brand-600 hover:text-brand-800">
              Produtos
            </Link>
            {produto.codigo ? ` · ${produto.codigo}` : ""}
            {produto.categoria ? ` · ${produto.categoria}` : ""}
          </>
        }
        acoes={
          <>
            <button type="button" onClick={() => setDialogo("AJUSTE")} className={buttonVariants("outline", "md")}>
              <AdjustmentsHorizontalIcon className="h-4 w-4" />
              Ajustar
            </button>
            <button type="button" onClick={() => setDialogo("ENTRADA")} className={buttonVariants("primary", "md")}>
              <ArrowDownTrayIcon className="h-4 w-4" />
              Entrada de estoque
            </button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-slate-500">Em estoque</p>
          <p className={`mt-1 font-display text-3xl font-semibold tabular ${produto.estoque_atual < 0 || baixo ? "text-rose-600" : "text-slate-900"}`}>
            {produto.estoque_atual} <span className="text-base font-normal text-slate-500">{produto.unidade}</span>
          </p>
          {baixo && (
            <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
              <ExclamationTriangleIcon className="h-4 w-4" /> No mínimo ({produto.estoque_minimo}) ou abaixo
            </p>
          )}
          {!baixo && produto.estoque_minimo > 0 && <p className="mt-1 text-xs text-slate-500">Mínimo: {produto.estoque_minimo}</p>}
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Custo e preço</p>
          <p className="mt-1 font-display text-xl font-semibold tabular text-slate-900">{formatarMoeda(produto.preco_venda)}</p>
          <p className="text-xs text-slate-500">custo {formatarMoeda(produto.preco_custo)}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Valor em estoque (custo)</p>
          <p className="mt-1 font-display text-xl font-semibold tabular text-slate-900">
            {formatarMoeda(Math.max(0, produto.estoque_atual) * produto.preco_custo)}
          </p>
          <p className="text-xs text-slate-500">usado em {produto._count.itens} OS</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <h2 className="mb-4 font-display text-base font-semibold text-slate-900">Dados do produto</h2>
          <ProdutoForm key={versao} produto={produto} />
        </Card>
        <Card noPadding className="xl:col-span-2">
          <h2 className="px-5 pt-4 pb-3 font-display text-base font-semibold text-slate-900">Movimentos do estoque</h2>
          {produto.movimentos.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-slate-500">Nenhum movimento ainda.</p>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {produto.movimentos.map((m) => (
                <li key={m.id_movimento} className="flex items-start gap-3 px-5 py-3 text-sm">
                  <span className={`mt-0.5 w-14 shrink-0 text-right font-semibold tabular ${m.quantidade >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {m.quantidade > 0 ? "+" : ""}
                    {m.quantidade}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-900">
                      {LABEL[m.tipo]}
                      {m.servico && (
                        <>
                          {" "}
                          ·{" "}
                          <Link href={`/servicos/${m.servico.id_servico}`} className="text-brand-600 hover:text-brand-800">
                            OS de {nomePessoa(m.servico.cliente) || "cliente"}
                          </Link>
                        </>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatarDataHora(m.data_movimento)}
                      {m.fornecedor ? ` · ${nomePessoa(m.fornecedor)}` : ""}
                      {m.custo_unitario != null && m.tipo === "ENTRADA" ? ` · ${formatarMoeda(m.custo_unitario)} cada` : ""}
                      {m.observacao ? ` · ${m.observacao}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500 tabular">saldo {m.saldo_apos}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {dialogo && (
        <DialogoEstoque
          produto={produto}
          tipo={dialogo}
          aoFechar={() => setDialogo(null)}
          aoSalvar={() => {
            setDialogo(null);
            setVersao((v) => v + 1);
            carregar();
          }}
        />
      )}
    </div>
  );
}
