import { ChevronLeft, ChevronRight } from 'lucide-react'
import { moverPeriodo, periodoDe, TIPOS_PERIODO } from '../lib/financas'
import type { TipoPeriodo } from '../lib/financas'
import { formatarData } from '../lib/format'

const NOMES: Record<TipoPeriodo, string> = { semana: 'Semana', mes: 'Mês', ano: 'Ano' }
const ARTIGO: Record<TipoPeriodo, [string, string]> = {
  semana: ['Semana anterior', 'Próxima semana'],
  mes: ['Mês anterior', 'Próximo mês'],
  ano: ['Ano anterior', 'Próximo ano'],
}

export interface Selecao {
  tipo: TipoPeriodo
  ref: string
}

export function SeletorPeriodo({ selecao, hoje, onMudar }: { selecao: Selecao; hoje: string; onMudar: (s: Selecao) => void }) {
  const { tipo, ref } = selecao
  const { inicio, fim } = periodoDe(tipo, ref)
  const mover = (n: number) => onMudar({ tipo, ref: moverPeriodo(tipo, ref, n) })
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Tipo de período" className="seg">
        {TIPOS_PERIODO.map((t) => (
          <button key={t} type="button" aria-pressed={tipo === t} onClick={() => onMudar({ tipo: t, ref: hoje })}>
            {NOMES[t]}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn-icone" aria-label={ARTIGO[tipo][0]} onClick={() => mover(-1)}>
          <ChevronLeft size={20} aria-hidden />
        </button>
        <p aria-live="polite" className="text-center text-sm font-semibold">
          {formatarData(inicio)} a {formatarData(fim)}
          {fim >= hoje && <span className="suave block text-xs font-medium">Em andamento, contado até hoje</span>}
        </p>
        <button
          type="button"
          className="btn-icone disabled:cursor-not-allowed disabled:opacity-40"
          aria-label={ARTIGO[tipo][1]}
          disabled={fim >= hoje}
          onClick={() => mover(1)}
        >
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>
    </div>
  )
}
