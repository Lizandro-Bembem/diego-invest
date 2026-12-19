import { Eye, EyeOff } from 'lucide-react'
import { useOcultos } from '../lib/useOcultos'

/** Mostra ou esconde um único valor. `nome` completa a ação: "Ocultar patrimônio". */
export function Olho({ chave, nome, className = '' }: { chave: string; nome: string; className?: string }) {
  const { oculto, alternar } = useOcultos()
  const escondido = oculto(chave)
  const Icone = escondido ? EyeOff : Eye
  return (
    <button
      type="button"
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full text-slate transition hover:text-ink active:scale-90 ${className}`}
      aria-label={`${escondido ? 'Mostrar' : 'Ocultar'} ${nome}`}
      onClick={() => alternar(chave)}
    >
      <Icone size={18} aria-hidden />
    </button>
  )
}
