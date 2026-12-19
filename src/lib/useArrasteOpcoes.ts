import { useRef, useState } from 'react'
import type { MouseEvent, PointerEvent } from 'react'

/** Abaixo disto ainda é um toque. */
const INICIO_ARRASTE_PX = 8
/** Um gesto curto, mas claro, já leva à opção ao lado. */
const GESTO_CURTO_PX = 24

/**
 * Arraste entre opções de mesma largura, lado a lado. Durante o gesto só o destaque anda; a escolha vale ao soltar.
 * O elemento precisa de `touch-pan-y`: um gesto vertical continua rolando a página e cancela o arraste.
 */
export function useArrasteOpcoes(total: number, margem: number, escolher: (indice: number) => void) {
  // O destino fica na ref: num aparelho lento, o dedo pode soltar antes de o último estado ser desenhado.
  const gesto = useRef({ x: 0, arrastou: false, destino: 0 })
  const [arraste, setArraste] = useState<{ posicao: number; destino: number }>()
  const limitar = (v: number) => Math.min(Math.max(v, 0), total - 1)

  function mover(e: PointerEvent<HTMLElement>) {
    if (e.buttons === 0) return
    const { x, arrastou } = gesto.current
    if (!arrastou && Math.abs(e.clientX - x) < INICIO_ARRASTE_PX) return
    if (!arrastou) e.currentTarget.setPointerCapture(e.pointerId)
    gesto.current.arrastou = true
    const { left, width } = e.currentTarget.getBoundingClientRect()
    const em = (cx: number) => limitar(((cx - left - margem) / (width - 2 * margem)) * total - 0.5)
    const posicao = em(e.clientX)
    const origem = Math.round(em(x))
    let destino = Math.round(posicao)
    if (destino === origem && Math.abs(e.clientX - x) >= GESTO_CURTO_PX) destino = limitar(origem + Math.sign(e.clientX - x))
    gesto.current.destino = destino
    setArraste({ posicao, destino })
  }

  return {
    arraste,
    eventos: {
      onPointerDown: (e: PointerEvent) => {
        gesto.current = { x: e.clientX, arrastou: false, destino: 0 }
      },
      onPointerMove: mover,
      onPointerUp: () => {
        if (!gesto.current.arrastou) return
        // Depois do clique que o navegador dispara junto com o soltar.
        setTimeout(() => (gesto.current.arrastou = false))
        escolher(gesto.current.destino)
        setArraste(undefined)
      },
      onPointerCancel: () => {
        gesto.current.arrastou = false
        setArraste(undefined)
      },
      onDragStart: (e: MouseEvent) => e.preventDefault(),
      // Soltar o arraste não pode valer também como toque.
      onClickCapture: (e: MouseEvent) => {
        if (!gesto.current.arrastou) return
        e.preventDefault()
        e.stopPropagation()
      },
    },
  }
}
