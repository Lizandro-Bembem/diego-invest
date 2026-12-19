import { useId, useState } from 'react'
import type { porCategoria } from '../lib/financas'
import { formatarMoeda, formatarPct } from '../lib/format'
import { fatiar, pontoEm, tracoFatia } from '../lib/rosca'
import { useOcultos } from '../lib/useOcultos'
import { CATEGORIAS_DESPESA } from '../types'
import { Card } from './Card'
import { Olho } from './Olho'

const EXTERNO = 108
const INTERNO = 74
const MEIO = (EXTERNO + INTERNO) / 2
/** Abaixo disto o número não cabe na fatia; a legenda continua mostrando. */
const MINIMO_COM_NUMERO = 0.038

/** A cor é da categoria, não da posição: continua a mesma ao trocar de período. */
const corDe = (categoria: string) => {
  const i = CATEGORIAS_DESPESA.findIndex((c) => c === categoria)
  // "Outras despesas" e categorias vindas de um backup ficam em cinza.
  return i >= 0 && i < CATEGORIAS_DESPESA.length - 1 ? `var(--gasto-${i + 1})` : 'var(--gasto-outros)'
}

export function RoscaDespesas({ itens, total }: { itens: ReturnType<typeof porCategoria>; total: number }) {
  const id = useId()
  const { oculto } = useOcultos()
  const [escolhida, setEscolhida] = useState<string>()
  const atual = itens.find((i) => i.categoria === escolhida)
  const fatias = fatiar(itens.map((i) => i.valor))
  const alternar = (categoria: string) => setEscolhida((antes) => (antes === categoria ? undefined : categoria))
  const valorDe = (categoria: string, valor: number) => formatarMoeda(valor, oculto(`categoria:${categoria}`))

  return (
    <Card>
      <h2 className="font-semibold">Maiores despesas</h2>
      {itens.length === 0 ? (
        <p className="suave mt-2 text-sm">Nenhuma despesa registrada neste período.</p>
      ) : (
        <>
          <p className="suave mb-3 text-xs">Toque numa fatia ou na legenda para ver a categoria.</p>
          <div className="relative mx-auto max-w-64">
            {/* A legenda abaixo traz os mesmos dados e controles para teclado e leitores de tela. */}
            <svg viewBox="-120 -120 240 240" className="block w-full" aria-hidden>
              <mask id={id} maskUnits="userSpaceOnUse" x="-120" y="-120" width="240" height="240">
                <circle r="80" fill="none" stroke="#fff" strokeWidth="80" pathLength="1" transform="rotate(-90)" className="girar" />
              </mask>
              <g mask={`url(#${id})`}>
                {itens.map(({ categoria, pct }, i) => {
                  const ativa = categoria === atual?.categoria
                  const { x, y } = pontoEm((fatias[i].inicio + fatias[i].fim) / 2, MEIO)
                  return (
                    <g
                      key={categoria}
                      data-categoria={categoria}
                      className="cursor-pointer transition-opacity duration-200"
                      opacity={atual && !ativa ? 0.4 : 1}
                      onClick={() => alternar(categoria)}
                    >
                      <path
                        d={tracoFatia(fatias[i], INTERNO, ativa ? EXTERNO + 8 : EXTERNO)}
                        fill={corDe(categoria)}
                        stroke="var(--card)"
                        strokeWidth={itens.length > 1 ? 2.5 : 0}
                      />
                      {pct >= MINIMO_COM_NUMERO && (
                        <>
                          <circle cx={x} cy={y} r="10" fill="var(--card)" />
                          <text x={x} y={y} dy="0.36em" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">
                            {i + 1}
                          </text>
                        </>
                      )}
                    </g>
                  )
                })}
              </g>
            </svg>
            <div aria-live="polite" className="pointer-events-none absolute inset-0 m-auto flex size-[54%] flex-col items-center justify-center text-center">
              <span className="suave text-xs leading-tight break-words">{atual?.categoria ?? 'Total gasto'}</span>
              <strong className="text-base leading-tight font-bold tabular-nums">
                {atual ? valorDe(atual.categoria, atual.valor) : formatarMoeda(total, oculto('despesas'))}
              </strong>
              <span className="suave text-xs">{atual ? `${formatarPct(atual.pct)} do total` : `${itens.length} ${itens.length === 1 ? 'categoria' : 'categorias'}`}</span>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-sand/40 text-sm">
            {itens.map(({ categoria, valor, pct }, i) => (
              <li key={categoria} className="flex items-center">
                <button
                  type="button"
                  aria-pressed={categoria === atual?.categoria}
                  className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-xl py-1 text-left aria-pressed:bg-sand/25 aria-pressed:px-2"
                  onClick={() => alternar(categoria)}
                >
                  <span aria-hidden className="size-3.5 shrink-0 rounded-sm" style={{ background: corDe(categoria) }} />
                  <span aria-hidden className="w-3 shrink-0 text-xs font-bold">
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2">
                    <span className="min-w-0 break-words">{categoria}</span>
                    <span className="ml-auto text-right whitespace-nowrap tabular-nums">
                      <strong className="block font-semibold">{valorDe(categoria, valor)}</strong>
                      <span className="suave block text-xs">{formatarPct(pct)}</span>
                    </span>
                  </span>
                </button>
                <Olho className="-mr-3" chave={`categoria:${categoria}`} nome={`total de ${categoria}`} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}
