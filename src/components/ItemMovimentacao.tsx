import { ArrowDownLeft, ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react'
import { NOMES_TIPO, formatarData, formatarMoeda } from '../lib/format'
import type { Movimentacao } from '../types'

export function ItemMovimentacao({ mov, oculto, nomeAtivo }: { mov: Movimentacao; oculto: boolean; nomeAtivo?: string }) {
  const perda = mov.valor < 0
  const Icone = { aporte: ArrowDownLeft, resgate: ArrowUpRight, rendimento: perda ? TrendingDown : TrendingUp }[mov.tipo]
  const cor = mov.tipo !== 'rendimento' ? '' : perda ? 'text-down-texto' : 'text-up-texto'
  const sinal = mov.tipo === 'resgate' ? '-' : perda ? '' : '+'
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand/40 text-slate">
        <Icone size={18} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{nomeAtivo ?? NOMES_TIPO[mov.tipo]}</p>
        <p className="suave text-xs">
          {nomeAtivo && `${NOMES_TIPO[mov.tipo]} · `}
          {formatarData(mov.data)}
        </p>
      </div>
      <span className={`text-sm font-semibold whitespace-nowrap ${cor}`}>
        {!oculto && sinal}
        {formatarMoeda(mov.valor, oculto)}
      </span>
    </li>
  )
}
