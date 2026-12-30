"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import LancamentoForm from "@/components/financeiro/LancamentoForm";

function Formulario() {
  const tipo = useSearchParams().get("tipo") === "RECEBER" ? "RECEBER" : "PAGAR";
  return <LancamentoForm key={tipo} tipoInicial={tipo} />;
}

export default function LancarPage() {
  return (
    <Suspense fallback={<p className="text-slate-600 p-4">Carregando...</p>}>
      <Formulario />
    </Suspense>
  );
}
