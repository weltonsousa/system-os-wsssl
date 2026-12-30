"use client";

// Formulário de cadastro e edição de produto.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAlert } from "@/components/ui/AlertContext";
import { buttonVariants } from "@/components/ui/Button";
import { lerValor, nomePessoa, valorParaCampo } from "@/components/financeiro/estilos";
import type { Fornecedor, Produto } from "@/types";

export const campoProduto =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 outline-none transition";

function Campo({ rotulo, ajuda, children }: { rotulo: string; ajuda?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{rotulo}</span>
      {children}
      {ajuda && <span className="mt-1 block text-xs text-slate-500">{ajuda}</span>}
    </label>
  );
}

export default function ProdutoForm({ produto }: { produto?: Produto }) {
  const router = useRouter();
  const { showSuccess, showError } = useAlert();
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [f, setF] = useState({
    nome: produto?.nome ?? "",
    codigo: produto?.codigo ?? "",
    categoria: produto?.categoria ?? "",
    unidade: produto?.unidade ?? "UN",
    descricao: produto?.descricao ?? "",
    preco_custo: valorParaCampo(produto?.preco_custo ?? null),
    preco_venda: valorParaCampo(produto?.preco_venda ?? null),
    estoque_minimo: String(produto?.estoque_minimo ?? 0),
    estoque_inicial: "0",
    id_fornecedor: produto?.id_fornecedor ?? "",
    ativo: produto?.ativo ?? true,
  });
  const muda = (campo: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((v) => ({ ...v, [campo]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));

  useEffect(() => {
    fetch("/api/fornecedores?limit=100")
      .then((r) => r.json())
      .then((j) => setFornecedores(j.data ?? []))
      .catch(() => setFornecedores([]));
  }, []);

  const custo = f.preco_custo.trim() ? lerValor(f.preco_custo) : 0;
  const venda = f.preco_venda.trim() ? lerValor(f.preco_venda) : 0;
  const margem = custo > 0 && venda > 0 ? ((venda - custo) / venda) * 100 : null;

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.nome.trim()) return showError("Informe o nome do produto.");
    if (!(custo >= 0) || !(venda >= 0)) return showError("Confira o custo e o preço de venda.");
    setSalvando(true);
    const corpo = {
      nome: f.nome,
      codigo: f.codigo,
      categoria: f.categoria,
      unidade: f.unidade || "UN",
      descricao: f.descricao,
      preco_custo: custo,
      preco_venda: venda,
      estoque_minimo: Math.max(0, parseInt(f.estoque_minimo || "0", 10) || 0),
      id_fornecedor: f.id_fornecedor || null,
      ativo: f.ativo,
      ...(produto ? {} : { estoque_inicial: Math.max(0, parseInt(f.estoque_inicial || "0", 10) || 0) }),
    };
    try {
      const r = await fetch(produto ? `/api/produtos/${produto.id_produto}` : "/api/produtos", {
        method: produto ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Não consegui salvar o produto.");
      showSuccess(produto ? "Produto atualizado." : "Produto cadastrado.");
      router.push(`/produtos/${j.id_produto}`);
      router.refresh();
    } catch (erro) {
      showError(erro instanceof Error ? erro.message : "Não consegui salvar o produto.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={salvar} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Campo rotulo="Nome *">
            <input className={campoProduto} value={f.nome} onChange={muda("nome")} placeholder="Ex.: SSD 1TB NVMe" required />
          </Campo>
        </div>
        <Campo rotulo="Código" ajuda="Opcional. Código interno ou do fabricante.">
          <input className={campoProduto} value={f.codigo} onChange={muda("codigo")} />
        </Campo>
        <Campo rotulo="Categoria" ajuda="Ex.: Armazenamento, Periféricos, Cabos.">
          <input className={campoProduto} value={f.categoria} onChange={muda("categoria")} />
        </Campo>
        <Campo rotulo="Custo (R$)">
          <input className={campoProduto} inputMode="decimal" value={f.preco_custo} onChange={muda("preco_custo")} placeholder="0,00" />
        </Campo>
        <Campo rotulo="Preço de venda (R$)" ajuda={margem !== null ? `Margem de ${margem.toFixed(0)}% sobre o preço de venda.` : undefined}>
          <input className={campoProduto} inputMode="decimal" value={f.preco_venda} onChange={muda("preco_venda")} placeholder="0,00" />
        </Campo>
        <Campo rotulo="Unidade" ajuda="UN, CX, M...">
          <input className={campoProduto} value={f.unidade} onChange={muda("unidade")} maxLength={10} />
        </Campo>
        <Campo rotulo="Estoque mínimo" ajuda="Avisa no painel quando chegar nessa quantidade. Deixe 0 para não avisar.">
          <input className={campoProduto} type="number" min={0} step={1} value={f.estoque_minimo} onChange={muda("estoque_minimo")} />
        </Campo>
        {!produto && (
          <Campo rotulo="Quantidade em estoque hoje" ajuda="Entra como ajuste inicial. Depois, use Entrada de estoque.">
            <input className={campoProduto} type="number" min={0} step={1} value={f.estoque_inicial} onChange={muda("estoque_inicial")} />
          </Campo>
        )}
        <Campo rotulo="Fornecedor principal">
          <select className={campoProduto} value={f.id_fornecedor} onChange={muda("id_fornecedor")}>
            <option value="">Nenhum</option>
            {fornecedores.map((x) => (
              <option key={x.id_fornecedor} value={x.id_fornecedor}>
                {nomePessoa(x)}
              </option>
            ))}
          </select>
        </Campo>
        <div className="sm:col-span-2">
          <Campo rotulo="Descrição">
            <textarea className={`${campoProduto} h-24 py-2`} value={f.descricao} onChange={muda("descricao")} />
          </Campo>
        </div>
        {produto && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={f.ativo} onChange={muda("ativo")} className="h-4 w-4 rounded border-slate-300" />
            Produto ativo (aparece para escolher na OS)
          </label>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <button type="button" onClick={() => router.back()} className={buttonVariants("outline", "md")}>
          Cancelar
        </button>
        <button type="submit" disabled={salvando} className={buttonVariants("primary", "md")}>
          {salvando ? "Salvando..." : produto ? "Salvar alterações" : "Cadastrar produto"}
        </button>
      </div>
    </form>
  );
}
