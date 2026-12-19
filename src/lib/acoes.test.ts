import { expect, it } from 'vitest'
import * as acoes from './acoes'
import { adicionarAtivo, editarAtivo, excluirAtivo, registrarMovimentacao } from './acoes'
import { valorEm } from './calc'
import { ocorrencias, salariosEsperados } from './financas'
import { criarVazio } from './seed'
import { gerarBackup, lerBackup } from './storage'

const vazio = criarVazio()
const comAtivo = adicionarAtivo(vazio, {
  nome: 'Fundo X',
  categoria: 'Fundos',
  valorInvestido: 1000,
  valorAtual: 1000,
  dataCompra: '2026-03-10',
})
const [ativo] = comAtivo.ativos

it('cadastrar cria o aporte inicial', () => {
  expect(comAtivo.movimentacoes).toMatchObject([{ ativoId: ativo.id, tipo: 'aporte', valor: 1000, data: '2026-03-10' }])
  expect(lerBackup(gerarBackup(comAtivo))).toMatchObject({ ok: true, dados: comAtivo })
})

it('registrar movimentação atualiza os valores', () => {
  const d = registrarMovimentacao(comAtivo, { ativoId: ativo.id, tipo: 'rendimento', valor: 50, data: '2026-04-01' })
  expect(d.ativos[0].valorAtual).toBe(1050)
  expect(d.movimentacoes).toHaveLength(2)
})

it('editar o valor atual preserva o passado; editar a compra corrige o aporte inicial', () => {
  const novo = { ...ativo, valorInvestido: 1200, valorAtual: 1100, dataCompra: '2026-02-01' }
  const d = editarAtivo(comAtivo, novo, '2026-06-01')
  expect(d.movimentacoes).toMatchObject([
    { tipo: 'aporte', valor: 1200, data: '2026-02-01' },
    { tipo: 'rendimento', valor: -100, data: '2026-06-01' },
  ])
  expect(valorEm(novo, d.movimentacoes, '2026-05-01')).toBe(1200)
})

it('excluir remove também as movimentações', () => {
  expect(excluirAtivo(comAtivo, ativo.id)).toMatchObject({ ativos: [], movimentacoes: [] })
})

it('auditoria guarda valor anterior e novo, e ignora edição sem mudança', () => {
  const base = { tipo: 'despesa', valor: 50, data: '2026-05-10', categoria: 'Lazer', recorrente: false } as const
  const criado = acoes.salvarLancamento(vazio, base)
  const { id } = criado.lancamentos[0]
  expect(acoes.salvarLancamento(criado, base, id)).toBe(criado)
  const editado = acoes.salvarLancamento(criado, { ...base, valor: 80 }, id)
  expect(editado.auditoria.map((r) => [r.acao, r.item])).toEqual([
    ['Edição', 'Despesa'],
    ['Criação', 'Despesa'],
  ])
  expect(editado.auditoria[0].mudancas).toMatchObject([{ campo: 'Valor', antes: 'R$\u00a050,00', depois: 'R$\u00a080,00' }])
  expect(acoes.excluirLancamento(editado, id)).toMatchObject({ lancamentos: [], auditoria: { length: 3 } })
})

it('reajuste de salário não altera o passado; correção altera', () => {
  const salario = { valor: 3000, periodicidade: 'mensal', inicio: '2026-01-05' } as const
  const d = acoes.salvarSalario(vazio, salario, 'correcao')
  const valores = (x: typeof d) => salariosEsperados(x, '2026-01-01', '2026-04-30').map((o) => o.valor)
  const reajuste = acoes.salvarSalario(d, { ...salario, valor: 3500, inicio: '2026-03-05' }, 'reajuste')
  expect(valores(reajuste)).toEqual([3000, 3000, 3500, 3500])
  expect(valores(acoes.salvarSalario(d, { ...salario, valor: 3500 }, 'correcao'))).toEqual([3500, 3500, 3500, 3500])
  expect(acoes.validarInicioSalario(d, '2026-01-05', 'reajuste')).toContain('05/01/2026')
  expect(acoes.validarInicioSalario(d, '2025-12-01', 'correcao')).toBeUndefined()
})

it('pagamentos registrados sobrevivem a editar e excluir o salário', () => {
  const salario = { valor: 3000, periodicidade: 'mensal', inicio: '2026-01-05' } as const
  let d = acoes.salvarSalario(vazio, salario, 'correcao')
  d = acoes.salvarPagamento(d, { valor: 2900, data: '2026-01-07', previsto: '2026-01-05' })
  d = acoes.confirmarPendentes(d, '2026-03-10')
  const recebidos = [['2026-03-05', 3000], ['2026-02-05', 3000], ['2026-01-07', 2900]]
  const ver = () => ocorrencias(d, '2026-01-01', '2026-12-31').map((o) => [o.data, o.valor])
  expect(ver()).toEqual(recebidos)
  expect(acoes.confirmarPendentes(d, '2026-03-10')).toBe(d)
  d = acoes.salvarSalario(d, { ...salario, valor: 5000, inicio: '2026-01-10' }, 'correcao')
  expect(ver()).toEqual(recebidos)
  d = acoes.excluirSalario(d)
  expect(ver()).toEqual(recebidos)
  expect(lerBackup(gerarBackup(d))).toMatchObject({ ok: true, dados: { pagamentos: d.pagamentos } })
  expect(acoes.excluirPagamento(d, d.pagamentos[0].id).pagamentos).toHaveLength(2)
})

it('meta nova não altera a de outro ano', () => {
  const d = acoes.salvarMeta(acoes.salvarMeta(vazio, { valorAlvo: 100, ano: 2026 }), { valorAlvo: 200, ano: 2027 })
  expect(d.metas).toEqual([{ valorAlvo: 100, ano: 2026 }, { valorAlvo: 200, ano: 2027 }])
  expect(acoes.salvarMeta(d, { valorAlvo: 300, ano: 2027 }).metas).toContainEqual({ valorAlvo: 100, ano: 2026 })
})

it('mesclar backup acrescenta sem duplicar nem trocar o que existe', () => {
  const outro = adicionarAtivo(vazio, { ...ativo, nome: 'Outro' })
  const atual = registrarMovimentacao(comAtivo, { ativoId: ativo.id, tipo: 'aporte', valor: 1, data: '2026-04-01' })
  const backup = { ...comAtivo, ativos: [...comAtivo.ativos, ...outro.ativos], movimentacoes: [...comAtivo.movimentacoes, ...outro.movimentacoes] }
  const d = acoes.mesclarBackup(atual, backup)
  expect(d.ativos.map((a) => [a.nome, a.valorAtual])).toEqual([['Fundo X', 1001], ['Outro', 1000]])
  expect(d.movimentacoes).toHaveLength(3)
  expect(acoes.mesclarBackup(d, backup).movimentacoes).toHaveLength(3)
  expect(lerBackup(gerarBackup(d)).ok).toBe(true)
})
