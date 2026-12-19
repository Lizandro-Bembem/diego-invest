import { formatarDecimal, formatarPct } from '../lib/format'
import { useDados } from '../lib/store'
import { useContagem } from '../lib/useContagem'

/** Valor em destaque, com contagem animada e "R$" menor. Respeita a opção de ocultar valores. */
export function MoneyText({ valor, className = '' }: { valor: number; className?: string }) {
  const { ocultarValores } = useDados().dados.config
  const animado = useContagem(valor)
  return (
    <span className={`font-bold tabular-nums ${className}`}>
      {!ocultarValores && animado < 0 && '-'}
      <span className="text-[0.6em] font-semibold">R$</span> {ocultarValores ? '••••' : formatarDecimal(Math.abs(animado))}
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
