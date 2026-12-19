import { CATEGORIAS } from '../types'
import type { Ativo, Categoria, MetaAnual, Movimentacao, Status } from '../types'
import { formatarMes } from './format'

export interface Mes {
  /** aaaa-mm */
  chave: string
  /** Curto, para o eixo; janeiro leva o ano. */
  rotulo: string
  /** Por extenso, com o ano. */
  nome: string
}

const NOMES_MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const DIA_MS = 86_400_000

const soma = (valores: number[]) => valores.reduce((total, v) => total + v, 0)
const centavos = (v: number) => Math.round(v * 100) / 100

/** Data local em aaaa-mm-dd (toISOString usaria UTC e viraria o dia às 21h no Brasil). */
export function isoLocal(d: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
}

/** `quantidade` meses seguidos; com `deslocamento` 0, o último é o mês atual. */
export function listarMeses(quantidade: number, hoje: Date, deslocamento = 0): Mes[] {
  return Array.from({ length: quantidade }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - quantidade + 1 + i + deslocamento, 1)
    const chave = isoLocal(d).slice(0, 7)
    const rotulo = NOMES_MESES[d.getMonth()] + (d.getMonth() === 0 ? `/${chave.slice(2, 4)}` : '')
    return { chave, rotulo, nome: formatarMes(chave) }
  })
}

/** Da primeira compra até hoje, com no mínimo 6 e no máximo `maximo` meses. */
export function mesesDaCarteira(ativos: Ativo[], hoje: Date, maximo: number): Mes[] {
  const primeira = ativos.reduce((menor, a) => (a.dataCompra < menor ? a.dataCompra : menor), isoLocal(hoje))
  const [ano, mes] = primeira.split('-').map(Number)
  const total = (hoje.getFullYear() - ano) * 12 + hoje.getMonth() + 2 - mes
  return listarMeses(Math.min(Math.max(total, 6), maximo), hoje)
}

// Limites do mês para comparação de texto; "-31" serve para qualquer mês.
const inicioMes = (m: Mes) => `${m.chave}-01`
const fimMes = (m: Mes) => `${m.chave}-31`

export const patrimonioTotal = (ativos: Ativo[]) => soma(ativos.map((a) => a.valorAtual))
export const totalInvestido = (ativos: Ativo[]) => soma(ativos.map((a) => a.valorInvestido))
export const rendimentoTotal = (ativos: Ativo[]) => patrimonioTotal(ativos) - totalInvestido(ativos)

export const rentabilidade = (a: Pick<Ativo, 'valorAtual' | 'valorInvestido'>) =>
  a.valorInvestido > 0 ? (a.valorAtual - a.valorInvestido) / a.valorInvestido : 0

export function statusDe(rent: number): Status {
  if (rent > 0.01) return 'Em alta'
  if (rent < -0.01) return 'Em queda'
  return 'Estável'
}

export const progressoMetaAtivo = (a: Ativo) => (a.metaValor ? Math.min(a.valorAtual / a.metaValor, 1) : undefined)

/** Meta de um ano. Sem meta própria, vale o valor da mais recente antes dele. Zero: ainda não definida. */
export function metaDoAno(metas: MetaAnual[], ano: number): MetaAnual {
  const anteriores = metas.filter((m) => m.ano <= ano).sort((a, b) => b.ano - a.ano)
  return { valorAlvo: anteriores[0]?.valorAlvo ?? 0, ano }
}

export const progressoMetaAnual = (patrimonio: number, meta: MetaAnual) =>
  meta.valorAlvo > 0 ? patrimonio / meta.valorAlvo : 0

export function fracaoDoAno(ano: number, hoje: Date): number {
  if (hoje.getFullYear() !== ano) return hoje.getFullYear() > ano ? 1 : 0
  const inicio = new Date(ano, 0, 1).getTime()
  return (hoje.getTime() - inicio) / (new Date(ano + 1, 0, 1).getTime() - inicio)
}

export const ritmoMeta = (progresso: number, ano: number, hoje: Date): 'No ritmo' | 'Atrasado' =>
  progresso >= fracaoDoAno(ano, hoje) ? 'No ritmo' : 'Atrasado'

const efeito = (m: Movimentacao) => (m.tipo === 'resgate' ? -m.valor : m.valor)
const somaTipo = (movs: Movimentacao[], tipo: Movimentacao['tipo']) =>
  soma(movs.filter((m) => m.tipo === tipo).map((m) => m.valor))

/** Novos valores do ativo. O resgate reduz o investido na mesma proporção, mantendo a rentabilidade. */
export function aplicarMovimentacao(a: Ativo, m: Pick<Movimentacao, 'tipo' | 'valor'>): Ativo {
  if (m.tipo === 'rendimento') return { ...a, valorAtual: centavos(a.valorAtual + m.valor) }
  if (m.tipo === 'aporte') {
    return {
      ...a,
      valorInvestido: centavos(a.valorInvestido + m.valor),
      valorAtual: centavos(a.valorAtual + m.valor),
    }
  }
  const restante = a.valorAtual > 0 ? 1 - m.valor / a.valorAtual : 0
  return {
    ...a,
    valorInvestido: centavos(a.valorInvestido * restante),
    valorAtual: centavos(a.valorAtual - m.valor),
  }
}

/** Valor do ativo ao fim do dia `data`, desfazendo as movimentações posteriores. */
export function valorEm(a: Ativo, movs: Movimentacao[], data: string): number {
  if (data < a.dataCompra) return 0
  const depois = movs.filter((m) => m.ativoId === a.id && m.data > data)
  return Math.max(0, centavos(a.valorAtual - soma(depois.map(efeito))))
}

export const evolucaoPatrimonio = (ativos: Ativo[], movs: Movimentacao[], meses: Mes[]) =>
  meses.map((mes) => ({
    rotulo: mes.rotulo,
    nome: mes.nome,
    valor: soma(ativos.map((a) => valorEm(a, movs, fimMes(mes)))),
  }))

export function evolucaoAtivo(a: Ativo, movs: Movimentacao[], meses: Mes[]) {
  const desdeCompra = meses.filter((m) => fimMes(m) >= a.dataCompra)
  const pontos = evolucaoPatrimonio([a], movs, desdeCompra)
  // Uma área precisa de dois pontos: o ativo comprado neste mês parte do valor investido.
  return pontos.length === 1 ? [{ rotulo: 'compra', nome: 'Na compra', valor: a.valorInvestido }, ...pontos] : pontos
}

export const evolucaoMensal = (movs: Movimentacao[], meses: Mes[]) =>
  meses.map((mes) => {
    const doMes = movs.filter((m) => m.data.startsWith(mes.chave))
    return {
      rotulo: mes.rotulo,
      nome: mes.nome,
      aporte: somaTipo(doMes, 'aporte'),
      resgate: somaTipo(doMes, 'resgate'),
      rendimento: somaTipo(doMes, 'rendimento'),
    }
  })

/** Rendimentos do período ÷ (saldo inicial + aportes do período). Datas inclusivas. */
export function rentabilidadePeriodo(ativos: Ativo[], movs: Movimentacao[], inicio: string, fim: string): number {
  const doPeriodo = movs.filter((m) => m.data >= inicio && m.data <= fim)
  const rendimento = somaTipo(doPeriodo, 'rendimento')
  const saldoFinal = soma(ativos.map((a) => valorEm(a, movs, fim)))
  const base = saldoFinal - rendimento + somaTipo(doPeriodo, 'resgate')
  return base > 0 ? rendimento / base : 0
}

export const rentabilidadeMensal = (ativos: Ativo[], movs: Movimentacao[], meses: Mes[]) =>
  meses.map((m) => rentabilidadePeriodo(ativos, movs, inicioMes(m), fimMes(m)))

/** CDI proporcional aos dias corridos, em fração. `cdiAnual` em % (11 = 11% ao ano). */
export const cdiProporcional = (cdiAnual: number, dias: number) => (1 + cdiAnual / 100) ** (dias / 365) - 1

/** Compara a carteira com o CDI desde o início de `meses` (ou desde a primeira compra, se for depois). */
export function compararCdi(ativos: Ativo[], movs: Movimentacao[], meses: Mes[], cdiAnual: number, hoje: Date) {
  const fim = isoLocal(hoje)
  const primeiraCompra = ativos.map((a) => a.dataCompra).sort()[0] ?? fim
  const inicio = primeiraCompra > inicioMes(meses[0]) ? primeiraCompra : inicioMes(meses[0])
  const dias = Math.round((Date.parse(fim) - Date.parse(inicio)) / DIA_MS) + 1
  const carteira = rentabilidadePeriodo(ativos, movs, inicio, fim)
  const cdi = cdiProporcional(cdiAnual, dias)
  return { carteira, cdi, diferenca: carteira - cdi }
}

/** Rendimento mês a mês supondo que o patrimônio renda exatamente o CDI. */
export function projetarCdi(patrimonio: number, cdiAnual: number, meses: Mes[]) {
  let saldo = patrimonio
  return meses.map((mes) => {
    const [ano, m] = mes.chave.split('-').map(Number)
    const pct = cdiProporcional(cdiAnual, new Date(ano, m, 0).getDate())
    const valor = saldo * pct
    saldo += valor
    return { rotulo: mes.rotulo, nome: mes.nome, pct, valor }
  })
}

export function distribuicao(ativos: Ativo[]): { categoria: Categoria; valor: number; pct: number }[] {
  const total = patrimonioTotal(ativos)
  return CATEGORIAS.map((categoria) => {
    const valor = patrimonioTotal(ativos.filter((a) => a.categoria === categoria))
    return { categoria, valor, pct: total > 0 ? valor / total : 0 }
  }).filter((c) => c.valor > 0)
}

export const ultimaMovimentacao = (a: Ativo, movs: Movimentacao[]) =>
  movs.reduce((ultima, m) => (m.ativoId === a.id && m.data > ultima ? m.data : ultima), a.dataCompra)
