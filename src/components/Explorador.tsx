import { useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'

interface Props {
  titulo: string
  /** Quantos pontos o gráfico tem. */
  total: number
  /** Ponto mostrado antes de qualquer toque; sem ele, o último. */
  inicial?: number
  altura: number
  /** Margens da área desenhada, iguais às do gráfico. */
  esquerda?: number
  direita?: number
  rodape?: number
  /** Altura da curva numa posição fracionária (2,5 = entre o 3º e o 4º ponto). Sem ela, o destaque é uma faixa. */
  yEm?: (posicao: number) => number
  /** Ponto em texto, para leitores de tela. */
  texto: (indice: number) => string
  leitura: (indice: number) => ReactNode
  children: (largura: number) => ReactNode
}

const limitar = (v: number, max: number) => Math.min(Math.max(v, 0), max)

/**
 * Camada de arraste dos gráficos. O destaque segue o dedo direto no DOM, sem esperar o React;
 * só a leitura é redesenhada, e apenas quando o ponto muda. Ao soltar, encaixa no ponto escolhido.
 */
export function Explorador({ titulo, total, inicial = total - 1, altura, esquerda = 0, direita = 0, rodape = 0, yEm, texto, leitura, children }: Props) {
  const caixa = useRef<HTMLDivElement>(null)
  const guia = useRef<HTMLDivElement>(null)
  const bola = useRef<HTMLDivElement>(null)
  const explorando = useRef(false)
  const [largura, setLargura] = useState(0)
  const [escolhido, setEscolhido] = useState(inicial)

  const ultimo = Math.max(total - 1, 0)
  const indice = limitar(escolhido, ultimo)
  const area = Math.max(largura - esquerda - direita, 1)
  const faixa = area / Math.max(total, 1)

  useLayoutEffect(() => {
    const el = caixa.current
    if (!el) return
    const medir = () => setLargura(el.clientWidth)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  function mostrar(posicao: number, suave: boolean) {
    const x = esquerda + (yEm ? (posicao / (ultimo || 1)) * area : posicao * faixa)
    for (const el of [guia.current, bola.current]) if (el) el.style.transition = suave ? 'transform 0.2s ease-out' : 'none'
    if (guia.current) guia.current.style.transform = `translateX(${x}px)`
    if (bola.current && yEm) bola.current.style.transform = `translate(${x}px, ${yEm(posicao)}px)`
  }

  // Depois de cada desenho: o destaque acompanha dados e tamanho novos, menos durante o gesto.
  useLayoutEffect(() => {
    if (!explorando.current) mostrar(indice, false)
  })

  function seguir(e: PointerEvent<HTMLDivElement>) {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left - esquerda
    const posicao = limitar(yEm ? (x / area) * ultimo : x / faixa - 0.5, ultimo)
    explorando.current = true
    mostrar(posicao, false)
    setEscolhido(Math.round(posicao))
  }
  function soltar() {
    if (!explorando.current) return
    explorando.current = false
    mostrar(indice, true)
  }
  function teclar(e: KeyboardEvent) {
    const destinos: Record<string, number> = { ArrowLeft: indice - 1, ArrowDown: indice - 1, ArrowRight: indice + 1, ArrowUp: indice + 1, Home: 0, End: ultimo }
    if (!(e.key in destinos)) return
    e.preventDefault()
    // Com o mouse parado sobre o gráfico, quem manda agora é o teclado.
    explorando.current = false
    setEscolhido(limitar(destinos[e.key], ultimo))
  }

  return (
    <div>
      {leitura(indice)}
      <div
        ref={caixa}
        role="slider"
        tabIndex={0}
        aria-label={titulo}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={indice + 1}
        aria-valuetext={texto(indice)}
        className="relative cursor-ew-resize touch-pan-y rounded-2xl select-none"
        style={{ height: altura }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          seguir(e)
        }}
        onPointerMove={seguir}
        // No mouse, o destaque continua com o cursor até ele sair do gráfico.
        onPointerUp={(e) => e.pointerType !== 'mouse' && soltar()}
        onPointerLeave={soltar}
        onPointerCancel={soltar}
        onKeyDown={teclar}
      >
        <div
          ref={guia}
          aria-hidden
          className={`absolute top-0 left-0 ${yEm ? 'w-px bg-slate/50' : 'rounded-xl bg-sand/30'}`}
          style={{ height: altura - rodape, width: yEm ? undefined : faixa }}
        />
        <div aria-hidden className="desenho pointer-events-none absolute inset-0">
          {largura > 0 && children(largura)}
        </div>
        {yEm && (
          <div ref={bola} aria-hidden className="pointer-events-none absolute top-0 left-0">
            <span className="absolute size-4 -translate-1/2 rounded-full border-3 border-card bg-(--grafico) shadow-card" />
          </div>
        )}
      </div>
    </div>
  )
}

/** Mês e valor do ponto escolhido, sempre no mesmo lugar em vez de uma caixa sobre o gráfico. */
export function Leitura({ nome, texto, mini }: { nome: string; texto: string; mini?: boolean }) {
  return (
    <p className={`mb-2 flex ${mini ? 'flex-col text-xs' : 'flex-wrap items-baseline justify-between gap-x-3 text-sm'}`}>
      <span className="suave first-letter:uppercase">{nome}</span>
      <strong className="font-semibold tabular-nums">{texto}</strong>
    </p>
  )
}
