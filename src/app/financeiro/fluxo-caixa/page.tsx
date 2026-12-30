"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { formatarMoeda, hojeNaEmpresa } from "@/lib/financeiro";
import type { ContaFinanceira } from "@/types";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

type Dia = {
  dia: string;
  entradas_realizadas: number;
  saidas_realizadas: number;
  entradas_previstas: number;
  saidas_previstas: number;
  saldo_realizado: number;
  saldo_projetado: number;
};

type Fluxo = {
  saldo_inicial: number;
  totais: Omit<Dia, "dia">;
  atrasados_de_meses_anteriores: { receber: { valor: number; quantidade: number }; pagar: { valor: number; quantidade: number } };
  dias: Dia[];
};

export default function FluxoCaixaPage() {
  const hoje = hojeNaEmpresa();
  const [anoHoje, mesHoje] = hoje.split("-").map(Number);
  const [ano, setAno] = useState(anoHoje);
  const [mes, setMes] = useState(mesHoje);
  const [idConta, setIdConta] = useState("");
  const [contas, setContas] = useState<ContaFinanceira[]>([]);
  const [fluxo, setFluxo] = useState<Fluxo | null>(null);
  const [soComMovimento, setSoComMovimento] = useState(true);

  useEffect(() => {
    fetch("/api/financeiro/contas").then((r) => r.json()).then((j) => setContas(j.data ?? []));
  }, []);

  useEffect(() => {
    const p = new URLSearchParams({ ano: String(ano), mes: String(mes), ...(idConta ? { id_conta: idConta } : {}) });
    setFluxo(null);
    fetch(`/api/financeiro/fluxo-caixa?${p}`).then((r) => r.json()).then(setFluxo);
  }, [ano, mes, idConta]);

  const andar = (passo: number) => {
    const m = mes + passo;
    if (m < 1) { setMes(12); setAno(ano - 1); } else if (m > 12) { setMes(1); setAno(ano + 1); } else setMes(m);
  };

  const dias = fluxo?.dias.filter((d) => !soComMovimento || d.entradas_realizadas || d.saidas_realizadas || d.entradas_previstas || d.saidas_previstas || d.dia === hoje) ?? [];
  const atrasos = fluxo?.atrasados_de_meses_anteriores;
  const t = fluxo?.totais;

  return (
    <div className="container mx-auto p-4 max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-800">Fluxo de caixa</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button onClick={() => andar(-1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" aria-label="Mês anterior">&larr;</button>
          <span className="font-medium text-slate-800 w-36 text-center">{MESES[mes - 1]} de {ano}</span>
          <button onClick={() => andar(1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" aria-label="Próximo mês">&rarr;</button>
          <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" value={idConta} onChange={(e) => setIdConta(e.target.value)} aria-label="Conta">
            <option value="">Todas as contas</option>
            {contas.map((c) => <option key={c.id_conta} value={c.id_conta}>{c.nome}</option>)}
          </select>
          <Link href="/financeiro" className="border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2 px-4 rounded-md">Lançamentos</Link>
        </div>
      </div>

      {!fluxo || !t ? (
        <p className="text-slate-600">Carregando...</p>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="!p-4"><p className="text-xs text-slate-500">Saldo no início do mês</p><p className="text-xl font-semibold text-slate-800">{formatarMoeda(fluxo.saldo_inicial)}</p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-500">Entradas: recebido / previsto</p><p className="text-lg font-semibold text-emerald-700">{formatarMoeda(t.entradas_realizadas)} <span className="text-slate-500 font-normal">/ {formatarMoeda(t.entradas_previstas)}</span></p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-500">Saídas: pago / previsto</p><p className="text-lg font-semibold text-rose-700">{formatarMoeda(t.saidas_realizadas)} <span className="text-slate-500 font-normal">/ {formatarMoeda(t.saidas_previstas)}</span></p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-500">Saldo no fim do mês: realizado / projetado</p><p className="text-lg font-semibold text-slate-800">{formatarMoeda(t.saldo_realizado)} <span className="text-slate-500 font-normal">/ {formatarMoeda(t.saldo_projetado)}</span></p></Card>
          </div>

          {atrasos && (atrasos.pagar.quantidade > 0 || atrasos.receber.quantidade > 0) && (
            <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md p-3">
              Em atraso de meses anteriores, fora do projetado: {atrasos.pagar.quantidade} a pagar ({formatarMoeda(atrasos.pagar.valor)}) e {atrasos.receber.quantidade} a receber ({formatarMoeda(atrasos.receber.valor)}).
            </p>
          )}

          <Card>
            <label className="flex items-center gap-2 text-sm text-slate-700 mb-3">
              <input type="checkbox" checked={soComMovimento} onChange={(e) => setSoComMovimento(e.target.checked)} /> Mostrar só os dias com movimento
            </label>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="py-2 px-3 text-left">Dia</th>
                    <th className="py-2 px-3 text-right">Recebido</th>
                    <th className="py-2 px-3 text-right">Pago</th>
                    <th className="py-2 px-3 text-right">A receber</th>
                    <th className="py-2 px-3 text-right">A pagar</th>
                    <th className="py-2 px-3 text-right">Saldo realizado</th>
                    <th className="py-2 px-3 text-right">Saldo projetado</th>
                  </tr>
                </thead>
                <tbody>
                  {dias.map((d) => (
                    <tr key={d.dia} className={`border-b border-slate-100 text-slate-800 ${d.dia === hoje ? "bg-brand-50" : ""}`}>
                      <td className="py-2 px-3 whitespace-nowrap">{d.dia.split("-").reverse().join("/")}</td>
                      <td className="py-2 px-3 text-right text-emerald-700">{d.entradas_realizadas ? formatarMoeda(d.entradas_realizadas) : ""}</td>
                      <td className="py-2 px-3 text-right text-rose-700">{d.saidas_realizadas ? formatarMoeda(d.saidas_realizadas) : ""}</td>
                      <td className="py-2 px-3 text-right text-emerald-600/80">{d.entradas_previstas ? formatarMoeda(d.entradas_previstas) : ""}</td>
                      <td className="py-2 px-3 text-right text-rose-600/80">{d.saidas_previstas ? formatarMoeda(d.saidas_previstas) : ""}</td>
                      <td className={`py-2 px-3 text-right ${d.saldo_realizado < 0 ? "text-rose-700" : ""}`}>{formatarMoeda(d.saldo_realizado)}</td>
                      <td className={`py-2 px-3 text-right font-medium ${d.saldo_projetado < 0 ? "text-rose-700" : ""}`}>{formatarMoeda(d.saldo_projetado)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500 mt-3">
              O saldo de partida é o saldo inicial das contas cadastradas mais tudo o que foi pago e recebido antes deste mês. O projetado soma o que ainda está em aberto no mês, pelo vencimento.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
