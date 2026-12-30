"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Fornecedor, PaginatedResponse } from "@/types";
import { maskCPF, maskPhone, maskCNPJ } from "@/app/utils/utils";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { buttonVariants } from "@/components/ui/Button";
import { ChevronRightIcon, MagnifyingGlassIcon, PlusIcon, TruckIcon } from "@heroicons/react/24/outline";

const LABEL_TIPO: Record<string, string> = {
  TI: "T.I.",
  PECAS: "Peças",
  SERVICO: "Serviço",
  GERAL: "Geral",
};

async function fetchFornecedores(page: number, limit: number, search: string, tipo: string) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    search,
    ...(tipo ? { tipo_fornecedor: tipo } : {}),
  });
  const res = await fetch(`/api/fornecedores?${params}`);
  if (!res.ok) throw new Error("Failed to fetch data");
  return res.json() as Promise<PaginatedResponse<Fornecedor>>;
}

export default function FornecedoresPage() {
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchFornecedores(currentPage, 10, searchTerm, tipoFiltro)
      .then((data) => {
        setFornecedores(data.data);
        setTotalPages(data.totalPages);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [currentPage, searchTerm, tipoFiltro]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSearchTerm(formData.get("search") as string);
    setTipoFiltro(formData.get("tipo") as string);
    setCurrentPage(1);
  };

  const campo =
    "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition";
  const filtrando = Boolean(searchTerm || tipoFiltro);

  return (
    <div className="animar-entrada">
      <PageHeader
        titulo="Fornecedores"
        descricao="Quem vende peças, produtos e serviços para a WSS."
        acoes={
          <Link href="/fornecedores/cadastrar" className={buttonVariants("primary", "md")}>
            <PlusIcon className="w-4 h-4" />
            Novo fornecedor
          </Link>
        }
      />

      <Card noPadding>
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4">
          <div className="relative w-full md:w-96">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              key={searchTerm}
              type="text"
              name="search"
              placeholder="Buscar por nome, CPF/CNPJ ou e-mail..."
              className={`${campo} w-full pl-9`}
              defaultValue={searchTerm}
            />
          </div>
          <select
            key={`tipo-${tipoFiltro}`}
            name="tipo"
            defaultValue={tipoFiltro}
            className={`${campo} w-full md:w-48`}
          >
            <option value="">Todos os tipos</option>
            <option value="TI">T.I.</option>
            <option value="PECAS">Peças</option>
            <option value="SERVICO">Serviço</option>
            <option value="GERAL">Geral</option>
          </select>
          <button type="submit" className={buttonVariants("secondary", "md")}>
            Buscar
          </button>
          {filtrando && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setTipoFiltro("");
                setCurrentPage(1);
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
                <th className="py-3 pl-4 pr-3">Fornecedor</th>
                <th className="px-3 py-3">Tipo</th>
                <th className="px-3 py-3">CPF/CNPJ</th>
                <th className="px-3 py-3">E-mail</th>
                <th className="px-3 py-3">Telefone</th>
                <th className="py-3 pl-3 pr-4"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-4 py-4">
                        <div className="h-3.5 rounded bg-slate-100 animate-pulse" style={{ width: `${50 + ((i + j) % 4) * 12}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : (fornecedores).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <TruckIcon className="mx-auto w-10 h-10 text-slate-300" />
                    <p className="mt-3 font-medium text-slate-900">
                      {filtrando ? "Nenhum fornecedor encontrado com essa busca" : "Nenhum fornecedor cadastrado ainda"}
                    </p>
                    <p className="mt-1 text-slate-500">
                      {filtrando ? "Tente outra busca ou limpe os filtros." : "Cadastre o primeiro para começar."}
                    </p>
                    {!filtrando && (
                      <Link href="/fornecedores/cadastrar" className={buttonVariants("primary", "md", "mt-4")}>
                        Cadastrar primeiro fornecedor
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                fornecedores.map((fornecedor) => {
                  const pf = fornecedor.tipo_pessoa === "FISICA";
                  return (
                    <tr key={fornecedor.id_fornecedor} className="group hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-4 pr-3">
                        <Link href={`/fornecedores/${fornecedor.id_fornecedor}/editar`} className="block">
                          <span className="block font-medium text-slate-900 group-hover:text-brand-700">
                            {(pf ? fornecedor.nome_completo : fornecedor.razao_social) || "Sem nome"}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {pf ? "Pessoa física" : fornecedor.nome_fantasia || "Pessoa jurídica"}
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset bg-brand-50 text-brand-700 ring-brand-600/20">
                          {LABEL_TIPO[fornecedor.tipo_fornecedor] ?? fornecedor.tipo_fornecedor}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-600 tabular">
                        {pf ? maskCPF(fornecedor.cpf ?? "") : maskCNPJ(fornecedor.cnpj ?? "")}
                      </td>
                      <td className="px-3 py-3 text-slate-600">{fornecedor.email}</td>
                      <td className="px-3 py-3 text-slate-600 tabular">{maskPhone(fornecedor.telefone_principal)}</td>
                      <td className="py-3 pl-3 pr-4 text-right">
                        <Link
                          href={`/fornecedores/${fornecedor.id_fornecedor}/editar`}
                          className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-800"
                        >
                          Editar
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
