import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function Cabecalho({ titulo, voltar, acao }: { titulo: string; voltar?: string; acao?: ReactNode }) {
  return (
    <header className="flex min-h-11 items-center gap-3">
      {voltar && (
        <Link to={voltar} className="btn-icone" aria-label="Voltar">
          <ChevronLeft size={22} aria-hidden />
        </Link>
      )}
      <h1 className="min-w-0 flex-1 truncate text-xl font-semibold">{titulo}</h1>
      {acao}
    </header>
  )
}
