import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

import Link from 'next/link';
import { resumoFinanceiro } from "@/lib/financeiro-resumo";
import { formatarMoeda } from "@/lib/financeiro";
import { formatarData } from "@/lib/datas";

export const dynamic = "force-dynamic";

async function ResumoFinanceiro() {
  let resumo: Awaited<ReturnType<typeof resumoFinanceiro>>;
  try {
    resumo = await resumoFinanceiro();
  } catch (error) {
    console.error("Erro ao montar o resumo financeiro do painel:", error);
    return null;
  }
  const itens = [...resumo.atrasados.itens, ...resumo.proximos7Dias.itens].slice(0, 8);
  return (
    <div className="mb-10 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-slate-800">Financeiro</h2>
        <Link href="/financeiro" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">Ver lançamentos &rarr;</Link>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <p className="text-xs text-slate-500">Atrasado a pagar</p>
          <p className="text-xl font-semibold text-rose-600">{formatarMoeda(resumo.atrasados.pagar)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <p className="text-xs text-slate-500">A pagar nos próximos 7 dias</p>
          <p className="text-xl font-semibold text-slate-800">{formatarMoeda(resumo.proximos7Dias.pagar)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <p className="text-xs text-slate-500">A receber: atrasado / próximos 7 dias</p>
          <p className="text-xl font-semibold text-slate-800">{formatarMoeda(resumo.atrasados.receber)} / {formatarMoeda(resumo.proximos7Dias.receber)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <p className="text-xs text-slate-500">No mês: recebido / pago</p>
          <p className="text-xl font-semibold"><span className="text-emerald-600">{formatarMoeda(resumo.mesAtual.recebido)}</span> / <span className="text-rose-600">{formatarMoeda(resumo.mesAtual.pago)}</span></p>
        </div>
      </div>
      {itens.length > 0 && (
        <ul className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 text-sm shadow-sm">
          {itens.map((l) => (
            <li key={l.id_lancamento} className="px-4 py-2 flex items-center justify-between gap-2">
              <span className="text-slate-800">
                <span className={`mr-2 inline-block w-2 h-2 rounded-full ${l.tipo === "PAGAR" ? "bg-rose-500" : "bg-emerald-500"}`} />
                {l.descricao}
              </span>
              <span className={`whitespace-nowrap ${l.situacao === "ATRASADO" ? "text-rose-600 font-medium" : "text-slate-600"}`}>
                {l.situacao === "ATRASADO" ? "venceu" : "vence"} {formatarData(l.data_vencimento)} · {formatarMoeda(l.valor)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function PainelPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold text-center mb-12">Bem-vindo ao Sistema de Gerenciamento WS Service Solutions</h1>

      <ResumoFinanceiro />

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white shadow-lg rounded-lg p-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">Gerenciar Clientes</h2>
          <p className="text-gray-600 mb-4">Cadastre novos clientes, visualize e edite informações existentes, e mantenha um registro completo de seus contatos.</p>
          <Link href="/clientes" className="inline-block bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
            Acessar Clientes
          </Link>
        </div>

        <div className="bg-white shadow-lg rounded-lg p-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">Gerenciar Serviços</h2>
          <p className="text-gray-600 mb-4">Registre novas ordens de serviço, acompanhe o status de cada uma, adicione detalhes de equipamentos e soluções aplicadas.</p>
          <Link href="/servicos" className="inline-block bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
            Acessar Serviços
          </Link>
        </div>

        <div className="bg-white shadow-lg rounded-lg p-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">Relatórios</h2>
          <p className="text-gray-600 mb-4">Gere relatórios detalhados sobre os serviços prestados, status, faturamento e outras métricas importantes para o seu negócio.</p>
          <Link href="/relatorios" className="inline-block bg-purple-500 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded">
            Ver Relatórios
          </Link>
        </div>

        <div className="bg-white shadow-lg rounded-lg p-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">Financeiro</h2>
          <p className="text-gray-600 mb-4">Lance as contas a pagar e a receber da empresa, dê baixa nos pagamentos e acompanhe o fluxo de caixa do mês.</p>
          <Link href="/financeiro" className="inline-block bg-rose-500 hover:bg-rose-700 text-white font-bold py-2 px-4 rounded">
            Abrir Financeiro
          </Link>
        </div>
      </div>

      <div className="mt-12 p-6 bg-gray-100 rounded-lg">
        <h3 className="text-xl font-semibold mb-3 text-gray-700">Sobre este Sistema</h3>
        <p className="text-gray-600">
          Este sistema foi desenvolvido por WS Service Solutions | Gerenciar de forma eficiente seus serviços de informática, desde o cadastro inicial do cliente e do serviço até o acompanhamento do status e a geração de relatórios. Utilize as opções acima para navegar pelas principais seções.
        </p>
      </div>
    </div>
  );
}

