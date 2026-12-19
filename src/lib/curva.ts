/** Inclinação em cada ponto de uma curva que nunca passa do maior nem do menor valor vizinho (Fritsch-Carlson). */
function inclinacoes(ys: number[]): number[] {
  const d = ys.slice(1).map((y, i) => y - ys[i])
  return ys.map((_, i) => {
    if (i === 0) return d[0] ?? 0
    if (i === ys.length - 1) return d[i - 1]
    const [a, b] = [d[i - 1], d[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
}

/** Curva por pontos igualmente espaçados em x. `em` devolve o y exato do traço numa posição fracionária. */
export function criarCurva(ys: number[], xDe: (i: number) => number) {
  const m = inclinacoes(ys)
  const n = (v: number) => v.toFixed(2)
  const trechos = ys.slice(1).map((y, i) => {
    const passo = (xDe(i + 1) - xDe(i)) / 3
    return `C${n(xDe(i) + passo)},${n(ys[i] + m[i] / 3)} ${n(xDe(i + 1) - passo)},${n(y - m[i + 1] / 3)} ${n(xDe(i + 1))},${n(y)}`
  })
  return {
    traco: `M${n(xDe(0))},${n(ys[0])}${trechos.join('')}`,
    em(posicao: number) {
      const i = Math.min(Math.floor(posicao), ys.length - 2)
      if (i < 0) return ys[0]
      const t = posicao - i
      return (
        (1 + 2 * t) * (1 - t) ** 2 * ys[i] + t * (1 - t) ** 2 * m[i] + t * t * (3 - 2 * t) * ys[i + 1] + t * t * (t - 1) * m[i + 1]
      )
    },
  }
}
