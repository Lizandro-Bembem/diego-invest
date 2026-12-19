import { expect, it } from 'vitest'
import { fatiar, pontoEm, tracoFatia } from './rosca'

it('fatias são proporcionais, contínuas e fecham a volta', () => {
  const f = fatiar([50, 30, 20])
  expect(f.map((x) => x.fim - x.inicio)).toEqual([0.5, 0.3, 0.2].map((v) => expect.closeTo(v)))
  expect(f[0].inicio).toBe(0)
  expect(f[1].inicio).toBe(f[0].fim)
  expect(f[2].fim).toBe(1)
  expect(fatiar([])).toEqual([])
})

it('uma única categoria desenha o anel inteiro', () => {
  const [f] = fatiar([10])
  const [inicio, fim] = [...tracoFatia(f, 50, 100).matchAll(/[ML](-?[\d.]+,-?[\d.]+)/g)].map((m) => m[1])
  expect(inicio).not.toBe(fim)
  expect(tracoFatia(f, 50, 100)).toContain('0 1 1')
  expect(pontoEm(0.25, 10)).toEqual({ x: expect.closeTo(10), y: expect.closeTo(0) })
})
