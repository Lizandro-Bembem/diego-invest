import { ArrowLeftRight, ChartNoAxesColumn, Ellipsis, House, Wallet } from 'lucide-react'
import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

const ITENS = [
  { para: '/', rotulo: 'Início', Icone: House },
  { para: '/carteira', rotulo: 'Carteira', Icone: Wallet },
  { para: '/financas', rotulo: 'Finanças', Icone: ArrowLeftRight },
  { para: '/desempenho', rotulo: 'Desempenho', Icone: ChartNoAxesColumn },
  { para: '/mais', rotulo: 'Mais', Icone: Ellipsis },
]
const ULTIMO = ITENS.length - 1
/** Abaixo disto ainda é um toque. */
const INICIO_ARRASTE_PX = 8
/** Um gesto curto, mas claro, já leva à opção ao lado. */
const GESTO_CURTO_PX = 24
const MARGEM_PX = 8

export function BottomNav() {
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const atual = pathname.startsWith('/ativo/') ? '/carteira' : pathname.startsWith('/mais') ? '/mais' : pathname
  const gesto = useRef({ x: 0, arrastou: false })
  const [arraste, setArraste] = useState<{ posicao: number; destino: number }>()

  const selecionado = ITENS.findIndex((i) => i.para === atual)
  const destaque = arraste?.destino ?? selecionado

  function mover(e: PointerEvent<HTMLElement>) {
    if (e.buttons === 0) return
    const { x, arrastou } = gesto.current
    if (!arrastou && Math.abs(e.clientX - x) < INICIO_ARRASTE_PX) return
    if (!arrastou) e.currentTarget.setPointerCapture(e.pointerId)
    gesto.current.arrastou = true
    const { left, width } = e.currentTarget.getBoundingClientRect()
    const em = (cx: number) => {
      const p = ((cx - left - MARGEM_PX) / (width - 2 * MARGEM_PX)) * ITENS.length - 0.5
      return Math.min(Math.max(p, 0), ULTIMO)
    }
    const posicao = em(e.clientX)
    const origem = Math.round(em(x))
    let destino = Math.round(posicao)
    if (destino === origem && Math.abs(e.clientX - x) >= GESTO_CURTO_PX) {
      destino = Math.min(Math.max(origem + Math.sign(e.clientX - x), 0), ULTIMO)
    }
    setArraste({ posicao, destino })
  }
  function soltar() {
    // Depois do clique que o navegador dispara junto com o soltar.
    setTimeout(() => (gesto.current.arrastou = false))
    if (arraste) void navegar(ITENS[arraste.destino].para)
    setArraste(undefined)
  }

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-auto grid max-w-[360px] touch-pan-y grid-cols-5 rounded-full vidro p-2 select-none"
      onPointerDown={(e) => {
        gesto.current = { x: e.clientX, arrastou: false }
      }}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={() => setArraste(undefined)}
      onDragStart={(e) => e.preventDefault()}
      // Soltar o arraste não pode valer também como toque.
      onClickCapture={(e) => gesto.current.arrastou && e.preventDefault()}
    >
      <span
        aria-hidden
        className={`absolute inset-y-2 left-2 flex w-[calc((100%-1rem)/5)] justify-center transition-transform ease-out ${arraste ? 'duration-75' : 'duration-300'}`}
        style={{ transform: `translateX(${(arraste?.posicao ?? selecionado) * 100}%)` }}
      >
        <span className="pilula size-12 rounded-full bg-ink" />
      </span>
      {ITENS.map(({ para, rotulo, Icone }, i) => (
        <Link
          key={para}
          to={para}
          aria-label={rotulo}
          aria-current={atual === para ? 'page' : undefined}
          className={`relative mx-auto flex size-12 items-center justify-center rounded-full transition-colors duration-200 active:scale-90 ${destaque === i ? 'text-cream' : 'text-slate hover:text-ink'}`}
        >
          <Icone size={22} aria-hidden className="icone-nav" />
        </Link>
      ))}
    </nav>
  )
}
