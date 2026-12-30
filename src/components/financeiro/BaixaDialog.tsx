"use client";

import { useEffect, useState } from "react";
import { diaParaISO } from "@/lib/datas";
import { FORMAS_PAGAMENTO, formatarMoeda, hojeNaEmpresa } from "@/lib/financeiro";
import type { ContaFinanceira, Lancamento } from "@/types";
import { inputClass, lerValor, valorParaCampo } from "./estilos";

type Props = {
  lancamento: Lancamento;
  contas: ContaFinanceira[];
  onFechar: () => void;
  onConcluir: () => void;
  onErro: (mensagem: string) => void;
};

/** Janela para dar baixa (marcar como pago ou recebido). */
export default function BaixaDialog({ lancamento, contas, onFechar, onConcluir, onErro }: Props) {
  const [data, setData] = useState(hojeNaEmpresa());
  const [valorTexto, setValorTexto] = useState(valorParaCampo(lancamento.valor));
  const [forma, setForma] = useState(lancamento.forma_pagamento ?? "");
  const [idConta, setIdConta] = useState(lancamento.id_conta ?? "");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [onFechar]);

  const confirmar = async () => {
    const valor = lerValor(valorTexto);
    if (!(valor >= 0)) return onErro("Informe o valor pago.");
    setSalvando(true);
    try {
      const res = await fetch(`/api/financeiro/lancamentos/${lancamento.id_lancamento}/baixa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data_pagamento: diaParaISO(data), valor_pago: valor, forma_pagamento: forma || null, id_conta: idConta || null }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Não foi possível dar baixa.");
      onConcluir();
    } catch (err) {
      onErro(err instanceof Error ? err.message : "Não foi possível dar baixa.");
    } finally {
      setSalvando(false);
    }
  };

  const verbo = lancamento.tipo === "PAGAR" ? "pagamento" : "recebimento";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onFechar}>
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className="text-lg font-semibold text-slate-800">Registrar {verbo}</h2>
        <p className="text-sm text-slate-600 mt-1">
          {lancamento.descricao} · {formatarMoeda(lancamento.valor)}
        </p>
        <div className="mt-4 space-y-3">
          <label className="block text-sm text-slate-700">Data do {verbo}
            <input type="date" className={inputClass} value={data} onChange={(e) => setData(e.target.value)} />
          </label>
          <label className="block text-sm text-slate-700">Valor {lancamento.tipo === "PAGAR" ? "pago" : "recebido"} (R$)
            <input inputMode="decimal" className={inputClass} value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} />
          </label>
          <label className="block text-sm text-slate-700">Forma de pagamento
            <select className={inputClass} value={forma} onChange={(e) => setForma(e.target.value)}>
              <option value="">Não informada</option>
              {FORMAS_PAGAMENTO.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
          <label className="block text-sm text-slate-700">Conta
            <select className={inputClass} value={idConta} onChange={(e) => setIdConta(e.target.value)}>
              <option value="">Não informada</option>
              {contas.map((c) => <option key={c.id_conta} value={c.id_conta}>{c.nome}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onFechar} className="border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2 px-4 rounded-md text-sm">Voltar</button>
          <button type="button" onClick={confirmar} disabled={salvando} className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-md text-sm disabled:opacity-50">
            {salvando ? "Salvando..." : "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  );
}
