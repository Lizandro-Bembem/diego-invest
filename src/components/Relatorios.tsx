import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from 'recharts'
import { isoLocal } from '../lib/calc'
import { montarRelatorio } from '../lib/financas'
import type { Resumo, porCategoria } from '../lib/financas'
import { formatarCompacto, formatarData, formatarMoeda, formatarPct, formatarPctSinal } from '../lib/format'
import { useDados } from '../lib/store'
import { useHoje } from '../lib/useHoje'
import { useOcultos } from '../lib/useOcultos'
import { Card } from './Card'
import { Explorador } from './Explorador'
import { Olho } from './Olho'
import { RoscaDespesas } from './RoscaDespesas'
import { ResumoFluxo } from './ResumoFluxo'
import { SeletorPeriodo } from './SeletorPeriodo'
import type { Selecao } from './SeletorPeriodo'

export function Relatorios() {
  const { dados } = useDados()
  const hoje = isoLocal(useHoje())
  const [selecao, setSelecao] = useState<Selecao>({ tipo: 'mes', ref: hoje })
  const r = montarRelatorio(dados, selecao.tipo, selecao.ref, hoje)
  const aConfirmar = r.previstas.filter((o) => o.data <= hoje).length

  return (
    <>
      <SeletorPeriodo selecao={selecao} hoje={hoje} onMudar={setSelecao} />
      {aConfirmar > 0 && (
        <Link to="/financas" className="block rounded-2xl bg-sand/30 px-4 py-3 text-sm">
          Salários a confirmar neste período: {aConfirmar}. Eles só entram nos totais depois de registrados.{' '}
          <strong className="font-semibold text-gold-texto">Registrar</strong>
        </Link>
      )}
      {r.ocorrencias.length === 0 ? (
        <Card className="py-8 text-center">
          <h2 className="font-semibold">Sem movimentações neste período</h2>
          <p className="suave mt-2 mb-5 text-sm">
            Registre seu salário, outras receitas e despesas para o relatório aparecer. Você também pode navegar para outro período.
          </p>
          <Link to="/financas" className="btn-ink">
            Registrar receitas e despesas
          </Link>
        </Card>
      ) : (
        <>
          <Card>
            <ResumoFluxo resumo={r.resumo} />
          </Card>
          <Comparacao atual={r.resumo} anterior={r.resumoAnterior} trecho={r.emAndamento} datas={r.comparado} />
          <Card>
            <h2 className="mb-3 font-semibold">Evolução no período</h2>
            <GraficoFluxo key={`${selecao.tipo}${selecao.ref}`} dados={r.evolucao} />
          </Card>
          <RoscaDespesas key={`rosca${selecao.tipo}${selecao.ref}`} itens={r.despesasPorCategoria} total={r.resumo.despesas} />
          <Categorias titulo="Maiores receitas" itens={r.receitasPorCategoria} cor="var(--receita)" />
        </>
      )}
    </>
  )
}

interface PropsComparacao {
  atual: Resumo
  anterior?: Resumo
  trecho: boolean
  datas: { inicio: string; fim: string }
}

function Comparacao({ atual, anterior, trecho, datas }: PropsComparacao) {
  const { oculto } = useOcultos()
  const linhas = [
    ['Entrou', 'receitas'],
    ['Gasto', 'despesas'],
    ['Saldo', 'saldo'],
  ] as const
  return (
    <Card>
      <h2 className="font-semibold">Comparação com o período anterior</h2>
      <p className="suave mb-3 text-xs">
        {formatarData(datas.inicio)} a {formatarData(datas.fim)}
        {trecho && ', o mesmo número de dias'}
      </p>
      {!anterior ? (
        <p className="suave text-sm">Não há registros no período anterior para comparar.</p>
      ) : (
        <dl className="space-y-2 text-sm">
          {linhas.map(([nome, campo]) => {
            const diferenca = atual[campo] - anterior[campo]
            return (
              <div key={campo} className="flex items-baseline justify-between gap-3">
                <dt className="suave">{nome}</dt>
                <dd className="text-right">
                  <strong className="font-semibold">
                    {!oculto(campo) && diferenca > 0 && '+'}
                    {formatarMoeda(diferenca, oculto(campo))}
                  </strong>
                  {/* Percentual sobre base zero ou negativa não tem leitura útil. */}
                  {!oculto(campo) && anterior[campo] > 0 && <span className="suave"> ({formatarPctSinal(diferenca / anterior[campo])})</span>}
                  <span className="suave block text-xs">antes: {formatarMoeda(anterior[campo], oculto(campo))}</span>
                </dd>
              </div>
            )
          })}
        </dl>
      )}
    </Card>
  )
}

const EIXO_Y = 46
const EIXO_X = 30

function GraficoFluxo({ dados }: { dados: (Resumo & { rotulo: string; futuro: boolean })[] }) {
  const id = useId()
  const { oculto } = useOcultos()
  // Com qualquer um dos três escondido, a escala não pode entregar o valor.
  const semEscala = oculto('receitas') || oculto('despesas') || oculto('saldo')
  const valor = (d: Resumo, campo: keyof Resumo) => formatarMoeda(d[campo], oculto(campo))
  const texto = (i: number) => {
    const d = dados[i]
    if (d.futuro) return `${d.rotulo}, ainda não chegou`
    return `${d.rotulo}: entrou ${valor(d, 'receitas')}, gasto ${valor(d, 'despesas')}, saldo ${valor(d, 'saldo')}`
  }
  const eixo = { tickLine: false, axisLine: false, tick: { fill: 'var(--slate)', fontSize: 11 } }
  return (
    <figure>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-sm bg-(--receita)" /> + Entrou
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-sm bg-[repeating-linear-gradient(45deg,var(--despesa)_0_2px,var(--card)_2px_4px)] ring-1 ring-(--despesa)" />{' '}
          − Gasto (listrado)
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 bg-ink" /> = Saldo (linha)
        </li>
      </ul>
      <Explorador
        titulo="Entradas, gastos e saldo"
        total={dados.length}
        inicial={dados.findLastIndex((d) => !d.futuro)}
        altura={210}
        esquerda={EIXO_Y}
        direita={4}
        rodape={EIXO_X}
        texto={texto}
        leitura={(i) => (
          <div className="mb-2 min-h-14 text-xs">
            <strong className="block text-sm font-semibold first-letter:uppercase">{dados[i].rotulo}</strong>
            {dados[i].futuro ? (
              <span className="suave">Ainda não chegou.</span>
            ) : (
              <span className="flex flex-wrap gap-x-3 font-semibold tabular-nums">
                <span className="text-up-texto">+ {valor(dados[i], 'receitas')}</span>
                <span className="text-down-texto">− {valor(dados[i], 'despesas')}</span>
                <span>= {valor(dados[i], 'saldo')}</span>
              </span>
            )}
          </div>
        )}
      >
        {(largura) => (
          <ComposedChart width={largura} height={210} data={dados} margin={{ top: 6, right: 4, bottom: 0, left: 0 }} barGap={2} barCategoryGap="20%" accessibilityLayer={false}>
            <defs>
              <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill="var(--despesa)" fillOpacity="0.35" />
                <rect width="2.5" height="5" fill="var(--despesa)" />
              </pattern>
            </defs>
            <XAxis dataKey="rotulo" height={EIXO_X} interval={0} {...eixo} />
            <YAxis width={EIXO_Y} tick={semEscala ? false : eixo.tick} tickLine={false} axisLine={false} tickCount={5} tickFormatter={formatarCompacto} />
            <ReferenceLine y={0} stroke="var(--sand)" />
            <Bar isAnimationActive={false} dataKey="receitas" fill="var(--receita)" radius={[5, 5, 0, 0]} maxBarSize={22} />
            <Bar isAnimationActive={false} dataKey="despesas" fill={`url(#${id})`} stroke="var(--despesa)" radius={[5, 5, 0, 0]} maxBarSize={22} />
            <Line isAnimationActive={false} dataKey={(d: { futuro: boolean; saldo: number }) => (d.futuro ? null : d.saldo)} type="linear" stroke="var(--ink)" strokeWidth={2} dot={{ r: 3, fill: 'var(--card)' }} />
          </ComposedChart>
        )}
      </Explorador>
      <figcaption className="sr-only">Gráfico de entradas, gastos e saldo. Os valores estão na tabela a seguir.</figcaption>
      <details className="mt-2">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-gold-texto">Ver valores em tabela</summary>
        <table className="w-full text-right text-xs tabular-nums">
          <caption className="sr-only">Entradas, gastos e saldo por parte do período</caption>
          <thead>
            <tr className="suave">
              <th scope="col" className="py-2 text-left font-semibold">
                Data
              </th>
              <th scope="col" className="font-semibold">
                Entrou
              </th>
              <th scope="col" className="font-semibold">
                Gasto
              </th>
              <th scope="col" className="font-semibold">
                Saldo
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/40">
            {dados.map((d) => (
              <tr key={d.rotulo}>
                <th scope="row" className="py-2 text-left font-medium">
                  {d.rotulo}
                </th>
                <td>{d.futuro ? '—' : valor(d, 'receitas')}</td>
                <td>{d.futuro ? '—' : valor(d, 'despesas')}</td>
                <td>{d.futuro ? '—' : valor(d, 'saldo')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

interface PropsCategorias {
  titulo: string
  itens: ReturnType<typeof porCategoria>
  cor: string
}

function Categorias({ titulo, itens, cor }: PropsCategorias) {
  const { oculto } = useOcultos()
  return (
    <Card>
      <h2 className="mb-3 font-semibold">{titulo}</h2>
      {itens.length === 0 && <p className="suave text-sm">Nenhum registro neste período.</p>}
      <ul className="space-y-3">
        {itens.slice(0, 5).map((c) => (
          <li key={c.categoria} className="text-sm">
            <div className="flex items-center justify-between gap-3">
              <span>{c.categoria}</span>
              <span className="flex items-center gap-1 whitespace-nowrap">
                <strong className="font-semibold">{formatarMoeda(c.valor, oculto(`categoria:${c.categoria}`))}</strong>
                <span className="suave">{formatarPct(c.pct)}</span>
                <Olho className="-my-1 -mr-3" chave={`categoria:${c.categoria}`} nome={`total de ${c.categoria}`} />
              </span>
            </div>
            <div aria-hidden className="h-2 rounded-full bg-sand/30">
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${c.pct * 100}%`, background: cor }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
