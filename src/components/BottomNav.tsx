import { ArrowLeftRight, ChartNoAxesColumn, Ellipsis, House, Wallet } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useArrasteOpcoes } from '../lib/useArrasteOpcoes'

const ITENS = [
  { para: '/', rotulo: 'Início', Icone: House },
  { para: '/carteira', rotulo: 'Carteira', Icone: Wallet },
  { para: '/financas', rotulo: 'Finanças', Icone: ArrowLeftRight },
  { para: '/desempenho', rotulo: 'Desempenho', Icone: ChartNoAxesColumn },
  { para: '/mais', rotulo: 'Mais', Icone: Ellipsis },
]
const MARGEM_PX = 8

export function BottomNav() {
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const atual = pathname.startsWith('/ativo/') ? '/carteira' : pathname.startsWith('/mais') ? '/mais' : pathname
  const { arraste, eventos } = useArrasteOpcoes(ITENS.length, MARGEM_PX, (i) => void navegar(ITENS[i].para))

  const selecionado = ITENS.findIndex((i) => i.para === atual)
  const destaque = arraste?.destino ?? selecionado

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-auto grid max-w-[360px] touch-pan-y grid-cols-5 rounded-full vidro p-2 select-none"
      {...eventos}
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
