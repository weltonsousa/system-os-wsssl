export enum TipoPessoa {
  FISICA = "FISICA",
  JURIDICA = "JURIDICA",
}

export enum TipoFornecedor {
  TI = "TI",
  PECAS = "PECAS",
  SERVICO = "SERVICO",
  GERAL = "GERAL",
}

export interface Fornecedor {
  id_fornecedor?: string;
  tipo_pessoa: TipoPessoa;
  tipo_fornecedor: TipoFornecedor;
  nome_completo?: string | null;
  cpf?: string | null;
  razao_social?: string | null;
  nome_fantasia?: string | null;
  cnpj?: string | null;
  inscricao_estadual?: string | null;
  inscricao_municipal?: string | null;
  nome_contato_pj?: string | null;
  telefone_principal: string;
  telefone_secundario?: string | null;
  email: string;
  website?: string | null;
  cep?: string | null;
  rua?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado_uf?: string | null;
  produtos_servicos?: string | null;
  prazo_entrega?: string | null;
  condicoes_pagamento?: string | null;
  observacoes?: string | null;
  data_cadastro?: string;
  data_atualizacao?: string;
  ativo?: boolean;
}

export interface Cliente {
  id_cliente?: string;
  tipo_pessoa: TipoPessoa;
  nome_completo?: string | null;
  cpf?: string | null;
  razao_social?: string | null;
  nome_fantasia?: string | null;
  cnpj?: string | null;
  inscricao_estadual?: string | null;
  inscricao_municipal?: string | null;
  nome_contato_pj?: string | null;
  telefone_principal: string;
  telefone_secundario?: string | null;
  email: string;
  cep?: string | null;
  rua?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado_uf?: string | null;
  observacoes?: string | null;
  data_cadastro?: string; // ISOString
  data_atualizacao?: string; // ISOString
  ativo?: boolean;
}

export interface TipoServico {
  id_tipo_servico: string;
  nome_tipo_servico: string;
  descricao?: string | null;
}

export interface StatusServico {
  id_status_servico: string;
  nome_status: string;
  descricao?: string | null;
  ordem?: number | null;
  inicial?: boolean;
  final?: boolean;
}

export interface HistoricoServico {
  id_historico_servico: string;
  id_servico: string;
  id_status_anterior?: string | null;
  status_anterior?: { nome_status: string } | null;
  id_status_novo: string;
  status_novo: { nome_status: string };
  data_alteracao: string; // ISOString
  observacao?: string | null;
}

export interface Servico {
  id_servico?: string; // OS - Ordem de Serviço
  id_cliente: string;
  cliente?: Cliente; // Para exibição
  id_tipo_servico: string;
  tipo_servico?: TipoServico; // Para exibição
  descricao_problema: string;
  equipamento_descricao?: string | null;
  equipamento_marca?: string | null;
  equipamento_modelo?: string | null;
  equipamento_num_serie?: string | null;
  data_entrada?: string; // ISOString
  data_previsao_saida?: string | null; // ISOString
  data_efetiva_saida?: string | null; // ISOString
  data_cobranca?: string | null; // ISOString: quando a cobrança vence (agora ou data futura)
  data_referencia?: string; // ISOString: data usada no relatório de faturamento
  id_status_atual: string;
  status_atual?: StatusServico; // Para exibição
  valor_servico?: number | null;
  valor_pecas?: number | null;
  valor_mao_de_obra?: number | null;
  descricao_solucao?: string | null;
  observacoes_internas?: string | null;
  data_criacao?: string; // ISOString
  data_atualizacao?: string; // ISOString
  historico?: HistoricoServico[];
  recorrente?: boolean;
  id_servico_origem?: string | null;
  numero_recorrencia?: number | null;
  total_recorrencias?: number | null;
  servico_origem?: RecorrenciaServicoResumo | null;
  repeticoes?: RecorrenciaServicoResumo[];
}

export interface RecorrenciaServicoResumo {
  id_servico: string;
  data_entrada: string; // ISOString
  numero_recorrencia?: number | null;
  valor_servico?: number | null;
  status_atual?: { nome_status: string };
}

export interface PaginatedResponse<T> {
  data: T[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
}


// Financeiro (fase 3)
export type TipoLancamento = "PAGAR" | "RECEBER";
export type StatusLancamento = "ABERTO" | "PAGO" | "CANCELADO";
export type SituacaoLancamento = StatusLancamento | "ATRASADO";
export type TipoContaFinanceira = "CAIXA" | "BANCO" | "CARTAO" | "OUTRA";

export interface CategoriaFinanceira {
  id_categoria: string;
  nome: string;
  tipo: TipoLancamento;
  descricao?: string | null;
  ordem?: number | null;
  ativo: boolean;
  _count?: { lancamentos: number };
}

export interface ContaFinanceira {
  id_conta: string;
  nome: string;
  tipo: TipoContaFinanceira;
  saldo_inicial: number;
  data_saldo_inicial?: string | null;
  ativo: boolean;
  _count?: { lancamentos: number };
}

export interface Lancamento {
  id_lancamento: string;
  tipo: TipoLancamento;
  descricao: string;
  id_categoria: string;
  categoria?: { id_categoria: string; nome: string };
  id_conta?: string | null;
  conta?: { id_conta: string; nome: string } | null;
  valor: number;
  data_competencia: string;
  data_vencimento: string;
  data_pagamento?: string | null;
  valor_pago?: number | null;
  status: StatusLancamento;
  situacao: SituacaoLancamento;
  forma_pagamento?: string | null;
  id_cliente?: string | null;
  cliente?: { id_cliente: string; nome_completo?: string | null; razao_social?: string | null; nome_fantasia?: string | null } | null;
  id_fornecedor?: string | null;
  fornecedor?: { id_fornecedor: string; nome_completo?: string | null; razao_social?: string | null; nome_fantasia?: string | null } | null;
  id_servico?: string | null;
  parcela?: number | null;
  total_parcelas?: number | null;
  id_grupo?: string | null;
  recorrente: boolean;
  observacao?: string | null;
}

export interface TotaisLancamentos {
  pagar: { aberto: number; atrasado: number; pago: number; previsto: number };
  receber: { aberto: number; atrasado: number; pago: number; previsto: number };
  quantidade: number;
}

// Produtos e estoque (fase 4)
export type TipoMovimentoEstoque = "ENTRADA" | "SAIDA" | "AJUSTE" | "ESTORNO";

export interface Produto {
  id_produto: string;
  codigo?: string | null;
  nome: string;
  descricao?: string | null;
  categoria?: string | null;
  unidade: string;
  preco_custo: number;
  preco_venda: number;
  estoque_atual: number;
  estoque_minimo: number;
  id_fornecedor?: string | null;
  fornecedor?: { id_fornecedor: string; razao_social?: string | null; nome_fantasia?: string | null; nome_completo?: string | null } | null;
  ativo: boolean;
  data_criacao?: string;
  data_atualizacao?: string;
}

export interface MovimentoEstoque {
  id_movimento: string;
  id_produto: string;
  tipo: TipoMovimentoEstoque;
  quantidade: number;
  saldo_apos: number;
  custo_unitario?: number | null;
  observacao?: string | null;
  data_movimento: string;
  fornecedor?: { razao_social?: string | null; nome_fantasia?: string | null; nome_completo?: string | null } | null;
  servico?: {
    id_servico: string;
    cliente?: { nome_completo?: string | null; razao_social?: string | null; nome_fantasia?: string | null } | null;
  } | null;
}

export interface ItemServico {
  id_item: string;
  id_servico: string;
  id_produto: string;
  quantidade: number;
  preco_unitario: number;
  custo_unitario: number;
  data_criacao: string;
  produto?: { id_produto: string; nome: string; codigo?: string | null; unidade: string; estoque_atual: number } | null;
}
