export interface Fatia {
  inicio: number
  fim: number
}

/** Frações de volta ocupadas por cada valor, na ordem recebida e sem sobras. */
export function fatiar(valores: number[]): Fatia[] {
  const total = valores.reduce((t, v) => t + v, 0)
  let ate = 0
  return valores.map((v) => {
    const inicio = ate / total
    ate += v
    return { inicio, fim: ate / total }
  })
}

/** Ponto a `fracao` de volta do topo, em sentido horário, com centro em (0, 0). */
export const pontoEm = (fracao: number, raio: number) => {
  const angulo = fracao * 2 * Math.PI
  return { x: Math.sin(angulo) * raio, y: -Math.cos(angulo) * raio }
}

/** Contorno de uma fatia de anel. */
export function tracoFatia({ inicio, fim }: Fatia, interno: number, externo: number): string {
  // Um arco de volta completa começaria e terminaria no mesmo ponto, e nada seria desenhado.
  const ate = Math.min(fim, inicio + 0.99999)
  const grande = ate - inicio > 0.5 ? 1 : 0
  const p = (fracao: number, raio: number) => {
    const { x, y } = pontoEm(fracao, raio)
    return `${x.toFixed(3)},${y.toFixed(3)}`
  }
  return `M${p(inicio, externo)}A${externo},${externo} 0 ${grande} 1 ${p(ate, externo)}L${p(ate, interno)}A${interno},${interno} 0 ${grande} 0 ${p(inicio, interno)}Z`
}
