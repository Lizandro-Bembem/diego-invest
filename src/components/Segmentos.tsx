import { useArrasteOpcoes } from '../lib/useArrasteOpcoes'

interface Props<T extends string> {
  rotulo: string
  opcoes: readonly { id: T; nome: string }[]
  valor: T
  onMudar: (id: T) => void
  className?: string
}

const MARGEM_PX = 5

/** Uma opção entre poucas: por toque, teclado ou arrastando de uma para outra. */
export function Segmentos<T extends string>({ rotulo, opcoes, valor, onMudar, className = '' }: Props<T>) {
  const selecionado = opcoes.findIndex((o) => o.id === valor)
  const escolher = (i: number) => i !== selecionado && onMudar(opcoes[i].id)
  const { arraste, eventos } = useArrasteOpcoes(opcoes.length, MARGEM_PX, escolher)
  const destaque = arraste?.destino ?? selecionado
  return (
    <div
      role="group"
      aria-label={rotulo}
      className={`relative grid touch-pan-y auto-cols-fr grid-flow-col rounded-full border border-sand/40 bg-sand/30 p-1 backdrop-blur-md select-none ${className}`}
      {...eventos}
    >
      <span
        aria-hidden
        className={`pilula absolute inset-y-1 left-1 rounded-full bg-ink transition-transform ease-out ${arraste ? 'duration-75' : 'duration-250'}`}
        style={{ width: `calc((100% - 0.5rem) / ${opcoes.length})`, transform: `translateX(${(arraste?.posicao ?? selecionado) * 100}%)` }}
      />
      {opcoes.map((o, i) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={i === selecionado}
          className={`relative min-h-11 min-w-0 rounded-full px-0.5 text-sm font-semibold transition-colors duration-200 max-[359px]:text-[0.8125rem] ${destaque === i ? 'text-cream' : 'text-slate hover:text-ink'}`}
          onClick={() => escolher(i)}
        >
          {o.nome}
        </button>
      ))}
    </div>
  )
}
