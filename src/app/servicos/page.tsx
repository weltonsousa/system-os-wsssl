// src/app/servicos/page.tsx
"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Servico, PaginatedResponse, TipoServico, StatusServico } from "@/types";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import { buttonVariants } from "@/components/ui/Button";
import { formatarMoeda } from "@/lib/financeiro";
import { ChevronRightIcon, MagnifyingGlassIcon, PlusIcon, WrenchScrewdriverIcon } from "@heroicons/react/24/outline";
import { formatarData } from "@/lib/datas";

async function fetchServicos(page: number = 1, limit: number = 10, search: string = "", status_filter: string = "", mes_referencia: string = "") {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });
  if (search) params.append("search", search);
  if (status_filter) params.append("status_filter", status_filter);
  if (mes_referencia) params.append("mes_referencia", mes_referencia);

  const res = await fetch(`/api/servicos?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Falha ao buscar dados dos serviços');
  }
  return res.json() as Promise<PaginatedResponse<Servico>>;
}

async function fetchTiposServico() {
  const res = await fetch('/api/tipos-servico');
  if (!res.ok) {
    throw new Error('Falha ao buscar tipos de serviço');
  }

  const json = await res.json();
  return json.data as TipoServico[];
}

async function fetchStatusServico() {
  const res = await fetch('/api/status-servico');
  if (!res.ok) {
    throw new Error('Falha ao buscar status de serviço');
  }
  const json = await res.json();
  return json.data as StatusServico[];
}

function ListaServicos() {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [mesReferencia, setMesReferencia] = useState("");
  // const [tiposServico, setTiposServico] = useState<TipoServico[]>([]);
  const [statusServicos, setStatusServicos] = useState<StatusServico[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Busca vinda da barra do topo (/servicos?busca=...).
  const parametros = useSearchParams();
  const buscaDaUrl = parametros.get("busca");
  useEffect(() => {
    if (buscaDaUrl !== null) {
      setSearchTerm(buscaDaUrl);
      setCurrentPage(1);
    }
  }, [buscaDaUrl]);

  useEffect(() => {
    Promise.all([
      fetchTiposServico(),
      fetchStatusServico()
    ]).then(([, statusData]) => {
      // setTiposServico(tiposData); // tiposServico não é utilizado
      setStatusServicos(statusData);
    }).catch(err => {
      console.error("Erro ao buscar dados de apoio:", err);
      setError("Erro ao carregar dados de apoio (tipos/status de serviço).");
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchServicos(currentPage, 10, searchTerm, statusFilter, mesReferencia)
      .then(data => {
        setServicos(data.data);
        setTotalPages(data.totalPages);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError(err.message || "Ocorreu um erro ao buscar os serviços.");
        setLoading(false);
      });
  }, [currentPage, searchTerm, statusFilter, mesReferencia]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const search = formData.get("search") as string;
    setSearchTerm(search);
    setCurrentPage(1); // Reset to first page on new search
  };

  const handleStatusFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setStatusFilter(event.target.value);
    setCurrentPage(1); // Reset to first page on filter change
  };

  const handleMesReferenciaChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setMesReferencia(event.target.value);
    setCurrentPage(1); // Reset to first page on filter change
  };

  const campo =
    "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition";
  const agora = Date.now();
  const filtrando = Boolean(searchTerm || statusFilter || mesReferencia);

  return (
    <div className="animar-entrada">
      <PageHeader
        titulo="Ordens de serviço"
        descricao="Atendimentos, vendas e cobranças recorrentes."
        acoes={
          <Link href="/servicos/cadastrar" className={buttonVariants("primary", "md")}>
            <PlusIcon className="w-4 h-4" />
            Nova OS
          </Link>
        }
      />

      <Card noPadding>
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4">
          <div className="relative w-full md:w-80">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              key={searchTerm}
              type="text"
              name="search"
              placeholder="Buscar por OS, cliente, descrição..."
              className={`${campo} w-full pl-9`}
              defaultValue={searchTerm}
            />
          </div>
          <select name="status_filter" value={statusFilter} onChange={handleStatusFilterChange} className={`${campo} w-full md:w-48`}>
            <option value="">Todos os status</option>
            {statusServicos.map((status) => (
              <option key={status.id_status_servico} value={status.id_status_servico}>
                {status.nome_status}
              </option>
            ))}
          </select>
          <input
            type="month"
            name="mes_referencia"
            value={mesReferencia}
            onChange={handleMesReferenciaChange}
            title="Filtrar pelo mês da cobrança (ou da entrada, nas OS antigas)"
            className={`${campo} w-full md:w-auto`}
          />
          <button type="submit" className={buttonVariants("secondary", "md")}>
            Buscar
          </button>
          {filtrando && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("");
                setMesReferencia("");
                setCurrentPage(1);
              }}
              className="text-sm font-medium text-slate-500 hover:text-slate-800"
            >
              Limpar filtros
            </button>
          )}
        </form>

        {error && <p className="m-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 pl-4 pr-3">Cliente</th>
                <th className="px-3 py-3">Tipo</th>
                <th className="px-3 py-3">Entrada</th>
                <th className="px-3 py-3">Cobrança</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Total</th>
                <th className="py-3 pl-3 pr-4"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-4 py-4">
                        <div className="h-3.5 rounded bg-slate-100 animate-pulse" style={{ width: `${50 + ((i + j) % 4) * 12}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : servicos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <WrenchScrewdriverIcon className="mx-auto w-10 h-10 text-slate-300" />
                    <p className="mt-3 font-medium text-slate-900">
                      {filtrando ? "Nenhuma OS encontrada com esses filtros" : "Nenhuma OS cadastrada ainda"}
                    </p>
                    <p className="mt-1 text-slate-500">
                      {filtrando ? "Tente outra busca ou limpe os filtros." : "Cadastre a primeira para começar."}
                    </p>
                    {!filtrando && (
                      <Link href="/servicos/cadastrar" className={buttonVariants("primary", "md", "mt-4")}>
                        Cadastrar primeira OS
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                servicos.map((servico) => {
                  const atrasada =
                    !servico.status_atual?.final &&
                    Boolean(servico.data_previsao_saida) &&
                    new Date(servico.data_previsao_saida!).getTime() < agora;
                  return (
                    <tr key={servico.id_servico} className="group hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-4 pr-3">
                        <Link href={`/servicos/${servico.id_servico}`} className="block">
                          <span className="block font-medium text-slate-900 group-hover:text-brand-700">
                            {servico.cliente?.nome_completo || servico.cliente?.razao_social || "Cliente sem nome"}
                          </span>
                          <span className="block max-w-xs truncate text-xs text-slate-500">
                            {servico.equipamento_descricao || servico.descricao_problema}
                            {servico.recorrente && servico.numero_recorrencia
                              ? ` · parcela ${servico.numero_recorrencia}${servico.total_recorrencias ? ` de ${servico.total_recorrencias}` : ""}`
                              : ""}
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-slate-600">{servico.tipo_servico?.nome_tipo_servico}</td>
                      <td className="px-3 py-3 text-slate-600 tabular">{formatarData(servico.data_entrada!)}</td>
                      <td className="px-3 py-3 text-slate-600 tabular">{formatarData(servico.data_cobranca ?? servico.data_entrada!)}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={servico.status_atual} atrasada={atrasada} />
                      </td>
                      <td className="px-3 py-3 text-right font-medium text-slate-900 tabular">
                        {formatarMoeda(servico.valor_servico || 0)}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right">
                        <Link
                          href={`/servicos/${servico.id_servico}`}
                          className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-800"
                        >
                          Abrir
                          <ChevronRightIcon className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm">
            <span className="text-slate-500">
              Página {currentPage} de {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className={buttonVariants("outline", "sm")}
              >
                Anterior
              </button>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className={buttonVariants("outline", "sm")}
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function ServicosPage() {
  return (
    <Suspense>
      <ListaServicos />
    </Suspense>
  );
}
