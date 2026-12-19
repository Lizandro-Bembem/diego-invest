import type { Periodicidade, TipoMovimentacao } from '../types'

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const opcoesPct = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 } as const
const percentual = new Intl.NumberFormat('pt-BR', opcoesPct)
const percentualComSinal = new Intl.NumberFormat('pt-BR', { ...opcoesPct, signDisplay: 'exceptZero' })
const nomeMes = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

export const formatarMoeda = (v: number, oculto = false) => (oculto ? 'R$ ••••' : moeda.format(v))
export const formatarDecimal = (v: number) => decimal.format(v)
/** Recebe fração: 0,05 vira "5,0%". */
export const formatarPct = (v: number) => percentual.format(v)
export const formatarPctSinal = (v: number) => percentualComSinal.format(v)
export const formatarData = (iso: string) => iso.split('-').reverse().join('/')

export function formatarMes(chave: string) {
  const [ano, mes] = chave.split('-').map(Number)
  return nomeMes.format(new Date(ano, mes - 1, 1))
}

export function saudacao(hora: number) {
  if (hora >= 5 && hora < 12) return 'Bom dia'
  if (hora >= 12 && hora < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/)
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return ((partes[0][0] ?? '') + ultima).toUpperCase()
}

export const NOMES_TIPO: Record<TipoMovimentacao, string> = {
  aporte: 'Aporte',
  resgate: 'Resgate',
  rendimento: 'Rendimento',
}

export const NOMES_PERIODICIDADE: Record<Periodicidade, string> = {
  mensal: 'Mensal',
  quinzenal: 'Quinzenal (a cada 15 dias)',
  semanal: 'Semanal',
}

const momento = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
/** Aceita ms ou texto ISO; mostra data e hora locais. */
export const formatarMomento = (v: number | string) => momento.format(new Date(v))

/** "0,015" ou "100"; undefined se não for um número maior que zero. */
export function lerQuantidade(texto: string): number | undefined {
  const n = Number(texto.trim().replace(',', '.'))
  return n > 0 && Number.isFinite(n) ? n : undefined
}
export const formatarQuantidade = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 8, useGrouping: false })

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
/** Para eixos: 1500 vira "1,5 mil". */
export const formatarCompacto = (v: number) => compacto.format(v)
