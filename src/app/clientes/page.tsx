// src/app/clientes/page.tsx
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cliente, PaginatedResponse } from "@/types";
import { maskCPF, maskPhone, maskCNPJ } from "@/app/utils/utils";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { buttonVariants } from "@/components/ui/Button";
import { ChevronRightIcon, MagnifyingGlassIcon, PlusIcon, UsersIcon } from "@heroicons/react/24/outline";

async function fetchClientes(page: number = 1, limit: number = 10, search: string = "") {
  const res = await fetch(`/api/clientes?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`);
  if (!res.ok) {
    throw new Error('Failed to fetch data');
  }
  return res.json() as Promise<PaginatedResponse<Cliente>>;
}

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchClientes(currentPage, 10, searchTerm)
      .then(data => {
        setClientes(data.data);
        setTotalPages(data.totalPages);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
        // Handle error display to user
      });
  }, [currentPage, searchTerm]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const search = formData.get("search") as string;
    setSearchTerm(search);
    setCurrentPage(1); // Reset to first page on new search
  };

  const campo =
    "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition";
  const filtrando = Boolean(searchTerm);

  return (
    <div className="animar-entrada">
      <PageHeader
        titulo="Clientes"
        descricao="Pessoas e empresas atendidas pela WSS."
        acoes={
          <Link href="/clientes/cadastrar" className={buttonVariants("primary", "md")}>
            <PlusIcon className="w-4 h-4" />
            Novo cliente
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
          <button type="submit" className={buttonVariants("secondary", "md")}>
            Buscar
          </button>
          {filtrando && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setCurrentPage(1);
              }}
              className="text-sm font-medium text-slate-500 hover:text-slate-800"
            >
              Limpar busca
            </button>
          )}
        </form>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 pl-4 pr-3">Cliente</th>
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
                    {Array.from({ length: 5 }).map((__, j) => (
                      <td key={j} className="px-4 py-4">
                        <div className="h-3.5 rounded bg-slate-100 animate-pulse" style={{ width: `${50 + ((i + j) % 4) * 12}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : (clientes).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <UsersIcon className="mx-auto w-10 h-10 text-slate-300" />
                    <p className="mt-3 font-medium text-slate-900">
                      {filtrando ? "Nenhum cliente encontrado com essa busca" : "Nenhum cliente cadastrado ainda"}
                    </p>
                    <p className="mt-1 text-slate-500">
                      {filtrando ? "Tente outra busca ou limpe os filtros." : "Cadastre o primeiro para começar."}
                    </p>
                    {!filtrando && (
                      <Link href="/clientes/cadastrar" className={buttonVariants("primary", "md", "mt-4")}>
                        Cadastrar primeiro cliente
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                clientes.map((cliente) => {
                  const pf = cliente.tipo_pessoa === "FISICA";
                  return (
                    <tr key={cliente.id_cliente} className="group hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-4 pr-3">
                        <Link href={`/clientes/${cliente.id_cliente}/editar`} className="block">
                          <span className="block font-medium text-slate-900 group-hover:text-brand-700">
                            {(pf ? cliente.nome_completo : cliente.razao_social) || "Sem nome"}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {pf ? "Pessoa física" : cliente.nome_fantasia || "Pessoa jurídica"}
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-slate-600 tabular">
                        {pf ? maskCPF(cliente.cpf ?? "") : maskCNPJ(cliente.cnpj ?? "")}
                      </td>
                      <td className="px-3 py-3 text-slate-600">{cliente.email}</td>
                      <td className="px-3 py-3 text-slate-600 tabular">{maskPhone(cliente.telefone_principal)}</td>
                      <td className="py-3 pl-3 pr-4 text-right">
                        <Link
                          href={`/clientes/${cliente.id_cliente}/editar`}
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
