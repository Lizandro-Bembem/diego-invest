import { useId } from 'react'
import { criarCurva } from '../lib/curva'
import { Explorador, Leitura } from './Explorador'

interface Props {
  titulo: string
  /** Pelo menos dois pontos. */
  dados: { rotulo: string; nome: string; valor: number }[]
  altura: number
  formatar: (v: number) => string
}

const MARGEM = 26
const TOPO = 12
const RODAPE = 28

export function GraficoLinha({ titulo, dados, altura, formatar }: Props) {
  const id = useId()
  const valores = dados.map((d) => d.valor)
  // Não parte do zero, para a variação ficar visível.
  const min = Math.min(...valores) * 0.95
  const amplitude = Math.max(...valores) - min || 1
  const base = altura - RODAPE
  const ys = valores.map((v) => TOPO + (1 - (v - min) / amplitude) * (base - TOPO))
  const texto = (i: number) => `${dados[i].nome}, ${formatar(dados[i].valor)}`

  return (
    <figure>
      <figcaption className="sr-only">
        {titulo}: {dados.map((_, i) => texto(i)).join('; ')}
      </figcaption>
      <Explorador
        titulo={titulo}
        total={dados.length}
        altura={altura}
        esquerda={MARGEM}
        direita={MARGEM}
        rodape={RODAPE}
        yEm={criarCurva(ys, (i) => i).em}
        texto={texto}
        leitura={(i) => <Leitura nome={dados[i].nome} texto={formatar(dados[i].valor)} />}
      >
        {(largura) => {
          const x = (i: number) => MARGEM + (i / (dados.length - 1)) * (largura - 2 * MARGEM)
          const { traco } = criarCurva(ys, x)
          // Só os rótulos que cabem, sempre incluindo o mês mais recente.
          const salto = Math.ceil((dados.length * 46) / (largura - 2 * MARGEM))
          return (
            <svg width={largura} height={altura} className="revelar">
              <defs>
                <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="var(--grafico)" stopOpacity={0.5} />
                  <stop offset="1" stopColor="var(--grafico-base)" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <path d={`${traco}L${x(dados.length - 1)},${base}L${x(0)},${base}Z`} fill={`url(#${id})`} />
              <path d={traco} fill="none" stroke="var(--grafico)" strokeWidth={2.5} strokeLinecap="round" />
              {dados.map((d, i) =>
                (dados.length - 1 - i) % salto === 0 ? (
                  <text key={i} x={x(i)} y={altura - 8} textAnchor="middle" fontSize={12} fill="var(--slate)">
                    {d.rotulo}
                  </text>
                ) : null,
              )}
            </svg>
          )
        }}
      </Explorador>
    </figure>
  )
}
