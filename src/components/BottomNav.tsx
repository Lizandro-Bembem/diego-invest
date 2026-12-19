import { ArrowLeftRight, ChartNoAxesColumn, Ellipsis, House, Wallet } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

const ITENS = [
  { para: '/', rotulo: 'Início', Icone: House },
  { para: '/carteira', rotulo: 'Carteira', Icone: Wallet },
  { para: '/financas', rotulo: 'Finanças', Icone: ArrowLeftRight },
  { para: '/desempenho', rotulo: 'Desempenho', Icone: ChartNoAxesColumn },
  { para: '/mais', rotulo: 'Mais', Icone: Ellipsis },
]

export function BottomNav() {
  const { pathname } = useLocation()
  const atual = pathname.startsWith('/ativo/') ? '/carteira' : pathname.startsWith('/mais') ? '/mais' : pathname
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-[360px] justify-around rounded-full vidro p-2"
    >
      {ITENS.map(({ para, rotulo, Icone }) => (
        <Link
          key={para}
          to={para}
          aria-label={rotulo}
          aria-current={atual === para ? 'page' : undefined}
          className="flex size-12 items-center justify-center rounded-full text-slate transition duration-300 hover:text-ink active:scale-90 aria-[current=page]:bg-ink aria-[current=page]:text-cream"
        >
          <Icone size={22} aria-hidden className="icone-nav" />
        </Link>
      ))}
    </nav>
  )
}
