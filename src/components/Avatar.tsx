import { User } from 'lucide-react'
import { iniciais } from '../lib/format'
import { useDados } from '../lib/store'

/** Foto, iniciais ou ícone, nesta ordem. O nome acessível fica com quem usa. */
export function Avatar({ className = 'size-11 text-sm' }: { className?: string }) {
  const { foto, nomeUsuario } = useDados().dados.config
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate font-semibold text-cream ${className}`}
    >
      {foto ? <img src={foto} alt="" className="size-full object-cover" /> : nomeUsuario ? iniciais(nomeUsuario) : <User className="size-1/2" />}
    </span>
  )
}
