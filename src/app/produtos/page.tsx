"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArchiveBoxIcon, ChevronRightIcon, ExclamationTriangleIcon, MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { buttonVariants } from "@/components/ui/Button";
import { formatarMoeda } from "@/lib/financeiro";
import { nomePessoa } from "@/components/financeiro/estilos";
import type { Produto } from "@/types";

type Resposta = { data: Produto[]; totalPages: number; total: number; abaixoMinimo: number };

const campo =
  "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition";

function baixo(p: Produto) {
  return p.ativo && p.estoque_minimo > 0 && p.estoque_atual <= p.estoque_minimo;
}

export default function ProdutosPage() {
  const [dados, setDados] = useState<Resposta | null>(null);
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("ativos");
  const [soBaixo, setSoBaixo] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    setCarregando(true);
    const p = new URLSearchParams({ page: String(pagina), limit: "20", situacao });
    if (busca) p.set("busca", busca);
    if (soBaixo) p.set("estoque", "baixo");
    fetch(`/api/produtos?${p}`)
      .then((r) => r.json())
      .then((j) => setDados(j))
      .catch(() => setDados({ data: [], totalPages: 1, total: 0, abaixoMinimo: 0 }))
      .finally(() => setCarregando(false));
  }, [busca, situacao, soBaixo, pagina]);

  const filtrando = Boolean(busca || soBaixo || situacao !== "ativos");
  const produtos = dados?.data ?? [];
  const totalPaginas = dados?.totalPages ?? 1;

  return (
    <div className="animar-entrada">
      <PageHeader
        titulo="Produtos"
        descricao="Peças e produtos com custo, preço e estoque. O estoque baixa sozinho quando o produto entra numa OS."
        acoes={
          <Link href="/produtos/novo" className={buttonVariants("primary", "md")}>
            <PlusIcon className="w-4 h-4" />
            Novo produto
          </Link>
        }
      />

      {(dados?.abaixoMinimo ?? 0) > 0 && !soBaixo && (
        <button
          type="button"
          onClick={() => {
            setSoBaixo(true);
            setPagina(1);
          }}
          className="mb-4 flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-800 hover:bg-amber-100 transition-colors"
        >
          <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />
          <span>
            {dados!.abaixoMinimo === 1 ? "1 produto está" : `${dados!.abaixoMinimo} produtos estão`} no estoque mínimo ou abaixo.
            <span className="ml-1 font-medium underline">Ver quais</span>
          </span>
        </button>
      )}

      <Card noPadding>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setBusca(String(new FormData(e.currentTarget).get("busca") ?? "").trim());
            setPagina(1);
          }}
          className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4"
        >
          <div className="relative w-full md:w-96">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input key={busca} name="busca" defaultValue={busca} placeholder="Buscar por nome, código ou categoria..." className={`${campo} w-full pl-9`} />
          </div>
          <select
            value={situacao}
            onChange={(e) => {
              setSituacao(e.target.value);
              setPagina(1);
            }}
            className={`${campo} w-full md:w-40`}
          >
            <option value="ativos">Ativos</option>
            <option value="inativos">Inativos</option>
            <option value="todos">Todos</option>
          </select>
          <label className="flex items-center gap-2 px-1 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={soBaixo}
              onChange={(e) => {
                setSoBaixo(e.target.checked);
                setPagina(1);
              }}
              className="h-4 w-4 rounded border-slate-300"
            />
            Só estoque baixo
          </label>
          <button type="submit" className={buttonVariants("secondary", "md")}>
            Buscar
          </button>
          {filtrando && (
            <button
              type="button"
              onClick={() => {
                setBusca("");
                setSituacao("ativos");
                setSoBaixo(false);
                setPagina(1);
              }}
              className="text-sm font-medium text-slate-500 hover:text-slate-800"
            >
              Limpar filtros
            </button>
          )}
        </form>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 pl-4 pr-3">Produto</th>
                <th className="px-3 py-3 text-right">Estoque</th>
                <th className="px-3 py-3 text-right">Custo</th>
                <th className="px-3 py-3 text-right">Preço</th>
                <th className="px-3 py-3">Fornecedor</th>
                <th className="py-3 pl-3 pr-4"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {carregando ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-4 py-4">
                        <div className="h-3.5 rounded bg-slate-100 animate-pulse" style={{ width: `${50 + ((i + j) % 4) * 12}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : produtos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <ArchiveBoxIcon className="mx-auto w-10 h-10 text-slate-300" />
                    <p className="mt-3 font-medium text-slate-900">
                      {filtrando ? "Nenhum produto encontrado com esses filtros" : "Nenhum produto cadastrado ainda"}
                    </p>
                    <p className="mt-1 text-slate-500">
                      {filtrando ? "Tente outra busca ou limpe os filtros." : "Cadastre o primeiro para começar a controlar o estoque."}
                    </p>
                    {!filtrando && (
                      <Link href="/produtos/novo" className={buttonVariants("primary", "md", "mt-4")}>
                        Cadastrar primeiro produto
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                produtos.map((p) => (
                  <tr key={p.id_produto} className="group hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 pl-4 pr-3">
                      <Link href={`/produtos/${p.id_produto}`} className="block">
                        <span className="block font-medium text-slate-900 group-hover:text-brand-700">
                          {p.nome}
                          {!p.ativo && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-500">Inativo</span>}
                        </span>
                        <span className="block text-xs text-slate-500">{[p.codigo, p.categoria].filter(Boolean).join(" · ") || "Sem código"}</span>
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-right tabular">
                      <span className={`font-medium ${p.estoque_atual < 0 || baixo(p) ? "text-rose-600" : "text-slate-900"}`}>
                        {p.estoque_atual} {p.unidade}
                      </span>
                      {baixo(p) && <span className="block text-xs text-rose-600">mínimo {p.estoque_minimo}</span>}
                    </td>
                    <td className="px-3 py-3 text-right tabular text-slate-600">{formatarMoeda(p.preco_custo)}</td>
                    <td className="px-3 py-3 text-right tabular font-medium text-slate-900">{formatarMoeda(p.preco_venda)}</td>
                    <td className="px-3 py-3 text-slate-600">{nomePessoa(p.fornecedor) || "—"}</td>
                    <td className="py-3 pl-3 pr-4 text-right">
                      <Link
                        href={`/produtos/${p.id_produto}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-800"
                      >
                        Abrir
                        <ChevronRightIcon className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPaginas > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm">
            <span className="text-slate-500">
              Página {pagina} de {totalPaginas}
            </span>
            <div className="flex gap-2">
              <button onClick={() => setPagina((v) => Math.max(1, v - 1))} disabled={pagina === 1} className={buttonVariants("outline", "sm")}>
                Anterior
              </button>
              <button onClick={() => setPagina((v) => Math.min(totalPaginas, v + 1))} disabled={pagina === totalPaginas} className={buttonVariants("outline", "sm")}>
                Próxima
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
