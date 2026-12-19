import type { Dados, Periodicidade, TipoLancamento } from '../types'
import { isoLocal } from './calc'

const DIA_MS = 86_400_000

export const deIso = (iso: string) => {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d)
}
export const somarDias = (iso: string, dias: number) => {
  const d = deIso(iso)
  return isoLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias))
}
const diasEntre = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / DIA_MS)
const centavos = (v: number) => Math.round(v * 100) / 100
const menor = (a: string, b: string) => (a < b ? a : b)

/** Datas de um pagamento repetido dentro de [de, ate]. No mensal, dia 31 vira o último dia dos meses curtos. */
export function datasRecorrentes(inicio: string, periodicidade: Periodicidade, de: string, ate: string): string[] {
  const datas: string[] = []
  const base = deIso(inicio)
  const desde = de > inicio ? de : inicio
  if (periodicidade === 'mensal') {
    const alvo = deIso(desde)
    let k = (alvo.getFullYear() - base.getFullYear()) * 12 + alvo.getMonth() - base.getMonth()
    for (; ; k++) {
      const ultimoDia = new Date(base.getFullYear(), base.getMonth() + k + 1, 0).getDate()
      const data = isoLocal(new Date(base.getFullYear(), base.getMonth() + k, Math.min(base.getDate(), ultimoDia)))
      if (data > ate) return datas
      if (data >= desde) datas.push(data)
    }
  }
  const passo = periodicidade === 'semanal' ? 7 : 15
  let data = somarDias(inicio, Math.ceil(diasEntre(inicio, desde) / passo) * passo)
  for (; data <= ate; data = somarDias(data, passo)) datas.push(data)
  return datas
}

export interface Ocorrencia {
  chave: string
  /** Id do lançamento ou do salário de origem. */
  origem: string
  tipo: TipoLancamento
  valor: number
  data: string
  categoria: string
  descricao?: string
  recorrente: boolean
}

type DadosSalario = Pick<Dados, 'salarios' | 'pagamentos'>

/** Pagamentos de salário esperados em [de, ate] e ainda não registrados. São só previsão: a data real varia. */
export function salariosEsperados(d: DadosSalario, de: string, ate: string): Ocorrencia[] {
  const salarios = [...d.salarios].sort((a, b) => a.inicio.localeCompare(b.inicio))
  // Compara pelo ciclo, e não pelo dia, para uma correção no salário não reabrir o que já foi pago.
  const quitado = (p: Periodicidade, data: string) =>
    d.pagamentos.some(({ previsto }) => {
      if (!previsto) return false
      if (p === 'mensal') return previsto.slice(0, 7) === data.slice(0, 7)
      return Math.abs(diasEntre(previsto, data)) <= (p === 'semanal' ? 3 : 7)
    })
  return salarios.flatMap((s, i) => {
    let limite = ate
    if (s.fim) limite = menor(limite, s.fim)
    if (salarios[i + 1]) limite = menor(limite, somarDias(salarios[i + 1].inicio, -1))
    return datasRecorrentes(s.inicio, s.periodicidade, de, limite)
      .filter((data) => !quitado(s.periodicidade, data))
      .map((data) => ({ chave: `${s.id}-${data}`, origem: s.id, tipo: 'receita' as const, valor: s.valor, data, categoria: 'Salário', recorrente: true }))
  })
}

/** Salários cuja data esperada já chegou e que faltam confirmar, do mais antigo ao mais novo. */
export const salariosPendentes = (d: DadosSalario, hoje: string) => salariosEsperados(d, '0001-01-01', hoje)

type DadosFluxo = DadosSalario & Pick<Dados, 'lancamentos'>

/** Tudo que entrou e saiu em [de, ate]: salários recebidos e lançamentos, inclusive repetições. Aportes e resgates não contam: só trocam o dinheiro de lugar. */
export function ocorrencias(d: Pick<Dados, 'pagamentos' | 'lancamentos'>, de: string, ate: string): Ocorrencia[] {
  const lista: Ocorrencia[] = d.pagamentos
    .filter((p) => p.data >= de && p.data <= ate)
    .map((p) => ({ chave: p.id, origem: p.id, tipo: 'receita', valor: p.valor, data: p.data, categoria: 'Salário', recorrente: false }))
  for (const { id, tipo, valor, data, categoria, descricao, recorrente, fim } of d.lancamentos) {
    const datas = recorrente
      ? datasRecorrentes(data, 'mensal', de, fim ? menor(ate, fim) : ate)
      : data >= de && data <= ate
        ? [data]
        : []
    for (const dia of datas) {
      lista.push({ chave: `${id}-${dia}`, origem: id, tipo, valor, data: dia, categoria, descricao, recorrente })
    }
  }
  return lista.sort((a, b) => b.data.localeCompare(a.data))
}

export interface Resumo {
  receitas: number
  despesas: number
  saldo: number
}

export function resumir(ocs: Ocorrencia[]): Resumo {
  const total = (tipo: TipoLancamento) => centavos(ocs.reduce((t, o) => (o.tipo === tipo ? t + o.valor : t), 0))
  const receitas = total('receita')
  const despesas = total('despesa')
  return { receitas, despesas, saldo: centavos(receitas - despesas) }
}

export function porCategoria(ocs: Ocorrencia[], tipo: TipoLancamento) {
  const totais = new Map<string, number>()
  for (const o of ocs) if (o.tipo === tipo) totais.set(o.categoria, centavos((totais.get(o.categoria) ?? 0) + o.valor))
  const soma = [...totais.values()].reduce((t, v) => t + v, 0)
  return [...totais].map(([categoria, valor]) => ({ categoria, valor, pct: valor / soma })).sort((a, b) => b.valor - a.valor)
}

export const TIPOS_PERIODO = ['semana', 'mes', 'ano'] as const
export type TipoPeriodo = (typeof TIPOS_PERIODO)[number]
export interface Intervalo {
  inicio: string
  fim: string
}

/** Semana de segunda a domingo. */
export function periodoDe(tipo: TipoPeriodo, ref: string): Intervalo {
  const d = deIso(ref)
  const [ano, mes] = [d.getFullYear(), d.getMonth()]
  if (tipo === 'ano') return { inicio: `${ano}-01-01`, fim: `${ano}-12-31` }
  if (tipo === 'mes') return { inicio: isoLocal(new Date(ano, mes, 1)), fim: isoLocal(new Date(ano, mes + 1, 0)) }
  const inicio = somarDias(ref, -((d.getDay() + 6) % 7))
  return { inicio, fim: somarDias(inicio, 6) }
}

/** Data de referência `n` períodos adiante (ou atrás, se negativo). */
export function moverPeriodo(tipo: TipoPeriodo, ref: string, n: number): string {
  const d = deIso(ref)
  if (tipo === 'semana') return somarDias(ref, 7 * n)
  return isoLocal(new Date(d.getFullYear() + (tipo === 'ano' ? n : 0), d.getMonth() + (tipo === 'mes' ? n : 0), 1))
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']

/** Divisões do gráfico: dias da semana, blocos de 7 dias do mês ou meses do ano. */
export function dividir(tipo: TipoPeriodo, { inicio, fim }: Intervalo): (Intervalo & { rotulo: string })[] {
  if (tipo === 'semana') {
    return DIAS.map((rotulo, i) => ({ rotulo, inicio: somarDias(inicio, i), fim: somarDias(inicio, i) }))
  }
  if (tipo === 'ano') {
    return MESES.map((rotulo, m) => ({ rotulo, ...periodoDe('mes', isoLocal(new Date(deIso(inicio).getFullYear(), m, 1))) }))
  }
  const blocos = []
  for (let de = inicio; de <= fim; de = somarDias(de, 7)) {
    const ate = menor(somarDias(de, 6), fim)
    blocos.push({ rotulo: de === ate ? de.slice(8) : `${de.slice(8)}–${ate.slice(8)}`, inicio: de, fim: ate })
  }
  return blocos
}

export function montarRelatorio(d: DadosFluxo, tipo: TipoPeriodo, ref: string, hoje: string) {
  const periodo = periodoDe(tipo, ref)
  const ate = menor(periodo.fim, hoje)
  const ocs = ocorrencias(d, periodo.inicio, ate)
  const anterior = periodoDe(tipo, moverPeriodo(tipo, ref, -1))
  // Período em andamento: compara com o mesmo número de dias do anterior, não com ele inteiro.
  const emAndamento = periodo.fim > hoje
  const comparado: Intervalo = emAndamento
    ? { inicio: anterior.inicio, fim: menor(anterior.fim, somarDias(anterior.inicio, diasEntre(periodo.inicio, hoje))) }
    : anterior
  const ocsAnteriores = ocorrencias(d, comparado.inicio, comparado.fim)
  return {
    periodo,
    emAndamento,
    ocorrencias: ocs,
    /** Agendadas para depois de hoje e salários a confirmar; nunca entram nos totais. */
    previstas: [
      ...(emAndamento ? ocorrencias(d, somarDias(ate, 1), periodo.fim) : []),
      ...salariosEsperados(d, periodo.inicio, periodo.fim),
    ].sort((a, b) => a.data.localeCompare(b.data)),
    resumo: resumir(ocs),
    comparado,
    resumoAnterior: ocsAnteriores.length > 0 ? resumir(ocsAnteriores) : undefined,
    despesasPorCategoria: porCategoria(ocs, 'despesa'),
    receitasPorCategoria: porCategoria(ocs, 'receita'),
    evolucao: dividir(tipo, periodo).map((b) => ({
      rotulo: b.rotulo,
      futuro: b.inicio > hoje,
      ...resumir(ocs.filter((o) => o.data >= b.inicio && o.data <= b.fim)),
    })),
  }
}

export const salarioAtual = (d: Pick<Dados, 'salarios'>) =>
  [...d.salarios].sort((a, b) => b.inicio.localeCompare(a.inicio)).at(0)
