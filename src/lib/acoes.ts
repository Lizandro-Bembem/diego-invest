import type { Ativo, Dados, Lancamento, MetaAnual, Movimentacao, Salario } from '../types'
import { comparar, formatos, novoId, registrar } from './auditoria'
import { aplicarMovimentacao } from './calc'
import { salarioAtual } from './financas'
import { NOMES_TIPO, formatarData, formatarMoeda } from './format'

const { texto, moeda, data, simNao } = formatos

export function adicionarAtivo(d: Dados, novo: Omit<Ativo, 'id'>): Dados {
  const ativo = { ...novo, id: novoId() }
  const compra: Movimentacao = {
    id: novoId(),
    ativoId: ativo.id,
    tipo: 'aporte',
    valor: ativo.valorInvestido,
    data: ativo.dataCompra,
  }
  return registrar(
    { ...d, ativos: [...d.ativos, ativo], movimentacoes: [...d.movimentacoes, compra] },
    { acao: 'Criação', item: 'Investimento', descricao: `${ativo.nome}: ${formatarMoeda(ativo.valorInvestido)} investidos` },
  )
}

/** `quantidade` é o total de cotas depois da operação, se o ativo acompanhar quantidade. */
export function registrarMovimentacao(d: Dados, nova: Omit<Movimentacao, 'id'>, quantidade?: number): Dados {
  const antigo = d.ativos.find((a) => a.id === nova.ativoId)
  if (!antigo) return d
  const atual = { ...aplicarMovimentacao(antigo, nova), quantidade: quantidade ?? antigo.quantidade }
  return registrar(
    {
      ...d,
      ativos: d.ativos.map((a) => (a === antigo ? atual : a)),
      movimentacoes: [...d.movimentacoes, { ...nova, id: novoId() }],
    },
    {
      acao: 'Criação',
      item: 'Movimentação',
      descricao: `${NOMES_TIPO[nova.tipo]} de ${formatarMoeda(nova.valor)} em ${antigo.nome}`,
      mudancas: comparar<Ativo>(antigo, atual, { quantidade: ['Quantidade', texto], valorInvestido: ['Valor investido', moeda], valorAtual: ['Valor atual', moeda] }),
    },
  )
}

/** Aporte criado junto com o ativo, se houver. */
export const aporteInicial = (a: Ativo, movs: Movimentacao[]) =>
  movs.find((m) => m.ativoId === a.id && m.tipo === 'aporte' && m.data === a.dataCompra)

/** Mudança no rendimento vira movimentação de hoje, para o histórico e os gráficos continuarem corretos. */
export function editarAtivo(d: Dados, novo: Ativo, hoje: string): Dados {
  const antigo = d.ativos.find((a) => a.id === novo.id)
  if (!antigo) return d
  const mudancas = comparar(antigo, novo, {
    nome: ['Nome', texto],
    ticker: ['Ticker', texto],
    categoria: ['Categoria', texto],
    quantidade: ['Quantidade', texto],
    valorInvestido: ['Valor investido', moeda],
    valorAtual: ['Valor atual', moeda],
    dataCompra: ['Data da compra', data],
    metaValor: ['Meta', moeda],
    observacao: ['Observação', texto],
  })
  if (mudancas.length === 0) return d
  const inicial = aporteInicial(antigo, d.movimentacoes)
  const valorInicial = (inicial?.valor ?? 0) + novo.valorInvestido - antigo.valorInvestido
  const movimentacoes = d.movimentacoes.map((m) =>
    m === inicial ? { ...m, data: novo.dataCompra, valor: valorInicial > 0 ? valorInicial : m.valor } : m,
  )
  const ganho = (a: Ativo) => a.valorAtual - a.valorInvestido
  const diferenca = Math.round((ganho(novo) - ganho(antigo)) * 100) / 100
  if (diferenca !== 0) {
    movimentacoes.push({ id: novoId(), ativoId: novo.id, tipo: 'rendimento', valor: diferenca, data: hoje })
  }
  return registrar(
    { ...d, ativos: d.ativos.map((a) => (a.id === novo.id ? novo : a)), movimentacoes },
    { acao: 'Edição', item: 'Investimento', descricao: novo.nome, mudancas },
  )
}

export function excluirAtivo(d: Dados, id: string): Dados {
  const ativo = d.ativos.find((a) => a.id === id)
  if (!ativo) return d
  return registrar(
    { ...d, ativos: d.ativos.filter((a) => a.id !== id), movimentacoes: d.movimentacoes.filter((m) => m.ativoId !== id) },
    { acao: 'Exclusão', item: 'Investimento', descricao: `${ativo.nome}: valia ${formatarMoeda(ativo.valorAtual)}` },
  )
}

const nomeTipo = (l: Pick<Lancamento, 'tipo'>) => (l.tipo === 'receita' ? 'Receita' : 'Despesa')
const descrever = (l: Omit<Lancamento, 'id'>) =>
  `${l.descricao || l.categoria}: ${formatarMoeda(l.valor)} em ${formatarData(l.data)}${l.recorrente ? ', todo mês' : ''}`

export function salvarLancamento(d: Dados, novo: Omit<Lancamento, 'id'>, id?: string): Dados {
  const antigo = d.lancamentos.find((l) => l.id === id)
  if (!antigo) {
    return registrar(
      { ...d, lancamentos: [...d.lancamentos, { ...novo, id: novoId() }] },
      { acao: 'Criação', item: nomeTipo(novo), descricao: descrever(novo) },
    )
  }
  const atual = { ...novo, id: antigo.id }
  const mudancas = comparar(antigo, atual, {
    valor: ['Valor', moeda],
    data: ['Data', data],
    categoria: ['Categoria', texto],
    descricao: ['Descrição', texto],
    recorrente: ['Recorrente', simNao],
    fim: ['Repete até', data],
  })
  if (mudancas.length === 0) return d
  return registrar(
    { ...d, lancamentos: d.lancamentos.map((l) => (l === antigo ? atual : l)) },
    { acao: 'Edição', item: nomeTipo(atual), descricao: atual.descricao || atual.categoria, mudancas },
  )
}

export function excluirLancamento(d: Dados, id: string): Dados {
  const antigo = d.lancamentos.find((l) => l.id === id)
  if (!antigo) return d
  return registrar(
    { ...d, lancamentos: d.lancamentos.filter((l) => l !== antigo) },
    { acao: 'Exclusão', item: nomeTipo(antigo), descricao: descrever(antigo) },
  )
}

/** "reajuste" mantém o salário anterior no histórico; "correcao" troca o atual. */
export type ModoSalario = 'correcao' | 'reajuste'

/** Mensagem de erro, ou undefined se a data de início for aceitável. */
export function validarInicioSalario(d: Dados, inicio: string, modo: ModoSalario): string | undefined {
  const atual = salarioAtual(d)
  const anterior = modo === 'reajuste' ? atual : atual && salarioAtual({ salarios: d.salarios.filter((s) => s !== atual) })
  if (anterior && inicio <= anterior.inicio) {
    return `A data deve ser depois de ${formatarData(anterior.inicio)}, início do salário anterior.`
  }
}

export function salvarSalario(d: Dados, novo: Omit<Salario, 'id'>, modo: ModoSalario): Dados {
  const atual = salarioAtual(d)
  const descricao = `${formatarMoeda(novo.valor)} ${novo.periodicidade}, desde ${formatarData(novo.inicio)}`
  if (!atual || modo === 'reajuste') {
    return registrar(
      { ...d, salarios: [...d.salarios, { ...novo, id: novoId() }] },
      {
        acao: atual ? 'Edição' : 'Criação',
        item: 'Salário',
        descricao,
        mudancas: atual && comparar<Omit<Salario, 'id'>>(atual, novo, { valor: ['Valor', moeda], periodicidade: ['Periodicidade', texto] }),
      },
    )
  }
  const mudancas = comparar<Omit<Salario, 'id'>>(atual, novo, {
    valor: ['Valor', moeda],
    periodicidade: ['Periodicidade', texto],
    inicio: ['Início', data],
    fim: ['Término', data],
  })
  if (mudancas.length === 0) return d
  return registrar(
    { ...d, salarios: d.salarios.map((s) => (s === atual ? { ...novo, id: atual.id } : s)) },
    { acao: 'Edição', item: 'Salário', descricao, mudancas },
  )
}

export const excluirSalario = (d: Dados): Dados =>
  registrar({ ...d, salarios: [] }, { acao: 'Exclusão', item: 'Salário', descricao: 'Salário e histórico de reajustes' })

export function salvarMeta(d: Dados, meta: MetaAnual): Dados {
  const mudancas = comparar(d.meta, meta, { valorAlvo: ['Valor', moeda], ano: ['Ano', texto] })
  if (mudancas.length === 0) return d
  return registrar({ ...d, meta }, { acao: 'Edição', item: 'Meta anual', descricao: `Meta de ${meta.ano}`, mudancas })
}

export const substituirPorBackup = (backup: Dados): Dados =>
  registrar(backup, { acao: 'Restauração', item: 'Backup', descricao: 'Informações substituídas pelas do backup' })

/** Acrescenta só o que falta. Em caso de repetição, vale o que já está no app, inclusive perfil e preferências. */
export function mesclarBackup(d: Dados, b: Dados): Dados {
  const faltam = <T extends { id: string }>(atuais: T[], outros: T[]) => {
    const ids = new Set(atuais.map((i) => i.id))
    return outros.filter((i) => !ids.has(i.id))
  }
  // As movimentações vêm só com os ativos novos: somá-las a um ativo existente deixaria o saldo dele errado.
  const ativos = faltam(d.ativos, b.ativos)
  const idsNovos = new Set(ativos.map((a) => a.id))
  const movimentacoes = faltam(d.movimentacoes, b.movimentacoes.filter((m) => idsNovos.has(m.ativoId)))
  const lancamentos = faltam(d.lancamentos, b.lancamentos)
  const salarios = d.salarios.length > 0 ? d.salarios : b.salarios
  return registrar(
    {
      ...d,
      ativos: [...d.ativos, ...ativos],
      movimentacoes: [...d.movimentacoes, ...movimentacoes],
      lancamentos: [...d.lancamentos, ...lancamentos],
      salarios,
      meta: d.meta.valorAlvo > 0 ? d.meta : b.meta,
      auditoria: [...d.auditoria, ...faltam(d.auditoria, b.auditoria)].sort((x, y) => y.quando.localeCompare(x.quando)),
    },
    {
      acao: 'Restauração',
      item: 'Backup',
      descricao: `Mesclado: ${ativos.length} investimento(s) e ${lancamentos.length} lançamento(s) acrescentados`,
    },
  )
}
