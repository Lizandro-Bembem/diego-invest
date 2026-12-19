import type { Status } from '../types'

const CORES = {
  up: 'bg-up/15 text-up-texto',
  neutro: 'bg-slate/10 text-slate',
  down: 'bg-down/12 text-down-texto',
}
const TOM: Record<Status | 'No ritmo' | 'Atrasado', keyof typeof CORES> = {
  'Em alta': 'up',
  'No ritmo': 'up',
  Estável: 'neutro',
  'Em queda': 'down',
  Atrasado: 'down',
}

/** Sem `texto`, mostra o próprio status. */
export function StatusChip({ status, texto }: { status: keyof typeof TOM; texto?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${CORES[TOM[status]]}`}
    >
      {texto ?? (
        <>
          <span aria-hidden className="size-1.5 rounded-full bg-current" />
          {status}
        </>
      )}
    </span>
  )
}
