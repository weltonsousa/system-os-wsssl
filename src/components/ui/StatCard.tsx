// Cartão de indicador do painel: rótulo, número grande e uma linha de apoio.
import React from "react";
import Link from "next/link";

type Tom = "neutro" | "positivo" | "alerta" | "perigo";

const tons: Record<Tom, string> = {
  neutro: "bg-brand-50 text-brand-700",
  positivo: "bg-emerald-50 text-emerald-700",
  alerta: "bg-amber-50 text-amber-700",
  perigo: "bg-rose-50 text-rose-700",
};

export default function StatCard({
  rotulo,
  valor,
  apoio,
  icone: Icone,
  tom = "neutro",
  href,
}: {
  rotulo: string;
  valor: React.ReactNode;
  apoio?: React.ReactNode;
  icone?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  tom?: Tom;
  href?: string;
}) {
  const conteudo = (
    <div className="h-full rounded-[var(--radius-card)] border border-slate-200/80 bg-white p-5 shadow-card transition-shadow duration-150 group-hover:shadow-elevado">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{rotulo}</p>
        {Icone && (
          <span className={`grid place-items-center w-9 h-9 rounded-lg ${tons[tom]}`}>
            <Icone className="w-5 h-5" />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-[1.65rem] font-semibold tracking-tight text-slate-900 tabular">{valor}</p>
      {apoio && <div className="mt-1 text-xs text-slate-500">{apoio}</div>}
    </div>
  );
  return href ? (
    <Link href={href} className="group block">
      {conteudo}
    </Link>
  ) : (
    <div className="group">{conteudo}</div>
  );
}
