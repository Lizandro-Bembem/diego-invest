import { describe, expect, it } from 'vitest'
import type { Lancamento, Salario } from '../types'
import { lerBrapi, lerCoinGecko } from './cotacoes'
import { datasRecorrentes, dividir, montarRelatorio, moverPeriodo, periodoDe, salariosEsperados, salariosPendentes } from './financas'
import { marcarAvisados, ultimoHorario, verificar } from './lembretes'
import { criarVazio } from './seed'

const salario = (extra: Partial<Salario> = {}): Salario => ({
  id: 's', valor: 1000, periodicidade: 'mensal', inicio: '2026-01-05', ...extra,
})
const lanc = (extra: Partial<Lancamento>): Lancamento => ({
  id: Math.random().toString(), tipo: 'despesa', valor: 10, data: '2026-05-10', categoria: 'Lazer', recorrente: false, ...extra,
})

describe('recorrência', () => {
  it('mensal no dia 31 usa o último dia dos meses curtos', () => {
    expect(datasRecorrentes('2026-01-31', 'mensal', '2026-01-01', '2026-04-30')).toEqual([
      '2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30',
    ])
  })
  it('semanal e quinzenal seguem o passo a partir do início', () => {
    expect(datasRecorrentes('2026-01-02', 'semanal', '2026-01-10', '2026-01-23')).toEqual(['2026-01-16', '2026-01-23'])
    expect(datasRecorrentes('2026-01-02', 'quinzenal', '2026-01-01', '2026-02-01')).toEqual(['2026-01-02', '2026-01-17', '2026-02-01'])
  })
  it('não gera nada antes do início', () => {
    expect(datasRecorrentes('2026-06-10', 'mensal', '2026-01-01', '2026-06-09')).toEqual([])
  })
  it('respeita término e troca de salário', () => {
    const salarios = [salario(), salario({ id: 't', valor: 2000, inicio: '2026-03-05', fim: '2026-04-10' })]
    expect(salariosEsperados({ salarios, pagamentos: [] }, '2026-01-01', '2026-12-31').map((o) => o.valor)).toEqual([1000, 1000, 2000, 2000])
  })
})

describe('pagamentos de salário', () => {
  const pago = (data: string, previsto?: string) => ({ id: data, valor: 900, data, previsto })
  const datas = (s: Salario, pagamentos: ReturnType<typeof pago>[], hoje: string) =>
    salariosPendentes({ salarios: [s], pagamentos }, hoje).map((o) => o.data)
  it('vale a data real, mesmo em outro mês, e o previsto deixa de aparecer', () => {
    const d = { salarios: [salario({ inicio: '2026-01-30' })], pagamentos: [pago('2026-02-03', '2026-01-30')], lancamentos: [] }
    expect(montarRelatorio(d, 'mes', '2026-01-15', '2026-02-10')).toMatchObject({ resumo: { receitas: 0 }, previstas: [] })
    expect(montarRelatorio(d, 'mes', '2026-02-10', '2026-02-10')).toMatchObject({ resumo: { receitas: 900 }, previstas: [{ data: '2026-02-28' }] })
  })
  it('corrigir o dia do salário não reabre o que já foi pago; extra não quita nada', () => {
    expect(datas(salario({ inicio: '2026-01-07' }), [pago('2026-01-06', '2026-01-05')], '2026-02-10')).toEqual(['2026-02-07'])
    expect(datas(salario({ periodicidade: 'semanal' }), [pago('2026-01-13', '2026-01-12')], '2026-01-20')).toEqual(['2026-01-05', '2026-01-19'])
    expect(datas(salario({ periodicidade: 'quinzenal' }), [pago('2026-01-22', '2026-01-20')], '2026-02-05')).toEqual(['2026-01-05', '2026-02-04'])
    expect(datas(salario(), [pago('2026-01-06')], '2026-01-10')).toEqual(['2026-01-05'])
  })
})

describe('períodos', () => {
  it('semana vai de segunda a domingo, mesmo virando o ano', () => {
    expect(periodoDe('semana', '2027-01-03')).toEqual({ inicio: '2026-12-28', fim: '2027-01-03' })
    expect(periodoDe('semana', '2026-12-28')).toEqual({ inicio: '2026-12-28', fim: '2027-01-03' })
  })
  it('mês considera ano bissexto e navega a partir do dia 31', () => {
    expect(periodoDe('mes', '2028-02-10').fim).toBe('2028-02-29')
    expect(moverPeriodo('mes', '2026-03-31', -1)).toBe('2026-02-01')
    expect(moverPeriodo('ano', '2028-02-29', -1)).toBe('2027-02-01')
  })
  it.each(['semana', 'mes', 'ano'] as const)('divisões de %s cobrem o período sem buracos', (tipo) => {
    const p = periodoDe(tipo, '2026-05-15')
    const blocos = dividir(tipo, p)
    expect(blocos[0].inicio).toBe(p.inicio)
    expect(blocos.at(-1)?.fim).toBe(p.fim)
  })
})

describe('relatório', () => {
  const dados = {
    salarios: [salario()],
    pagamentos: ['2026-04-05', '2026-05-05'].map((data) => ({ id: data, valor: 1000, data, previsto: data })),
    lancamentos: [
      lanc({ valor: 0.1 }),
      lanc({ valor: 0.2 }),
      lanc({ valor: 99, data: '2026-05-25' }),
      lanc({ valor: 50, data: '2026-04-30' }),
      lanc({ tipo: 'receita', valor: 200, data: '2026-04-12', categoria: 'Juros' }),
    ],
  }
  it('não conta o que ainda não aconteceu', () => {
    const antes = montarRelatorio({ ...dados, pagamentos: [] }, 'mes', '2026-05-04', '2026-05-04')
    expect(antes.resumo).toEqual({ receitas: 0, despesas: 0, saldo: 0 })
    expect(antes.previstas.map((o) => o.data)).toContain('2026-05-05')
  })
  it('soma centavos exatos e compara com o mesmo trecho anterior', () => {
    const r = montarRelatorio(dados, 'mes', '2026-05-15', '2026-05-15')
    expect(r.resumo).toEqual({ receitas: 1000, despesas: 0.3, saldo: 999.7 })
    expect(r.comparado).toEqual({ inicio: '2026-04-01', fim: '2026-04-15' })
    expect(r.resumoAnterior).toEqual({ receitas: 1200, despesas: 0, saldo: 1200 })
  })
  it('a evolução soma o mesmo que o total', () => {
    for (const tipo of ['semana', 'mes', 'ano'] as const) {
      const r = montarRelatorio(dados, tipo, '2026-05-15', '2026-12-31')
      expect(r.evolucao.reduce((t, b) => t + b.saldo, 0)).toBeCloseTo(r.resumo.saldo)
    }
  })
  it('sem registros anteriores, não há comparação', () => {
    expect(montarRelatorio({ salarios: [], pagamentos: [], lancamentos: [] }, 'ano', '2026-05-15', '2026-05-15').resumoAnterior).toBeUndefined()
  })
})

describe('lembretes', () => {
  const n = { ...criarVazio().config.notificacoes, ativas: true }
  const sexta = new Date(2026, 11, 18, 19, 1)
  it('acha o último horário programado', () => {
    const l = n.lembretes.despesas
    expect(ultimoHorario(l, sexta)).toBe(new Date(2026, 11, 18, 19, 0).getTime())
    expect(ultimoHorario(l, new Date(2026, 11, 18, 18, 59))).toBe(new Date(2026, 11, 11, 19, 0).getTime())
    expect(ultimoHorario({ ...l, frequencia: 'diaria' }, new Date(2026, 11, 18, 8))).toBe(new Date(2026, 11, 17, 19, 0).getTime())
    expect(ultimoHorario({ ...l, frequencia: 'mensal', diaMes: 20 }, sexta)).toBe(new Date(2026, 10, 20, 19, 0).getTime())
  })
  it('avisa uma vez, respeita pausa e desligamento', () => {
    const tratado = { ...n, lembretes: { ...n.lembretes } }
    for (const t of ['economia', 'relatorios'] as const) tratado.lembretes[t] = { ...n.lembretes[t], ativo: false }
    expect(verificar(tratado, sexta)).toEqual([{ tipo: 'despesas', pontual: true }])
    expect(verificar(tratado, new Date(2026, 11, 18, 22))).toEqual([{ tipo: 'despesas', pontual: false }])
    expect(verificar(marcarAvisados(tratado, ['despesas'], sexta), new Date(2026, 11, 20))).toEqual([])
    expect(verificar({ ...tratado, ativas: false }, sexta)).toEqual([])
    const pausa = { ...tratado, pausadasAte: new Date(2026, 11, 19).getTime() }
    expect(verificar(pausa, sexta)).toEqual([])
    expect(verificar(pausa, new Date(2026, 11, 20))).toEqual([])
  })
})

it('cotações com formato inesperado são rejeitadas', () => {
  expect(lerCoinGecko({ bitcoin: { brl: 100, brl_24h_change: 5, last_updated_at: 10 } }, 'bitcoin')).toEqual({
    preco: 100, variacao: 0.05, atualizadaEm: 10_000, fonte: 'CoinGecko',
  })
  expect(lerCoinGecko({}, 'bitcoin')).toBeUndefined()
  expect(lerBrapi({ results: [{ regularMarketPrice: 0, regularMarketTime: '2026-12-18T21:00:00.000Z' }] })).toBeUndefined()
  expect(lerBrapi({ error: true })).toBeUndefined()
})
