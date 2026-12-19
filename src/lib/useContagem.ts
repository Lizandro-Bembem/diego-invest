import { useEffect, useRef, useState } from 'react'

const DURACAO_MS = 700

/** Anima o número do valor anterior até `alvo`. */
export function useContagem(alvo: number) {
  const [valor, setValor] = useState(0)
  const atual = useRef(0)

  useEffect(() => {
    const origem = atual.current
    const duracao = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURACAO_MS
    const inicio = performance.now()
    let quadro = requestAnimationFrame(function passo(agora) {
      const t = duracao === 0 ? 1 : Math.min(Math.max((agora - inicio) / duracao, 0), 1)
      atual.current = t === 1 ? alvo : origem + (alvo - origem) * (1 - (1 - t) ** 3)
      setValor(atual.current)
      if (t < 1) quadro = requestAnimationFrame(passo)
    })
    return () => cancelAnimationFrame(quadro)
  }, [alvo])

  return valor
}
