export const CATEGORIAS = ['Renda Fixa', 'Ações', 'FIIs', 'Cripto', 'Fundos'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export const TIPOS_MOVIMENTACAO = ['aporte', 'resgate', 'rendimento'] as const
export type TipoMovimentacao = (typeof TIPOS_MOVIMENTACAO)[number]

export const STATUS = ['Em alta', 'Estável', 'Em queda'] as const
export type Status = (typeof STATUS)[number]

/** Todas as datas são ISO locais (aaaa-mm-dd), comparáveis como texto. */
export interface Ativo {
  id: string
  nome: string
  ticker?: string
  categoria: Categoria
  valorInvestido: number
  valorAtual: number
  dataCompra: string
  metaValor?: number
  /** Cotas, ações ou moedas; permite calcular o valor pela cotação de mercado. */
  quantidade?: number
  observacao?: string
}

/** `valor` é sempre positivo, exceto em "rendimento", em que negativo significa perda. */
export interface Movimentacao {
  id: string
  ativoId: string
  tipo: TipoMovimentacao
  valor: number
  data: string
}

export interface MetaAnual {
  valorAlvo: number
  ano: number
}

export const PERIODICIDADES = ['mensal', 'quinzenal', 'semanal'] as const
export type Periodicidade = (typeof PERIODICIDADES)[number]

/** Serve para prever pagamentos. Cada item vale da data de início até a véspera do próximo. */
export interface Salario {
  id: string
  valor: number
  periodicidade: Periodicidade
  /** Data do primeiro pagamento com este valor. */
  inicio: string
  fim?: string
}

/** Pagamento de salário que realmente caiu. Só estes contam como receita. */
export interface Pagamento {
  id: string
  valor: number
  /** Data em que o dinheiro caiu. */
  data: string
  /** Data esperada que este pagamento quita; vazio para um pagamento extra. */
  previsto?: string
}

export const CATEGORIAS_RECEITA = ['Renda extra', 'Juros', 'Recebimentos', 'Presentes', 'Outras receitas'] as const
export const CATEGORIAS_DESPESA = [
  'Moradia', 'Alimentação', 'Transporte', 'Contas', 'Saúde', 'Educação', 'Lazer', 'Compras', 'Outras despesas',
] as const

export type TipoLancamento = 'receita' | 'despesa'

export interface Lancamento {
  id: string
  tipo: TipoLancamento
  valor: number
  data: string
  categoria: string
  descricao?: string
  /** Repete todo mês no mesmo dia, até `fim` se houver. */
  recorrente: boolean
  fim?: string
}

export const TEMAS = ['claro', 'escuro'] as const
export type Tema = (typeof TEMAS)[number]

export const TIPOS_LEMBRETE = ['economia', 'relatorios', 'despesas'] as const
export type TipoLembrete = (typeof TIPOS_LEMBRETE)[number]
export const FREQUENCIAS = ['diaria', 'semanal', 'mensal'] as const
export type Frequencia = (typeof FREQUENCIAS)[number]

export interface Lembrete {
  ativo: boolean
  frequencia: Frequencia
  /** HH:MM */
  hora: string
  /** 0 = domingo; usado na frequência semanal. */
  diaSemana: number
  /** 1 a 28; usado na frequência mensal. */
  diaMes: number
  /** Momento (ms) até o qual os horários já foram tratados; evita repetir avisos. */
  tratadoAte: number
  /** Avisado e ainda não dispensado dentro do app. */
  pendente: boolean
}

export interface Notificacoes {
  /** Já respondeu ao convite da primeira abertura. */
  convidado?: boolean
  ativas: boolean
  /** Mostrar também pelo navegador, além do sino do app. */
  navegador: boolean
  /** Momento (ms) em que a pausa termina. */
  pausadasAte?: number
  lembretes: Record<TipoLembrete, Lembrete>
}

export interface Config {
  nomeUsuario: string
  cdiAnual: number
  /** Chaves dos valores escondidos, um a um. */
  ocultos: string[]
  tema: Tema
  /** Imagem quadrada já reduzida, em data URL. */
  foto?: string
  notificacoes: Notificacoes
}

export interface RegistroAuditoria {
  id: string
  /** Data e hora em ISO (UTC). */
  quando: string
  acao: 'Criação' | 'Edição' | 'Exclusão' | 'Restauração'
  item: string
  descricao: string
  mudancas?: { campo: string; antes: string; depois: string }[]
}

export interface Dados {
  ativos: Ativo[]
  movimentacoes: Movimentacao[]
  salarios: Salario[]
  pagamentos: Pagamento[]
  lancamentos: Lancamento[]
  /** Uma por ano; o ano sem meta própria usa o valor da anterior. */
  metas: MetaAnual[]
  config: Config
  auditoria: RegistroAuditoria[]
}
