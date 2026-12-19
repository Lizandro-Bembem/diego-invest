import { formatarPct } from '../lib/format'

/** `valor` é uma fração de 0 a 1. */
export function ProgressBar({ valor, emQueda, rotulo }: { valor: number; emQueda: boolean; rotulo: string }) {
  const cor = valor >= 1 ? 'bg-up' : emQueda ? 'bg-down' : 'bg-gold'
  // Arredonda para baixo: 99,97% não pode aparecer como 100%.
  const texto = formatarPct(Math.floor(valor * 1000) / 1000)
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.floor(valor * 100)}
        className="h-1.5 flex-1 rounded-full bg-sand/40 pr-3"
      >
        <div className={`relative h-full rounded-full transition-[width] duration-700 ${cor}`} style={{ width: `${valor * 100}%` }}>
          <span className={`absolute top-1/2 -right-3 size-3 -translate-y-1/2 rounded-full ring-2 ring-card ${cor}`} />
        </div>
      </div>
      <span className="text-xs font-semibold text-slate">{texto}</span>
    </div>
  )
}
