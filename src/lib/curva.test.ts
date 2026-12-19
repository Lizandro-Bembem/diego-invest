import { expect, it } from 'vitest'
import { criarCurva } from './curva'
import { limitarCorte } from './foto'

it('a curva passa pelos pontos e não inventa pico entre eles', () => {
  const ys = [10, 40, 40, 5]
  const { em, traco } = criarCurva(ys, (i) => i * 10)
  ys.forEach((y, i) => expect(em(i)).toBeCloseTo(y))
  for (let p = 0; p <= 3; p += 0.05) {
    expect(em(p)).toBeGreaterThanOrEqual(5 - 1e-9)
    expect(em(p)).toBeLessThanOrEqual(40 + 1e-9)
  }
  expect(traco.match(/C/g)).toHaveLength(3)
  expect(criarCurva([7], () => 0).em(0)).toBe(7)
})

it('o recorte da foto nunca passa das bordas', () => {
  const img = { width: 400, height: 200 }
  expect(limitarCorte(img, { zoom: 0.2, x: -50, y: 999 })).toEqual({ zoom: 1, x: 100, y: 100 })
  expect(limitarCorte(img, { zoom: 9, x: 400, y: 0 })).toEqual({ zoom: 4, x: 375, y: 25 })
})
