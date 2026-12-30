"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import LancamentoForm from "@/components/financeiro/LancamentoForm";
import type { Lancamento } from "@/types";

export default function EditarLancamentoPage() {
  const { id } = useParams<{ id: string }>();
  const [lancamento, setLancamento] = useState<Lancamento | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/financeiro/lancamentos/${id}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Lançamento não encontrado.");
        setLancamento(json);
      })
      .catch((e) => setErro(e.message));
  }, [id]);

  if (erro) return <p className="text-rose-600 p-4">{erro}</p>;
  if (!lancamento) return <p className="text-slate-600 p-4">Carregando...</p>;
  if (lancamento.status === "PAGO") return <p className="text-slate-600 p-4">Este lançamento já está pago. Desfaça a baixa na lista para editar.</p>;
  return <LancamentoForm lancamento={lancamento} />;
}
