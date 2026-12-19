import { describe, expect, it } from 'vitest'
import type { Ativo, Movimentacao } from '../types'
import * as calc from './calc'
import { criarVazio } from './seed'
import { gerarBackup, lerBackup } from './storage'

const ativo = (extra: Partial<Ativo> = {}): Ativo => ({
  id: 'a',
  nome: 'Teste',
  categoria: 'Ações',
  valorInvestido: 1000,
  valorAtual: 1100,
  dataCompra: '2026-01-10',
  ...extra,
})
const mov = (tipo: Movimentacao['tipo'], valor: number, data: string): Movimentacao => ({
  id: `${tipo}${valor}${data}`,
  ativoId: 'a',
  tipo,
  valor,
  data,
})
const hoje = new Date(2026, 5, 20)
const meses = calc.listarMeses(3, hoje)

describe('totais e status', () => {
  it('soma patrimônio, investido e rendimento', () => {
    const lista = [ativo(), ativo({ id: 'b', valorInvestido: 500, valorAtual: 300 })]
    expect(calc.patrimonioTotal(lista)).toBe(1400)
    expect(calc.totalInvestido(lista)).toBe(1500)
    expect(calc.rendimentoTotal(lista)).toBe(-100)
  })
  it('calcula rentabilidade sem dividir por zero', () => {
    expect(calc.rentabilidade(ativo())).toBeCloseTo(0.1)
    expect(calc.rentabilidade(ativo({ valorInvestido: 0, valorAtual: 0 }))).toBe(0)
  })
  it.each([
    [0.011, 'Em alta'],
    [0.01, 'Estável'],
    [-0.01, 'Estável'],
    [-0.011, 'Em queda'],
  ])('status de %f é %s', (r, status) => expect(calc.statusDe(r)).toBe(status))
})

describe('metas', () => {
  it('limita a meta do ativo a 100%', () => {
    expect(calc.progressoMetaAtivo(ativo({ metaValor: 2200 }))).toBe(0.5)
    expect(calc.progressoMetaAtivo(ativo({ metaValor: 500 }))).toBe(1)
    expect(calc.progressoMetaAtivo(ativo())).toBeUndefined()
  })
  it('compara o progresso anual com a fração do ano', () => {
    expect(calc.progressoMetaAnual(500, { valorAlvo: 1000, ano: 2026 })).toBe(0.5)
    expect(calc.ritmoMeta(0.5, 2026, hoje)).toBe('No ritmo')
    expect(calc.ritmoMeta(0.4, 2026, hoje)).toBe('Atrasado')
    expect(calc.ritmoMeta(0.99, 2025, hoje)).toBe('Atrasado')
  })
})

describe('movimentações', () => {
  it.each([
    ['aporte', 100, 1100, 1200],
    ['rendimento', -50, 1000, 1050],
    ['resgate', 550, 500, 550],
    ['resgate', 1100, 0, 0],
  ] as const)('%s de %d', (tipo, valor, valorInvestido, valorAtual) =>
    expect(calc.aplicarMovimentacao(ativo(), { tipo, valor })).toMatchObject({ valorInvestido, valorAtual }),
  )
  it('lista meses atravessando o ano', () => {
    expect(calc.listarMeses(3, new Date(2026, 0, 31)).map((m) => m.chave)).toEqual(['2025-11', '2025-12', '2026-01'])
    expect(calc.listarMeses(2, hoje, 2).map((m) => m.chave)).toEqual(['2026-07', '2026-08'])
  })
  it('reconstrói o valor passado e zera antes da compra', () => {
    const movs = [mov('aporte', 200, '2026-05-10'), mov('resgate', 50, '2026-06-10')]
    expect(calc.evolucaoPatrimonio([ativo()], movs, meses).map((p) => p.valor)).toEqual([950, 1150, 1100])
    expect(calc.valorEm(ativo(), movs, '2026-01-09')).toBe(0)
  })
  it('agrupa por mês', () => {
    const movs = [mov('aporte', 1, '2026-05-01'), mov('aporte', 2, '2026-05-31'), mov('rendimento', 3, '2026-06-01')]
    const r = calc.evolucaoMensal(movs, meses)
    expect(r.map((m) => m.aporte)).toEqual([0, 3, 0])
    expect(r.map((m) => m.rendimento)).toEqual([0, 0, 3])
  })
  it('dá dois pontos ao gráfico de um ativo comprado no mês', () => {
    const pontos = calc.evolucaoAtivo(ativo({ dataCompra: '2026-06-15' }), [], meses)
    expect(pontos.map((p) => p.valor)).toEqual([1000, 1100])
  })
})

describe('CDI', () => {
  it('é proporcional ao período', () => {
    expect(calc.cdiProporcional(11, 365)).toBeCloseTo(0.11)
    expect(calc.cdiProporcional(11, 0)).toBe(0)
  })
  it('rentabilidade do período não conta resgate como perda', () => {
    const movs = [mov('rendimento', 100, '2026-05-10'), mov('resgate', 100, '2026-05-11')]
    expect(calc.rentabilidadePeriodo([ativo()], movs, '2026-04-01', '2026-06-20')).toBeCloseTo(100 / 1100)
  })
  it('compara só desde a primeira compra', () => {
    const r = calc.compararCdi([ativo({ dataCompra: '2026-06-20' })], [], meses, 11, hoje)
    expect(r.cdi).toBeCloseTo(calc.cdiProporcional(11, 1))
    expect(r.diferenca).toBeCloseTo(-r.cdi)
  })
  it('projeta com juros compostos', () => {
    const p = calc.projetarCdi(1000, 11, calc.listarMeses(12, new Date(2026, 11, 1)))
    expect(p.reduce((t, m) => t + m.valor, 0)).toBeCloseTo(110)
  })
})

it('distribui por categoria somando 100%', () => {
  const d = calc.distribuicao([ativo(), ativo({ id: 'b', categoria: 'Cripto', valorAtual: 3300 })])
  expect(d.map((c) => [c.categoria, c.pct])).toEqual([
    ['Ações', 0.25],
    ['Cripto', 0.75],
  ])
  expect(calc.distribuicao([])).toEqual([])
})

const exemplo = { ...criarVazio(), ativos: [ativo()], movimentacoes: [mov('aporte', 1000, '2026-01-10')] }

describe('virada do ano', () => {
  it('depois de dezembro vem janeiro do ano seguinte', () => {
    const virada = calc.listarMeses(3, new Date(2026, 11, 19), 1)
    expect(virada.map((m) => [m.rotulo, m.nome])).toEqual([
      ['nov', 'novembro de 2026'],
      ['dez', 'dezembro de 2026'],
      ['jan/27', 'janeiro de 2027'],
    ])
  })
  it('os meses vão da primeira compra até hoje', () => {
    const contar = (dataCompra: string) => calc.mesesDaCarteira([ativo({ dataCompra })], hoje, 24)
    expect(contar('2025-04-30')).toHaveLength(15)
    expect(contar('2025-04-30')[0].chave).toBe('2025-04')
    expect(contar('2026-06-01')).toHaveLength(6)
    expect(contar('2010-01-01')).toHaveLength(24)
    expect(calc.mesesDaCarteira([], hoje, 24)).toHaveLength(6)
  })
  it('a meta passa para o ano novo sem mudar a anterior', () => {
    const metas = [{ valorAlvo: 5000, ano: 2026 }, { valorAlvo: 3000, ano: 2025 }]
    expect(calc.metaDoAno(metas, 2027)).toEqual({ valorAlvo: 5000, ano: 2027 })
    expect(calc.metaDoAno(metas, 2025)).toEqual({ valorAlvo: 3000, ano: 2025 })
    expect(calc.metaDoAno([], 2027)).toEqual({ valorAlvo: 0, ano: 2027 })
  })
})

describe('backup', () => {
  it('troca preferências antigas: tema do sistema e ocultar tudo', () => {
    const { ocultos: _, ...config } = exemplo.config
    const r = lerBackup(JSON.stringify({ ...exemplo, config: { ...config, tema: 'sistema', ocultarValores: true } }))
    expect(r.ok && r.dados.config.tema).toBe('claro')
    expect(r.ok && r.dados.config.ocultos).toEqual(expect.arrayContaining(['patrimonio', 'salario', 'ativo:a']))
  })
  it('backup volta igual ao que foi salvo', () => {
    expect(lerBackup(gerarBackup(exemplo))).toMatchObject({ ok: true, versao: 3, dados: exemplo })
  })
  it('remove investimentos de exemplo intactos e preserva os que a pessoa mexeu', () => {
    const btc = ativo({ id: 'exemplo-8', nome: 'Bitcoin', valorInvestido: 6000, valorAtual: 5300 })
    const petr = ativo({ id: 'exemplo-4', nome: 'Petrobras', valorInvestido: 8600, valorAtual: 10190 })
    const antigo = {
      ...exemplo,
      ativos: [...exemplo.ativos, btc, petr],
      movimentacoes: [
        ...exemplo.movimentacoes,
        { ...mov('rendimento', -240, '2026-05-01'), id: 'exemplo-mov-61', ativoId: btc.id },
        { ...mov('rendimento', 5, '2026-05-01'), id: 'minha', ativoId: petr.id },
      ],
      metas: undefined,
      meta: { valorAlvo: 100000, ano: 2026 },
    }
    const r = lerBackup(JSON.stringify(antigo))
    expect(r.ok && r.dados.ativos.map((a) => a.id)).toEqual(['a', petr.id])
    expect(r.ok && r.dados.movimentacoes.map((m) => m.ativoId)).toEqual(['a', petr.id])
    expect(r.ok && r.dados.metas).toEqual([])
  })
  it('rejeita backups inválidos', () => {
    const d = exemplo
    const ler = (v: unknown) => lerBackup(typeof v === 'string' ? v : JSON.stringify(v)).ok
    const com = (extra: object) => ler({ ...d, ...extra })
    expect(com({})).toBe(true)
    expect(ler('{')).toBe(false)
    expect(ler('null')).toBe(false)
    expect(com({ ativos: [{ ...d.ativos[0], valorAtual: '10' }], movimentacoes: [] })).toBe(false)
    expect(com({ ativos: [{ ...d.ativos[0], dataCompra: '2026-02-31' }], movimentacoes: [] })).toBe(false)
    expect(com({ ativos: [] })).toBe(false)
    expect(com({ metas: [{ valorAlvo: -1, ano: 2026 }] })).toBe(false)
    expect(com({ metas: undefined, meta: { valorAlvo: -1, ano: 2026 } })).toBe(false)
    expect(com({ pagamentos: [{ id: 'p', valor: 0, data: '2026-01-01' }] })).toBe(false)
    expect(com({ config: { ...d.config, foto: 'https://exemplo.com/a.png' } })).toBe(false)
    expect(ler({ app: 'outro', versao: 2, dados: d })).toBe(false)
    expect(lerBackup(JSON.stringify({ app: 'diego-invest', versao: 99, dados: d }))).toMatchObject({
      ok: false,
      erro: expect.stringContaining('versão 99'),
    })
  })
  it('lê arquivos da versão 1 completando o que faltava', () => {
    const { ativos, movimentacoes } = exemplo
    const meta = { valorAlvo: 5000, ano: 2025 }
    const antigo = { ativos, movimentacoes, meta, config: { nomeUsuario: 'Ana', cdiAnual: 12, ocultarValores: true } }
    expect(lerBackup(JSON.stringify(antigo))).toMatchObject({
      ok: true,
      versao: 1,
      dados: { ativos, lancamentos: [], salarios: [], pagamentos: [], metas: [meta], config: { nomeUsuario: 'Ana', cdiAnual: 12, tema: 'claro' } },
    })
  })
})
