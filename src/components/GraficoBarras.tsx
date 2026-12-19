import { useId } from 'react'
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export interface Barra {
  rotulo: string
  valor: number
}

interface Props<T extends Barra> {
  dados: T[]
  /** Descreve o gráfico para leitores de tela. */
  titulo: string
  altura: number
  /** Texto do tooltip, também usado na versão em texto do gráfico. */
  descrever: (barra: T) => string
  /** Sem eixos, para os cards pequenos. */
  mini?: boolean
  /** Mostra o eixo Y com este formato. */
  formatarEixo?: (v: number) => string
}

export function GraficoBarras<T extends Barra>({ dados, titulo, altura, descrever, mini, formatarEixo }: Props<T>) {
  const id = useId()
  const barras = dados.map((d) => ({ ...d, texto: descrever(d), fill: d.valor < 0 ? 'var(--grafico-negativo)' : `url(#${id})` }))
  const eixo = { tickLine: false, axisLine: false, tick: { fill: 'var(--slate)', fontSize: 12 } }
  return (
    <figure>
      <figcaption className="sr-only">
        {titulo}: {barras.map((b) => `${b.rotulo}, ${b.texto}`).join('; ')}
      </figcaption>
      <div aria-hidden>
        <ResponsiveContainer width="100%" height={altura} initialDimension={{ width: 1, height: altura }}>
          <BarChart data={barras} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap="22%" accessibilityLayer={false}>
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="var(--grafico)" />
                <stop offset="1" stopColor="var(--grafico-base)" stopOpacity={0.35} />
              </linearGradient>
            </defs>
            {!mini && <XAxis dataKey="rotulo" {...eixo} />}
            {formatarEixo && <YAxis width={44} tickCount={4} tickFormatter={formatarEixo} {...eixo} />}
            {barras.some((b) => b.valor < 0) && <ReferenceLine y={0} stroke="var(--sand)" />}
            <Tooltip
              cursor={{ fill: 'var(--sand)', fillOpacity: 0.25 }}
              wrapperStyle={{ zIndex: 10 }}
              allowEscapeViewBox={{ x: false, y: true }}
              content={({ active, label, payload }) => {
                const barra = barras.find((b) => b === payload?.[0]?.payload)
                return active && barra ? <Dica titulo={mini ? barra.rotulo : String(label)} texto={barra.texto} /> : null
              }}
            />
            <Bar dataKey="valor" radius={mini ? [4, 4, 0, 0] : [10, 10, 0, 0]} maxBarSize={44} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

export function Dica({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="rounded-2xl bg-ink px-3 py-2 text-xs whitespace-nowrap text-cream">
      <span className="block opacity-80">{titulo}</span>
      <strong className="font-semibold">{texto}</strong>
    </div>
  )
}
