import { formatarDecimal, formatarPct } from '../lib/format'
import { useContagem } from '../lib/useContagem'

/** Valor em destaque, com contagem animada e "R$" menor. */
export function MoneyText({ valor, oculto, className = '' }: { valor: number; oculto: boolean; className?: string }) {
  const animado = useContagem(valor)
  return (
    <span className={`font-bold tabular-nums ${className}`}>
      {!oculto && animado < 0 && '-'}
      <span className="text-[0.6em] font-semibold">R$</span> {oculto ? '••••' : formatarDecimal(Math.abs(animado))}
    </span>
  )
}

/** Recebe fração; mostra o "%" menor. */
export function PctText({ valor, className = '' }: { valor: number; className?: string }) {
  const animado = useContagem(valor)
  return (
    <span className={`font-bold tabular-nums ${className}`}>
      {formatarPct(animado).replace('%', '')}
      <span className="text-[0.6em] font-semibold">%</span>
    </span>
  )
}
