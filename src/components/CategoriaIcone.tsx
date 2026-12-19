import { Bitcoin, Building2, ChartCandlestick, Landmark, Layers } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Categoria } from '../types'

const ICONES: Record<Categoria, LucideIcon> = {
  'Renda Fixa': Landmark,
  Ações: ChartCandlestick,
  FIIs: Building2,
  Cripto: Bitcoin,
  Fundos: Layers,
}

export function CategoriaIcone({ categoria }: { categoria: Categoria }) {
  const Icone = ICONES[categoria]
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sand/60 text-slate">
      <Icone size={20} aria-hidden />
    </span>
  )
}
