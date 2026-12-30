"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { useAlert } from "@/components/ui/AlertContext";
import { diaDoInstante, diaParaISO } from "@/lib/datas";
import { dividirEmParcelas, FORMAS_PAGAMENTO, formatarMoeda, hojeNaEmpresa } from "@/lib/financeiro";
import type { CategoriaFinanceira, ContaFinanceira, Lancamento, TipoLancamento } from "@/types";
import { inputClass, lerValor, nomePessoa, valorParaCampo } from "./estilos";

type Pessoa = { id: string; nome: string };

type Props = {
  /** Sem lançamento: cadastro. Com lançamento: edição. */
  lancamento?: Lancamento;
  tipoInicial?: TipoLancamento;
};

async function carregar<T>(url: string): Promise<T[]> {
  const res = await fetch(url);
  if (!res.ok) return [];
  return (await res.json()).data as T[];
}

export default function LancamentoForm({ lancamento, tipoInicial = "PAGAR" }: Props) {
  const router = useRouter();
  const { showSuccess, showError } = useAlert();
  const editando = !!lancamento;

  const [tipo, setTipo] = useState<TipoLancamento>(lancamento?.tipo ?? tipoInicial);
  const [descricao, setDescricao] = useState(lancamento?.descricao ?? "");
  const [idCategoria, setIdCategoria] = useState(lancamento?.id_categoria ?? "");
  const [idConta, setIdConta] = useState(lancamento?.id_conta ?? "");
  const [valorTexto, setValorTexto] = useState(valorParaCampo(lancamento?.valor));
  const [vencimento, setVencimento] = useState(lancamento ? diaDoInstante(lancamento.data_vencimento) : hojeNaEmpresa());
  const [competencia, setCompetencia] = useState(lancamento ? diaDoInstante(lancamento.data_competencia) : "");
  const [formaPagamento, setFormaPagamento] = useState(lancamento?.forma_pagamento ?? "");
  const [idPessoa, setIdPessoa] = useState(lancamento?.id_cliente ?? lancamento?.id_fornecedor ?? "");
  const [observacao, setObservacao] = useState(lancamento?.observacao ?? "");
  const [modo, setModo] = useState<"UNICO" | "PARCELADO" | "RECORRENTE">("UNICO");
  const [quantidade, setQuantidade] = useState(12);
  const [pago, setPago] = useState(false);
  const [dataPagamento, setDataPagamento] = useState(hojeNaEmpresa());
  const [escopo, setEscopo] = useState<"ESTE" | "PROXIMOS">("ESTE");
  const [salvando, setSalvando] = useState(false);

  const [categorias, setCategorias] = useState<CategoriaFinanceira[]>([]);
  const [contas, setContas] = useState<ContaFinanceira[]>([]);
  const [clientes, setClientes] = useState<Pessoa[]>([]);
  const [fornecedores, setFornecedores] = useState<Pessoa[]>([]);

  useEffect(() => {
    carregar<CategoriaFinanceira>("/api/financeiro/categorias").then(setCategorias);
    carregar<ContaFinanceira>("/api/financeiro/contas").then(setContas);
    type P = { id_cliente?: string; id_fornecedor?: string; nome_completo?: string | null; razao_social?: string | null; nome_fantasia?: string | null };
    const ordenar = (lista: Pessoa[]) => lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    carregar<P>("/api/clientes?limit=1000").then((l) => setClientes(ordenar(l.map((c) => ({ id: c.id_cliente!, nome: nomePessoa(c) })))));
    carregar<P>("/api/fornecedores?limit=1000").then((l) => setFornecedores(ordenar(l.map((f) => ({ id: f.id_fornecedor!, nome: nomePessoa(f) })))));
  }, []);

  const categoriasDoTipo = useMemo(() => categorias.filter((c) => c.tipo === tipo), [categorias, tipo]);
  const pessoas = tipo === "PAGAR" ? fornecedores : clientes;
  const valor = lerValor(valorTexto);

  const trocarTipo = (novo: TipoLancamento) => {
    setTipo(novo);
    setIdCategoria("");
    setIdPessoa("");
  };

  const previa = useMemo(() => {
    if (editando || modo === "UNICO" || !(valor > 0)) return null;
    if (modo === "PARCELADO") {
      const partes = dividirEmParcelas(valor, quantidade);
      return `${quantidade} parcelas mensais de ${formatarMoeda(partes[partes.length - 1])}${partes[0] !== partes[partes.length - 1] ? ` (a 1ª de ${formatarMoeda(partes[0])})` : ""}`;
    }
    return `${quantidade} lançamentos mensais de ${formatarMoeda(valor)}, total de ${formatarMoeda(valor * quantidade)}`;
  }, [editando, modo, valor, quantidade]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idCategoria) return showError("Escolha a categoria.");
    if (!(valor > 0)) return showError("Informe um valor maior que zero.");
    if (!vencimento) return showError("Informe o vencimento.");

    const pessoa = tipo === "PAGAR" ? { id_fornecedor: idPessoa || null } : { id_cliente: idPessoa || null };
    const comum = {
      descricao,
      id_categoria: idCategoria,
      id_conta: idConta || null,
      valor,
      data_vencimento: diaParaISO(vencimento),
      ...(competencia ? { data_competencia: diaParaISO(competencia) } : {}),
      forma_pagamento: formaPagamento || null,
      observacao: observacao || null,
      ...pessoa,
    };

    setSalvando(true);
    try {
      const res = editando
        ? await fetch(`/api/financeiro/lancamentos/${lancamento!.id_lancamento}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...comum, escopo }),
          })
        : await fetch("/api/financeiro/lancamentos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...comum,
              tipo,
              modo,
              ...(modo !== "UNICO" ? { quantidade } : {}),
              ...(modo === "UNICO" && pago ? { pago: true, data_pagamento: diaParaISO(dataPagamento) } : {}),
            }),
          });
      const json = await res.json();
      if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Não foi possível salvar.");
      showSuccess(editando ? "Lançamento atualizado." : json.quantidade > 1 ? `${json.quantidade} lançamentos criados.` : "Lançamento criado.");
      router.push("/financeiro");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-3xl">
      <Card>
        <h1 className="text-2xl font-bold text-slate-800 mb-6">
          {editando ? "Editar lançamento" : tipo === "PAGAR" ? "Nova conta a pagar" : "Nova conta a receber"}
        </h1>
        <form onSubmit={salvar} className="space-y-5">
          {!editando && (
            <div className="flex gap-2">
              {(["PAGAR", "RECEBER"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => trocarTipo(t)}
                  className={`flex-1 py-2 rounded-md text-sm font-medium border transition-colors ${tipo === t ? (t === "PAGAR" ? "bg-rose-600 text-white border-rose-600" : "bg-emerald-600 text-white border-emerald-600") : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`}
                >
                  {t === "PAGAR" ? "Conta a pagar (despesa)" : "Conta a receber (receita)"}
                </button>
              ))}
            </div>
          )}

          <Field id="descricao" label="Descrição" required>
            <input id="descricao" className={inputClass} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder={tipo === "PAGAR" ? "Ex.: Honorários da contabilidade" : "Ex.: Manutenção mensal da rede"} required />
          </Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field id="categoria" label="Categoria" required>
              <select id="categoria" className={inputClass} value={idCategoria} onChange={(e) => setIdCategoria(e.target.value)} required>
                <option value="">Selecione...</option>
                {categoriasDoTipo.map((c) => (
                  <option key={c.id_categoria} value={c.id_categoria}>{c.nome}</option>
                ))}
              </select>
            </Field>
            <Field id="valor" label={modo === "PARCELADO" && !editando ? "Valor total (R$)" : "Valor (R$)"} required>
              <input id="valor" inputMode="decimal" className={inputClass} value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} placeholder="0,00" required />
            </Field>
            <Field id="vencimento" label={modo === "UNICO" || editando ? "Vencimento" : "Vencimento da 1ª"} required>
              <input id="vencimento" type="date" className={inputClass} value={vencimento} onChange={(e) => setVencimento(e.target.value)} required />
            </Field>
            <Field id="competencia" label="Competência" helper="Mês a que a conta se refere. Vazio: igual ao vencimento.">
              <input id="competencia" type="date" className={inputClass} value={competencia} onChange={(e) => setCompetencia(e.target.value)} />
            </Field>
            <Field id="pessoa" label={tipo === "PAGAR" ? "Fornecedor" : "Cliente"}>
              <select id="pessoa" className={inputClass} value={idPessoa} onChange={(e) => setIdPessoa(e.target.value)}>
                <option value="">Nenhum</option>
                {pessoas.map((p) => (
                  <option key={p.id} value={p.id}>{p.nome}</option>
                ))}
              </select>
            </Field>
            <Field id="forma" label="Forma de pagamento">
              <select id="forma" className={inputClass} value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)}>
                <option value="">Não informada</option>
                {FORMAS_PAGAMENTO.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
                {formaPagamento && !FORMAS_PAGAMENTO.includes(formaPagamento as (typeof FORMAS_PAGAMENTO)[number]) && <option value={formaPagamento}>{formaPagamento}</option>}
              </select>
            </Field>
            <Field id="conta" label="Conta" helper="Caixa, banco ou cartão de onde sai ou para onde vai o dinheiro.">
              <select id="conta" className={inputClass} value={idConta} onChange={(e) => setIdConta(e.target.value)}>
                <option value="">Não informada</option>
                {contas.map((c) => (
                  <option key={c.id_conta} value={c.id_conta}>{c.nome}</option>
                ))}
              </select>
            </Field>
          </div>

          {!editando && (
            <div className="rounded-lg border border-slate-200 p-4 space-y-3">
              <p className="text-sm font-medium text-slate-700">Repetição</p>
              <div className="flex flex-wrap gap-4 text-sm text-slate-700">
                <label className="flex items-center gap-2"><input type="radio" checked={modo === "UNICO"} onChange={() => setModo("UNICO")} /> Lançamento único</label>
                <label className="flex items-center gap-2"><input type="radio" checked={modo === "RECORRENTE"} onChange={() => { setModo("RECORRENTE"); setPago(false); }} /> Conta fixa mensal</label>
                <label className="flex items-center gap-2"><input type="radio" checked={modo === "PARCELADO"} onChange={() => { setModo("PARCELADO"); setPago(false); }} /> Parcelado</label>
              </div>
              {modo !== "UNICO" && (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <label htmlFor="quantidade">{modo === "PARCELADO" ? "Número de parcelas" : "Repetir por quantos meses"}</label>
                  <input id="quantidade" type="number" min={2} max={60} value={quantidade} onChange={(e) => setQuantidade(Math.max(2, Math.min(60, Number(e.target.value) || 2)))} className="w-20 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" />
                </div>
              )}
              {previa && <p className="text-xs text-slate-500">{previa}.</p>}
              {modo === "UNICO" && (
                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={pago} onChange={(e) => setPago(e.target.checked)} /> {tipo === "PAGAR" ? "Já foi paga" : "Já foi recebida"}</label>
                  {pago && <input type="date" value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition" aria-label="Data do pagamento" />}
                </div>
              )}
            </div>
          )}

          {editando && lancamento?.id_grupo && (
            <div className="rounded-lg border border-slate-200 p-4 text-sm text-slate-700 space-y-2">
              <p>Este lançamento é a parcela {lancamento.parcela} de {lancamento.total_parcelas}.</p>
              <label className="flex items-center gap-2"><input type="radio" checked={escopo === "ESTE"} onChange={() => setEscopo("ESTE")} /> Alterar só este</label>
              <label className="flex items-center gap-2"><input type="radio" checked={escopo === "PROXIMOS"} onChange={() => setEscopo("PROXIMOS")} /> Alterar este e os próximos em aberto (as datas dos próximos não mudam)</label>
            </div>
          )}

          <Field id="observacao" label="Observação">
            <textarea id="observacao" rows={2} className={inputClass} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
          </Field>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => router.back()} className="border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2 px-4 rounded-md text-sm">Cancelar</button>
            <button type="submit" disabled={salvando} className="bg-brand-600 hover:bg-brand-700 text-white font-medium py-2 px-4 rounded-md text-sm disabled:opacity-50">
              {salvando ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
