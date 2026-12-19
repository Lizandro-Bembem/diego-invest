import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { isoLocal } from '../lib/calc'
import { montarRelatorio } from '../lib/financas'
import type { Resumo, porCategoria } from '../lib/financas'
import { formatarCompacto, formatarData, formatarMoeda, formatarPct, formatarPctSinal } from '../lib/format'
import { useDados } from '../lib/store'
import { Card } from './Card'
import { ResumoFluxo } from './ResumoFluxo'
import { SeletorPeriodo } from './SeletorPeriodo'
import type { Selecao } from './SeletorPeriodo'

export function Relatorios() {
  const { dados } = useDados()
  const oculto = dados.config.ocultarValores
  const hoje = isoLocal(new Date())
  const [selecao, setSelecao] = useState<Selecao>({ tipo: 'mes', ref: hoje })
  const r = montarRelatorio(dados, selecao.tipo, selecao.ref, hoje)

  return (
    <>
      <SeletorPeriodo selecao={selecao} hoje={hoje} onMudar={setSelecao} />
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
          <Comparacao atual={r.resumo} anterior={r.resumoAnterior} trecho={r.emAndamento} datas={r.comparado} oculto={oculto} />
          <Card>
            <h2 className="mb-3 font-semibold">Evolução no período</h2>
            <GraficoFluxo key={`${selecao.tipo}${selecao.ref}`} dados={r.evolucao} oculto={oculto} />
          </Card>
          <Categorias titulo="Maiores despesas" itens={r.despesasPorCategoria} cor="var(--despesa)" oculto={oculto} />
          <Categorias titulo="Maiores receitas" itens={r.receitasPorCategoria} cor="var(--receita)" oculto={oculto} />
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
  oculto: boolean
}

function Comparacao({ atual, anterior, trecho, datas, oculto }: PropsComparacao) {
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
                    {!oculto && diferenca > 0 && '+'}
                    {formatarMoeda(diferenca, oculto)}
                  </strong>
                  {/* Percentual sobre base zero ou negativa não tem leitura útil. */}
                  {anterior[campo] > 0 && <span className="suave"> ({formatarPctSinal(diferenca / anterior[campo])})</span>}
                  <span className="suave block text-xs">antes: {formatarMoeda(anterior[campo], oculto)}</span>
                </dd>
              </div>
            )
          })}
        </dl>
      )}
    </Card>
  )
}

function GraficoFluxo({ dados, oculto }: { dados: (Resumo & { rotulo: string; futuro: boolean })[]; oculto: boolean }) {
  const id = useId()
  const valor = (v: number) => formatarMoeda(v, oculto)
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
      <div aria-hidden>
        <ResponsiveContainer width="100%" height={210} initialDimension={{ width: 1, height: 210 }}>
          <ComposedChart data={dados} margin={{ top: 6, right: 4, bottom: 0, left: 0 }} barGap={2} barCategoryGap="20%" accessibilityLayer={false}>
            <defs>
              <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill="var(--despesa)" fillOpacity="0.35" />
                <rect width="2.5" height="5" fill="var(--despesa)" />
              </pattern>
            </defs>
            <XAxis dataKey="rotulo" interval={0} {...eixo} />
            <YAxis width={oculto ? 1 : 46} tick={oculto ? false : eixo.tick} tickLine={false} axisLine={false} tickCount={5} tickFormatter={formatarCompacto} />
            <ReferenceLine y={0} stroke="var(--sand)" />
            <Tooltip
              cursor={{ fill: 'var(--sand)', fillOpacity: 0.25 }}
              wrapperStyle={{ zIndex: 10 }}
              content={({ active, label }) => {
                const b = dados.find((d) => d.rotulo === label)
                return active && b && !b.futuro ? (
                  <div className="rounded-2xl bg-ink px-3 py-2 text-xs whitespace-nowrap text-cream">
                    <span className="block opacity-80">{b.rotulo}</span>
                    <span className="block">+ Entrou {valor(b.receitas)}</span>
                    <span className="block">− Gasto {valor(b.despesas)}</span>
                    <strong className="block font-semibold">= Saldo {valor(b.saldo)}</strong>
                  </div>
                ) : null
              }}
            />
            <Bar dataKey="receitas" fill="var(--receita)" radius={[5, 5, 0, 0]} maxBarSize={22} />
            <Bar dataKey="despesas" fill={`url(#${id})`} stroke="var(--despesa)" radius={[5, 5, 0, 0]} maxBarSize={22} />
            <Line dataKey={(d: { futuro: boolean; saldo: number }) => (d.futuro ? null : d.saldo)} type="linear" stroke="var(--ink)" strokeWidth={2} dot={{ r: 3, fill: 'var(--card)' }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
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
                <td>{d.futuro ? '—' : valor(d.receitas)}</td>
                <td>{d.futuro ? '—' : valor(d.despesas)}</td>
                <td>{d.futuro ? '—' : valor(d.saldo)}</td>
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
  oculto: boolean
}

function Categorias({ titulo, itens, cor, oculto }: PropsCategorias) {
  return (
    <Card>
      <h2 className="mb-3 font-semibold">{titulo}</h2>
      {itens.length === 0 && <p className="suave text-sm">Nenhum registro neste período.</p>}
      <ul className="space-y-3">
        {itens.slice(0, 5).map((c) => (
          <li key={c.categoria} className="text-sm">
            <div className="flex justify-between gap-3">
              <span>{c.categoria}</span>
              <span className="text-right whitespace-nowrap">
                <strong className="font-semibold">{formatarMoeda(c.valor, oculto)}</strong> <span className="suave">{formatarPct(c.pct)}</span>
              </span>
            </div>
            <div aria-hidden className="mt-1.5 h-2 rounded-full bg-sand/30">
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${c.pct * 100}%`, background: cor }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
