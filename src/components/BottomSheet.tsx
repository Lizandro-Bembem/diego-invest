import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'

interface Props {
  titulo: string
  onFechar: () => void
  children: ReactNode
  /** Centralizado na tela, para confirmações. */
  modal?: boolean
}

/** <dialog> nativo: prende o foco, fecha com Esc e bloqueia o fundo. Monte só enquanto estiver aberto. */
export function BottomSheet({ titulo, onFechar, children, modal }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()

  useEffect(() => {
    const anterior = document.activeElement
    ref.current?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
      if (anterior instanceof HTMLElement) anterior.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={onFechar}
      onMouseDown={(e) => e.target === e.currentTarget && onFechar()}
      className={`mx-auto w-full max-w-[430px] overflow-y-auto bg-cream text-ink ${
        modal ? 'my-auto max-w-[min(370px,calc(100%-2rem))] rounded-[28px]' : 'mt-auto mb-0 max-h-[90dvh] rounded-t-[28px]'
      }`}
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 id={idTitulo} className="text-lg font-semibold">
            {titulo}
          </h2>
          <button type="button" className="btn-icone" aria-label="Fechar" onClick={onFechar}>
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

interface PropsConfirmar {
  titulo: string
  texto: string
  acao: string
  onConfirmar: () => void
  onFechar: () => void
}

export function Confirmar({ titulo, texto, acao, onConfirmar, onFechar }: PropsConfirmar) {
  return (
    <BottomSheet modal titulo={titulo} onFechar={onFechar}>
      <p className="suave text-sm">{texto}</p>
      <div className="mt-5 flex gap-3">
        <button type="button" className="btn-claro flex-1" onClick={onFechar}>
          Cancelar
        </button>
        <button type="button" className="btn-perigo flex-1" onClick={onConfirmar}>
          {acao}
        </button>
      </div>
    </BottomSheet>
  )
}
