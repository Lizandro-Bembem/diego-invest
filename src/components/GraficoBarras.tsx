import { useId } from 'react'
import { Bar, BarChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import { Explorador, Leitura } from './Explorador'

export interface Barra {
  rotulo: string
  /** Mês por extenso, com o ano. */
  nome: string
  valor: number
}

interface Props<T extends Barra> {
  dados: T[]
  /** Descreve o gráfico para leitores de tela. */
  titulo: string
  altura: number
  /** Texto do ponto escolhido, também usado na versão em texto do gráfico. */
  descrever: (barra: T) => string
  /** Sem eixos, para os cards pequenos. */
  mini?: boolean
  /** Mostra o eixo Y com este formato. */
  formatarEixo?: (v: number) => string
  /** Ponto mostrado ao abrir; sem ele, o último. */
  inicial?: number
}

const EIXO_X = 30
const EIXO_Y = 44

export function GraficoBarras<T extends Barra>({ dados, titulo, altura, descrever, mini, formatarEixo, inicial }: Props<T>) {
  const id = useId()
  const barras = dados.map((d) => ({ ...d, fill: d.valor < 0 ? 'var(--grafico-negativo)' : `url(#${id})` }))
  const eixo = { tickLine: false, axisLine: false, tick: { fill: 'var(--slate)', fontSize: 12 } }
  const texto = (i: number) => `${dados[i].nome}, ${descrever(dados[i])}`
  return (
    <figure>
      <figcaption className="sr-only">
        {titulo}: {dados.map((_, i) => texto(i)).join('; ')}
      </figcaption>
      <Explorador
        titulo={titulo}
        total={dados.length}
        inicial={inicial}
        altura={altura}
        esquerda={formatarEixo ? EIXO_Y : 0}
        rodape={mini ? 0 : EIXO_X}
        texto={texto}
        leitura={(i) => <Leitura mini={mini} nome={dados[i].nome} texto={descrever(dados[i])} />}
      >
        {(largura) => (
          <BarChart width={largura} height={altura} data={barras} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap="22%" accessibilityLayer={false}>
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="var(--grafico)" />
                <stop offset="1" stopColor="var(--grafico-base)" stopOpacity={0.35} />
              </linearGradient>
            </defs>
            {!mini && <XAxis dataKey="rotulo" height={EIXO_X} interval="equidistantPreserveStart" {...eixo} />}
            {formatarEixo && <YAxis width={EIXO_Y} tickCount={4} tickFormatter={formatarEixo} {...eixo} />}
            {barras.some((b) => b.valor < 0) && <ReferenceLine y={0} stroke="var(--sand)" />}
            <Bar dataKey="valor" radius={mini ? [4, 4, 0, 0] : [8, 8, 0, 0]} maxBarSize={44} isAnimationActive={false} />
          </BarChart>
        )}
      </Explorador>
    </figure>
  )
}
