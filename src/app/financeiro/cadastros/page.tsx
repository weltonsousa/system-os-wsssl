"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { useAlert } from "@/components/ui/AlertContext";
import { inputClass, lerValor, valorParaCampo } from "@/components/financeiro/estilos";
import { diaDoInstante, diaParaISO } from "@/lib/datas";
import { formatarMoeda, LABEL_TIPO_CONTA, TIPOS_CONTA } from "@/lib/financeiro";
import type { CategoriaFinanceira, ContaFinanceira, TipoContaFinanceira, TipoLancamento } from "@/types";

async function enviar(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Não foi possível salvar.");
  return json;
}

function ListaCategorias({ tipo, categorias, recarregar }: { tipo: TipoLancamento; categorias: CategoriaFinanceira[]; recarregar: () => void }) {
  const { showError, showSuccess } = useAlert();
  const [nova, setNova] = useState("");
  const [editando, setEditando] = useState<string | null>(null);
  const [nome, setNome] = useState("");

  const criar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nova.trim()) return;
    try {
      await enviar("/api/financeiro/categorias", "POST", { nome: nova.trim(), tipo });
      setNova("");
      recarregar();
    } catch (err) {
      showError((err as Error).message);
    }
  };

  const salvarNome = async (c: CategoriaFinanceira) => {
    try {
      await enviar(`/api/financeiro/categorias/${c.id_categoria}`, "PUT", { nome: nome.trim() });
      setEditando(null);
      recarregar();
    } catch (err) {
      showError((err as Error).message);
    }
  };

  const alternar = async (c: CategoriaFinanceira) => {
    try {
      if (c.ativo) {
        if (!window.confirm(`Remover a categoria "${c.nome}"? Se ela já tem lançamentos, só fica desativada.`)) return;
        const r = await enviar(`/api/financeiro/categorias/${c.id_categoria}`, "DELETE");
        showSuccess(r.desativada ? "Categoria desativada. Os lançamentos dela continuam." : "Categoria removida.");
      } else {
        await enviar(`/api/financeiro/categorias/${c.id_categoria}`, "PUT", { ativo: true });
      }
      recarregar();
    } catch (err) {
      showError((err as Error).message);
    }
  };

  return (
    <Card>
      <h2 className={`text-lg font-semibold mb-3 ${tipo === "PAGAR" ? "text-rose-700" : "text-emerald-700"}`}>
        {tipo === "PAGAR" ? "Categorias de despesa" : "Categorias de receita"}
      </h2>
      <ul className="divide-y divide-slate-100 text-sm">
        {categorias.map((c) => (
          <li key={c.id_categoria} className="py-2 flex items-center justify-between gap-2">
            {editando === c.id_categoria ? (
              <input className="border border-slate-300 rounded-md p-1.5 flex-1 text-slate-900" value={nome} onChange={(e) => setNome(e.target.value)} onKeyDown={(e) => e.key === "Enter" && salvarNome(c)} autoFocus />
            ) : (
              <span className={c.ativo ? "text-slate-800" : "text-slate-400 line-through"}>
                {c.nome} {c._count?.lancamentos ? <span className="text-xs text-slate-500">({c._count.lancamentos})</span> : null}
              </span>
            )}
            <span className="space-x-3 whitespace-nowrap">
              {editando === c.id_categoria ? (
                <>
                  <button onClick={() => salvarNome(c)} className="text-indigo-600">Salvar</button>
                  <button onClick={() => setEditando(null)} className="text-slate-500">Voltar</button>
                </>
              ) : (
                <>
                  {c.ativo && <button onClick={() => { setEditando(c.id_categoria); setNome(c.nome); }} className="text-indigo-600">Renomear</button>}
                  <button onClick={() => alternar(c)} className={c.ativo ? "text-rose-600" : "text-emerald-700"}>{c.ativo ? "Remover" : "Reativar"}</button>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      <form onSubmit={criar} className="mt-3 flex gap-2">
        <input className="border border-slate-300 rounded-md p-2 flex-1 text-sm text-slate-900" placeholder="Nova categoria" value={nova} onChange={(e) => setNova(e.target.value)} />
        <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md text-sm">Adicionar</button>
      </form>
    </Card>
  );
}

function ListaContas({ contas, recarregar }: { contas: ContaFinanceira[]; recarregar: () => void }) {
  const { showError, showSuccess } = useAlert();
  const vazio = { id_conta: "", nome: "", tipo: "BANCO" as TipoContaFinanceira, saldo: "", data: "" };
  const [form, setForm] = useState(vazio);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    const saldo = form.saldo ? lerValor(form.saldo) : 0;
    if (Number.isNaN(saldo)) return showError("Saldo inicial inválido.");
    const corpo = { nome: form.nome.trim(), tipo: form.tipo, saldo_inicial: saldo, data_saldo_inicial: diaParaISO(form.data) };
    try {
      if (form.id_conta) await enviar(`/api/financeiro/contas/${form.id_conta}`, "PUT", corpo);
      else await enviar("/api/financeiro/contas", "POST", corpo);
      setForm(vazio);
      recarregar();
    } catch (err) {
      showError((err as Error).message);
    }
  };

  const alternar = async (c: ContaFinanceira) => {
    try {
      if (c.ativo) {
        if (!window.confirm(`Remover a conta "${c.nome}"? Se ela já tem lançamentos, só fica desativada.`)) return;
        const r = await enviar(`/api/financeiro/contas/${c.id_conta}`, "DELETE");
        showSuccess(r.desativada ? "Conta desativada. Os lançamentos dela continuam." : "Conta removida.");
      } else {
        await enviar(`/api/financeiro/contas/${c.id_conta}`, "PUT", { ativo: true });
      }
      recarregar();
    } catch (err) {
      showError((err as Error).message);
    }
  };

  return (
    <Card>
      <h2 className="text-lg font-semibold mb-1 text-slate-800">Contas (caixa, banco, cartão)</h2>
      <p className="text-xs text-slate-500 mb-3">O saldo inicial é o que havia na conta na data informada. Pagamentos anteriores a essa data não mexem no saldo.</p>
      {contas.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhuma conta cadastrada.</p>
      ) : (
        <ul className="divide-y divide-slate-100 text-sm">
          {contas.map((c) => (
            <li key={c.id_conta} className="py-2 flex items-center justify-between gap-2">
              <span className={c.ativo ? "text-slate-800" : "text-slate-400 line-through"}>
                {c.nome} <span className="text-xs text-slate-500">· {LABEL_TIPO_CONTA[c.tipo]} · saldo inicial {formatarMoeda(c.saldo_inicial)}{c.data_saldo_inicial ? ` em ${diaDoInstante(c.data_saldo_inicial).split("-").reverse().join("/")}` : ""}</span>
              </span>
              <span className="space-x-3 whitespace-nowrap">
                {c.ativo && <button onClick={() => setForm({ id_conta: c.id_conta, nome: c.nome, tipo: c.tipo, saldo: valorParaCampo(c.saldo_inicial), data: diaDoInstante(c.data_saldo_inicial) })} className="text-indigo-600">Editar</button>}
                <button onClick={() => alternar(c)} className={c.ativo ? "text-rose-600" : "text-emerald-700"}>{c.ativo ? "Remover" : "Reativar"}</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={salvar} className="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
        <input className={inputClass} placeholder="Nome (ex.: Banco Inter PJ)" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
        <select className={inputClass} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoContaFinanceira })}>
          {TIPOS_CONTA.map((t) => <option key={t} value={t}>{LABEL_TIPO_CONTA[t]}</option>)}
        </select>
        <input className={inputClass} inputMode="decimal" placeholder="Saldo inicial (R$)" value={form.saldo} onChange={(e) => setForm({ ...form, saldo: e.target.value })} />
        <input className={inputClass} type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} aria-label="Data do saldo inicial" />
        <div className="sm:col-span-2 flex justify-end gap-2">
          {form.id_conta && <button type="button" onClick={() => setForm(vazio)} className="border border-slate-300 text-slate-700 py-2 px-4 rounded-md">Voltar</button>}
          <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md">{form.id_conta ? "Salvar conta" : "Adicionar conta"}</button>
        </div>
      </form>
    </Card>
  );
}

export default function CadastrosFinanceiroPage() {
  const [categorias, setCategorias] = useState<CategoriaFinanceira[]>([]);
  const [contas, setContas] = useState<ContaFinanceira[]>([]);

  const recarregar = useCallback(() => {
    fetch("/api/financeiro/categorias?inativas=1").then((r) => r.json()).then((j) => setCategorias(j.data ?? []));
    fetch("/api/financeiro/contas?inativas=1").then((r) => r.json()).then((j) => setContas(j.data ?? []));
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  return (
    <div className="container mx-auto p-4 max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-800">Categorias e contas</h1>
        <Link href="/financeiro" className="border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2 px-4 rounded-md text-sm">Voltar ao financeiro</Link>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <ListaCategorias tipo="PAGAR" categorias={categorias.filter((c) => c.tipo === "PAGAR")} recarregar={recarregar} />
        <ListaCategorias tipo="RECEBER" categorias={categorias.filter((c) => c.tipo === "RECEBER")} recarregar={recarregar} />
      </div>
      <ListaContas contas={contas} recarregar={recarregar} />
    </div>
  );
}
