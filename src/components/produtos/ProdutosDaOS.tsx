"use client";

// Aba "Produtos" da OS: produtos usados ou vendidos nela. Adicionar tira do estoque;
// remover devolve. O total pode ser aplicado no valor das peças da OS.
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { TrashIcon, ArchiveBoxIcon } from "@heroicons/react/24/outline";
import { useAlert } from "@/components/ui/AlertContext";
import { buttonVariants } from "@/components/ui/Button";
import { formatarMoeda } from "@/lib/financeiro";
import { lerValor, valorParaCampo } from "@/components/financeiro/estilos";
import { somarValores } from "@/lib/valores";
import type { ItemServico, Produto, Servico } from "@/types";

const campo =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition";

export default function ProdutosDaOS({ servico, aoMudarValores }: { servico: Servico; aoMudarValores?: () => void }) {
  const { showSuccess, showError } = useAlert();
  const [itens, setItens] = useState<ItemServico[] | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [idProduto, setIdProduto] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [preco, setPreco] = useState("");
  const [salvando, setSalvando] = useState(false);

  const recarregar = useCallback(() => {
    fetch(`/api/servicos/${servico.id_servico}/itens`)
      .then((r) => r.json())
      .then((j) => setItens(j.data ?? []))
      .catch(() => setItens([]));
    fetch("/api/produtos?limit=200")
      .then((r) => r.json())
      .then((j) => setProdutos(j.data ?? []))
      .catch(() => setProdutos([]));
  }, [servico.id_servico]);

  useEffect(() => recarregar(), [recarregar]);

  const escolhido = produtos.find((p) => p.id_produto === idProduto);
  const total = useMemo(
    () => somarValores((itens ?? []).map((i) => i.preco_unitario * i.quantidade)),
    [itens]
  );

  const adicionar = async (e: React.FormEvent) => {
    e.preventDefault();
    const qtd = parseInt(quantidade, 10);
    if (!idProduto || !(qtd > 0)) {
      showError("Escolha o produto e a quantidade.");
      return;
    }
    const valor = preco.trim() ? lerValor(preco) : undefined;
    if (valor !== undefined && !(valor >= 0)) {
      showError("Preço inválido.");
      return;
    }
    setSalvando(true);
    try {
      const r = await fetch(`/api/servicos/${servico.id_servico}/itens`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_produto: idProduto, quantidade: qtd, preco_unitario: valor }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Não consegui adicionar o produto.");
      showSuccess(`${j.produto?.nome ?? "Produto"} adicionado. O estoque baixou ${qtd}.`);
      setIdProduto("");
      setQuantidade("1");
      setPreco("");
      recarregar();
    } catch (erro) {
      showError(erro instanceof Error ? erro.message : "Não consegui adicionar o produto.");
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (item: ItemServico) => {
    if (!confirm(`Tirar ${item.produto?.nome ?? "o produto"} da OS? A quantidade volta para o estoque.`)) return;
    const r = await fetch(`/api/servicos/${servico.id_servico}/itens/${item.id_item}`, { method: "DELETE" });
    if (r.ok) {
      showSuccess("Produto tirado da OS e devolvido ao estoque.");
      recarregar();
    } else {
      showError("Não consegui tirar o produto da OS.");
    }
  };

  const aplicarNasPecas = async () => {
    const r = await fetch(`/api/servicos/${servico.id_servico}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ valor_pecas: total }),
    });
    if (r.ok) {
      showSuccess(`Valor das peças atualizado para ${formatarMoeda(total)}.`);
      aoMudarValores?.();
    } else {
      showError("Não consegui atualizar o valor das peças.");
    }
  };

  return (
    <div className="space-y-6 pt-4">
      <form onSubmit={adicionar} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="mb-3 text-sm font-semibold text-slate-800">Adicionar produto</p>
        {produtos.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum produto cadastrado ainda.{" "}
            <Link href="/produtos/novo" className="font-medium text-brand-600 hover:text-brand-800">
              Cadastrar produto
            </Link>
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-[1fr_7rem_9rem_auto] sm:items-end">
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">Produto</span>
              <select
                className={campo}
                value={idProduto}
                onChange={(e) => {
                  setIdProduto(e.target.value);
                  const p = produtos.find((x) => x.id_produto === e.target.value);
                  setPreco(p ? valorParaCampo(p.preco_venda) : "");
                }}
              >
                <option value="">Escolha um produto</option>
                {produtos.map((p) => (
                  <option key={p.id_produto} value={p.id_produto}>
                    {p.nome}
                    {p.codigo ? ` (${p.codigo})` : ""} · {p.estoque_atual} {p.unidade} em estoque
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">Quantidade</span>
              <input className={campo} type="number" min={1} step={1} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">Preço unitário</span>
              <input className={campo} inputMode="decimal" placeholder="0,00" value={preco} onChange={(e) => setPreco(e.target.value)} />
            </label>
            <button type="submit" disabled={salvando} className={buttonVariants("primary", "md")}>
              {salvando ? "Adicionando..." : "Adicionar"}
            </button>
          </div>
        )}
        {escolhido && parseInt(quantidade, 10) > escolhido.estoque_atual && (
          <p className="mt-2 text-xs text-amber-700">
            O estoque tem {escolhido.estoque_atual} {escolhido.unidade}. Dá para adicionar assim mesmo, e o estoque fica negativo até a próxima entrada.
          </p>
        )}
      </form>

      {itens === null ? (
        <p className="text-sm text-slate-500">Carregando produtos da OS...</p>
      ) : itens.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center">
          <ArchiveBoxIcon className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">Nenhum produto nesta OS.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pl-4 pr-3">Produto</th>
                <th className="px-3 py-2.5 text-right">Qtd.</th>
                <th className="px-3 py-2.5 text-right">Preço</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="py-2.5 pl-3 pr-4"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {itens.map((item) => (
                <tr key={item.id_item}>
                  <td className="py-2.5 pl-4 pr-3">
                    <Link href={`/produtos/${item.id_produto}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {item.produto?.nome}
                    </Link>
                    {item.produto?.codigo && <span className="ml-2 text-xs text-slate-500">{item.produto.codigo}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular text-slate-700">
                    {item.quantidade} {item.produto?.unidade}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular text-slate-700">{formatarMoeda(item.preco_unitario)}</td>
                  <td className="px-3 py-2.5 text-right tabular font-medium text-slate-900">
                    {formatarMoeda(item.preco_unitario * item.quantidade)}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => remover(item)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Tirar da OS e devolver ao estoque"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <p className="text-slate-600">
              Total dos produtos <span className="ml-1 font-semibold text-slate-900 tabular">{formatarMoeda(total)}</span>
              <span className="ml-3 text-slate-500">Peças na OS hoje: {formatarMoeda(servico.valor_pecas ?? 0)}</span>
            </p>
            {Math.abs(total - (servico.valor_pecas ?? 0)) >= 0.01 && (
              <button type="button" onClick={aplicarNasPecas} className={buttonVariants("outline", "sm")}>
                Usar {formatarMoeda(total)} nas peças
              </button>
            )}
          </div>
        </div>
      )}
      <p className="text-xs text-slate-500">
        Em vendas parceladas, deixe o valor das peças como a parcela e não use o total dos produtos.
      </p>
    </div>
  );
}
