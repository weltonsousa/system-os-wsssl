"use client";

import { useCallback, useEffect, useState } from "react";
import { useAlert } from "@/components/ui/AlertContext";
import BaixaDialog from "./BaixaDialog";
import { corSituacao, inputClass } from "./estilos";
import { diaDoInstante, diaParaISO, formatarData } from "@/lib/datas";
import { FORMAS_PAGAMENTO, formatarMoeda, hojeNaEmpresa, LABEL_SITUACAO } from "@/lib/financeiro";
import type { ContaFinanceira, Lancamento, Servico } from "@/types";

/** Aba "Financeiro" da OS: as contas a receber ligadas a ela e o botão para gerar. */
export default function FinanceiroDaOS({ servico }: { servico: Servico }) {
  const { showSuccess, showError } = useAlert();
  const [lancamentos, setLancamentos] = useState<Lancamento[] | null>(null);
  const [contas, setContas] = useState<ContaFinanceira[]>([]);
  const [baixando, setBaixando] = useState<Lancamento | null>(null);
  const [parcelas, setParcelas] = useState(1);
  // Mesma regra do faturamento: a saída vale quando não é anterior à entrada
  // (cobranças recorrentes antigas têm a saída gravada no dia em que a série foi criada).
  const saidaValida =
    servico.data_efetiva_saida && (!servico.data_entrada || new Date(servico.data_efetiva_saida) >= new Date(servico.data_entrada))
      ? servico.data_efetiva_saida
      : null;
  const [vencimento, setVencimento] = useState(diaDoInstante(servico.data_cobranca ?? saidaValida ?? servico.data_entrada) || hojeNaEmpresa());
  const [recebido, setRecebido] = useState(false);
  const [dataRecebimento, setDataRecebimento] = useState(hojeNaEmpresa());
  const [forma, setForma] = useState("");
  const [idConta, setIdConta] = useState("");
  const [gerando, setGerando] = useState(false);

  const recarregar = useCallback(() => {
    fetch(`/api/financeiro/lancamentos?id_servico=${servico.id_servico}&situacao=TODOS&limit=100`)
      .then((r) => r.json())
      .then((j) => setLancamentos(j.data ?? []))
      .catch(() => setLancamentos([]));
  }, [servico.id_servico]);

  useEffect(() => {
    recarregar();
    fetch("/api/financeiro/contas").then((r) => r.json()).then((j) => setContas(j.data ?? []));
  }, [recarregar]);

  const gerar = async () => {
    setGerando(true);
    try {
      const res = await fetch(`/api/servicos/${servico.id_servico}/conta-receber`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parcelas,
          data_vencimento: diaParaISO(vencimento),
          forma_pagamento: forma || null,
          id_conta: idConta || null,
          ...(recebido && parcelas === 1 ? { recebido: true, data_pagamento: diaParaISO(dataRecebimento) } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Não foi possível gerar a conta a receber.");
      showSuccess(json.quantidade > 1 ? `${json.quantidade} parcelas a receber criadas.` : "Conta a receber criada.");
      recarregar();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Não foi possível gerar a conta a receber.");
    } finally {
      setGerando(false);
    }
  };

  const ativos = lancamentos?.filter((l) => l.status !== "CANCELADO") ?? [];
  const total = servico.valor_servico ?? 0;

  return (
    <div className="space-y-6 pt-4">
      <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
        <h2 className="text-lg font-semibold text-slate-800 mb-3">Contas a receber desta OS</h2>
        {lancamentos === null ? (
          <p className="text-sm text-slate-500">Carregando...</p>
        ) : lancamentos.length === 0 ? (
          <p className="text-sm text-slate-500 italic">Nenhuma conta a receber lançada para esta OS.</p>
        ) : (
          <ul className="divide-y divide-slate-200 text-sm">
            {lancamentos.map((l) => (
              <li key={l.id_lancamento} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-700">
                  {l.parcela ? `Parcela ${l.parcela}/${l.total_parcelas} · ` : ""}vence {formatarData(l.data_vencimento)} · {formatarMoeda(l.valor)}
                </span>
                <span className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${corSituacao[l.situacao]}`}>
                    {LABEL_SITUACAO[l.situacao]}{l.data_pagamento ? ` em ${formatarData(l.data_pagamento)}` : ""}
                  </span>
                  {l.status === "ABERTO" && <button onClick={() => setBaixando(l)} className="text-emerald-700 font-medium">Receber</button>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {lancamentos !== null && ativos.length === 0 && (
        <div className={`p-5 rounded-xl border ${servico.status_atual?.final ? "bg-amber-50 border-amber-200" : "bg-white/50 border-slate-200"}`}>
          <h2 className="text-lg font-semibold text-slate-800 mb-1">Gerar conta a receber</h2>
          <p className="text-sm text-slate-600 mb-4">
            {total > 0
              ? `Valor da OS: ${formatarMoeda(total)}.${servico.status_atual?.final ? " A OS está concluída e ainda não tem conta a receber." : ""}`
              : "A OS ainda não tem valor. Preencha peças ou mão de obra para gerar a conta a receber."}
          </p>
          {total > 0 && (
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <label className="text-slate-700">Parcelas
                <input type="number" min={1} max={60} className={inputClass} value={parcelas} onChange={(e) => { const n = Math.max(1, Math.min(60, Number(e.target.value) || 1)); setParcelas(n); if (n > 1) setRecebido(false); }} />
              </label>
              <label className="text-slate-700">{parcelas > 1 ? "Vencimento da 1ª parcela" : "Vencimento"}
                <input type="date" className={inputClass} value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
              </label>
              <label className="text-slate-700">Forma de pagamento
                <select className={inputClass} value={forma} onChange={(e) => setForma(e.target.value)}>
                  <option value="">Não informada</option>
                  {FORMAS_PAGAMENTO.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </label>
              <label className="text-slate-700">Conta
                <select className={inputClass} value={idConta} onChange={(e) => setIdConta(e.target.value)}>
                  <option value="">Não informada</option>
                  {contas.map((c) => <option key={c.id_conta} value={c.id_conta}>{c.nome}</option>)}
                </select>
              </label>
              {parcelas === 1 && (
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 text-slate-700">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={recebido} onChange={(e) => setRecebido(e.target.checked)} /> Já foi recebido</label>
                  {recebido && <input type="date" className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" value={dataRecebimento} onChange={(e) => setDataRecebimento(e.target.value)} aria-label="Data do recebimento" />}
                </div>
              )}
              <div className="sm:col-span-2 flex justify-end">
                <button onClick={gerar} disabled={gerando} className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-md disabled:opacity-50">
                  {gerando ? "Gerando..." : "Gerar conta a receber"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {baixando && (
        <BaixaDialog
          lancamento={baixando}
          contas={contas}
          onFechar={() => setBaixando(null)}
          onErro={showError}
          onConcluir={() => {
            setBaixando(null);
            showSuccess("Recebimento registrado.");
            recarregar();
          }}
        />
      )}
    </div>
  );
}
