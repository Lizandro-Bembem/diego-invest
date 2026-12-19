import { Ellipsis } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pie, PieChart, ResponsiveContainer } from 'recharts'
import { GraficoBarras } from '../components/GraficoBarras'
import { BottomSheet } from '../components/BottomSheet'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { ItemMovimentacao } from '../components/ItemMovimentacao'
import { Olho } from '../components/Olho'
import { MoneyInput } from '../components/MoneyInput'
import { PctText } from '../components/MoneyText'
import { Relatorios } from '../components/Relatorios'
import { StatusChip } from '../components/StatusChip'
import { salvarMeta } from '../lib/acoes'
import * as calc from '../lib/calc'
import { NOMES_TIPO, formatarDecimal, formatarMes, formatarMoeda, formatarPct, formatarPctSinal } from '../lib/format'
import { useDados } from '../lib/store'
import { useHoje } from '../lib/useHoje'
import { useOcultos } from '../lib/useOcultos'
import { TIPOS_MOVIMENTACAO } from '../types'
import type { Categoria, Movimentacao, TipoMovimentacao } from '../types'

// Ordem escolhida para vizinhos na rosca serem distinguíveis também por quem tem daltonismo.
const COR_CATEGORIA: Record<Categoria, string> = {
  'Renda Fixa': 'var(--cat-1)',
  Ações: 'var(--cat-2)',
  FIIs: 'var(--cat-3)',
  Cripto: 'var(--cat-4)',
  Fundos: 'var(--cat-5)',
}

const ABAS = [
  { id: 'rentabilidade', nome: 'Rentabilidade' },
  { id: 'relatorios', nome: 'Relatórios' },
  { id: 'historico', nome: 'Histórico' },
] as const

export function Desempenho() {
  const [parametros, setParametros] = useSearchParams()
  const aba = ABAS.find((a) => a.id === parametros.get('aba'))?.id ?? 'rentabilidade'
  return (
    <div className="space-y-4">
      <Cabecalho titulo="Desempenho" />
      <div role="group" aria-label="Visualização" className="seg">
        {ABAS.map(({ id, nome }) => (
          <button key={id} type="button" className="px-1!" aria-pressed={aba === id} onClick={() => setParametros({ aba: id }, { replace: true })}>
            {nome}
          </button>
        ))}
      </div>
      {aba === 'rentabilidade' && <Rentabilidade />}
      {aba === 'relatorios' && <Relatorios />}
      {aba === 'historico' && <Historico />}
    </div>
  )
}

const rolarAte = (id: string) => document.getElementById(id)?.scrollIntoView()

function Rentabilidade() {
  const { ativos, movimentacoes, metas, config } = useDados().dados
  const { oculto } = useOcultos()
  const [editandoMeta, setEditandoMeta] = useState(false)
  const [visao, setVisao] = useState<'previsto' | 'real'>('real')

  const hoje = useHoje()
  const ano = hoje.getFullYear()
  const meta = calc.metaDoAno(metas, ano)
  const meses = calc.listarMeses(6, hoje)
  const mesesReais = calc.mesesDaCarteira(ativos, hoje, 12)
  const primeiroAno = Math.min(ano, ...metas.map((m) => m.ano))
  const anosAnteriores = Array.from({ length: ano - primeiroAno }, (_, i) => calc.metaDoAno(metas, ano - 1 - i))
  const patrimonio = calc.patrimonioTotal(ativos)
  const progresso = calc.progressoMetaAnual(patrimonio, meta)
  const cdi = calc.compararCdi(ativos, movimentacoes, meses, config.cdiAnual, hoje)
  const fatias = calc.distribuicao(ativos)

  const pctMensal = calc.rentabilidadeMensal(ativos, movimentacoes, mesesReais)
  const barras =
    visao === 'real'
      ? calc.evolucaoMensal(movimentacoes, mesesReais).map((m, i) => ({ rotulo: m.rotulo, nome: m.nome, valor: pctMensal[i], reais: m.rendimento }))
      : calc
          .projetarCdi(patrimonio, config.cdiAnual, calc.listarMeses(12, hoje, 12))
          .map((m) => ({ rotulo: m.rotulo, nome: m.nome, valor: m.pct, reais: m.valor }))

  return (
    <>
      <div className="flex gap-2">
        <button type="button" className="chip" onClick={() => rolarAte('evolucao')}>
          Evolução mensal
        </button>
        <button type="button" className="chip" onClick={() => rolarAte('distribuicao')}>
          Distribuição
        </button>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Meta anual {meta.ano}</h2>
          <button
            type="button"
            className="-my-2 -mr-2 flex size-11 items-center justify-center rounded-full text-slate"
            aria-label="Editar meta anual"
            onClick={() => setEditandoMeta(true)}
          >
            <Ellipsis size={22} aria-hidden />
          </button>
        </div>
        {meta.valorAlvo > 0 ? (
          <>
        <div className="mt-1 mb-4 flex items-end justify-between gap-2">
          <p>
            <PctText valor={progresso} className="text-4xl text-gold-texto" />
            <span className="suave block text-sm">da meta concluída</span>
          </p>
          <StatusChip status={calc.ritmoMeta(progresso, meta.ano, hoje)} />
        </div>
        <GraficoBarras
          titulo="Progresso da meta por mês"
          dados={calc.evolucaoPatrimonio(ativos, movimentacoes, calc.listarMeses(hoje.getMonth() + 1, hoje)).map((m) => ({
            rotulo: m.rotulo,
            nome: m.nome,
            valor: calc.progressoMetaAnual(m.valor, meta),
          }))}
          altura={150}
          descrever={(b) => `${formatarPct(b.valor)} da meta`}
        />
        <div className="suave mt-1 flex flex-wrap items-center text-xs">
          {formatarMoeda(patrimonio, oculto('patrimonio'))}
          <Olho chave="patrimonio" nome="patrimônio" /> de {formatarMoeda(meta.valorAlvo, oculto('meta'))}
          <Olho chave="meta" nome="meta anual" />
        </div>
          </>
        ) : (
          <div className="mt-3">
            <p className="suave mb-4 text-sm">Você ainda não definiu uma meta. Escolha quanto quer ter até o fim do ano.</p>
            <button type="button" className="btn-ink" onClick={() => setEditandoMeta(true)}>
              Definir meta
            </button>
          </div>
        )}
        {anosAnteriores.length > 0 && (
          <details className="mt-2 border-t border-sand/40">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-gold-texto">Anos anteriores</summary>
            <ul className="text-sm">
              {anosAnteriores.map((m) => {
                const [dezembro] = calc.evolucaoPatrimonio(ativos, movimentacoes, calc.listarMeses(1, new Date(m.ano, 11, 1)))
                return (
                  <li key={m.ano} className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
                    <span className="flex items-center">
                      <strong className="mr-2 font-semibold">{m.ano}</strong> {formatarMoeda(m.valorAlvo, oculto(`meta:${m.ano}`))}
                      <Olho chave={`meta:${m.ano}`} nome={`meta de ${m.ano}`} />
                    </span>
                    <span className="suave">{formatarPct(calc.progressoMetaAnual(dezembro.valor, m))} atingida</span>
                  </li>
                )
              })}
            </ul>
          </details>
        )}
      </Card>

      <Card id="evolucao" className="scroll-mt-4">
        <h2 className="font-semibold">Projeção de rendimento</h2>
        <p className="mt-2 text-sm">
          <strong className="text-3xl font-bold text-gold-texto">
            {formatarDecimal(Math.abs(cdi.diferenca * 100))}
            <span className="text-[0.6em] font-semibold"> p.p.</span>
          </strong>{' '}
          {cdi.diferenca >= 0 ? 'acima' : 'abaixo'} do CDI
        </p>
        <p className="suave mb-4 text-xs">
          Últimos 6 meses: carteira {formatarPctSinal(cdi.carteira)}, CDI {formatarPctSinal(cdi.cdi)}
        </p>
        <div role="group" aria-label="Dados do gráfico" className="seg mb-4">
          <button type="button" aria-pressed={visao === 'previsto'} onClick={() => setVisao('previsto')}>
            Previsto
          </button>
          <button type="button" aria-pressed={visao === 'real'} onClick={() => setVisao('real')}>
            Real
          </button>
        </div>
        <GraficoBarras
          key={visao}
          inicial={visao === 'real' ? undefined : 0}
          titulo={visao === 'real' ? 'Rentabilidade por mês' : 'Rentabilidade prevista por mês'}
          dados={barras}
          altura={190}
          formatarEixo={formatarPct}
          descrever={(b) => `${formatarPctSinal(b.valor)} · ${formatarMoeda(b.reais, oculto('rendimento-mensal'))}`}
        />
        <div className="suave flex items-center justify-between text-xs">
          Valores em reais deste gráfico
          <Olho className="-mr-2" chave="rendimento-mensal" nome="rendimento mensal" />
        </div>
        {visao === 'previsto' && (
          <p className="suave mt-2 text-xs">
            Próximos 12 meses, supondo que a carteira renda o CDI de {formatarDecimal(config.cdiAnual)}% ao ano.
          </p>
        )}
      </Card>

      <Card id="distribuicao" className="scroll-mt-4">
        <h2 className="font-semibold">Distribuição</h2>
        {fatias.length === 0 ? (
          <p className="suave mt-2 text-sm">Cadastre ativos para ver a distribuição.</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <div aria-hidden className="w-36 shrink-0">
              <ResponsiveContainer width="100%" height={144} initialDimension={{ width: 144, height: 144 }}>
                <PieChart accessibilityLayer={false}>
                  <Pie
                    data={fatias.map((f) => ({ ...f, fill: COR_CATEGORIA[f.categoria] }))}
                    dataKey="valor"
                    nameKey="categoria"
                    innerRadius="62%"
                    outerRadius="100%"
                    startAngle={90}
                    endAngle={-270}
                    stroke="var(--card)"
                    strokeWidth={2}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="min-w-32 flex-1 space-y-2 text-sm">
              {fatias.map((f) => (
                <li key={f.categoria}>
                  <div className="flex items-center gap-2">
                    <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: COR_CATEGORIA[f.categoria] }} />
                    <span className="flex-1">{f.categoria}</span>
                    <strong className="font-semibold">{formatarPct(f.pct)}</strong>
                  </div>
                  <p className="suave flex items-center pl-5 text-xs">
                    {formatarMoeda(f.valor, oculto(`distribuicao:${f.categoria}`))}
                    <Olho className="-my-2" chave={`distribuicao:${f.categoria}`} nome={`total em ${f.categoria}`} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {editandoMeta && <MetaForm onFechar={() => setEditandoMeta(false)} />}
    </>
  )
}

function MetaForm({ onFechar }: { onFechar: () => void }) {
  const { dados, atualizar } = useDados()
  const ano = useHoje().getFullYear()
  const [valor, setValor] = useState<number | null>(calc.metaDoAno(dados.metas, ano).valorAlvo || null)
  const [erro, setErro] = useState('')

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!valor) return setErro('Informe um valor maior que zero.')
    atualizar((d) => salvarMeta(d, { valorAlvo: valor, ano }), 'Meta salva.')
    onFechar()
  }

  return (
    <BottomSheet titulo={`Meta de ${ano}`} onFechar={onFechar}>
      <form noValidate onSubmit={enviar} className="space-y-4">
        <MoneyInput rotulo="Patrimônio desejado até o fim do ano (R$)" required autoFocus valor={valor} onValor={setValor} />
        {erro && (
          <p role="alert" className="text-sm font-medium text-down-texto">
            {erro}
          </p>
        )}
        <button type="submit" className="btn-ink w-full">
          Salvar meta
        </button>
      </form>
    </BottomSheet>
  )
}

function Historico() {
  const { ativos, movimentacoes } = useDados().dados
  const [tipo, setTipo] = useState<TipoMovimentacao>()

  const nomes = new Map(ativos.map((a) => [a.id, a.nome]))
  const porMes = new Map<string, Movimentacao[]>()
  for (const m of [...movimentacoes].sort((a, b) => b.data.localeCompare(a.data))) {
    if (tipo && m.tipo !== tipo) continue
    const chave = m.data.slice(0, 7)
    porMes.set(chave, [...(porMes.get(chave) ?? []), m])
  }

  return (
    <>
      <div
        role="group"
        aria-label="Tipo de movimentação"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-6 -mb-2 [scrollbar-width:none]"
      >
        <button type="button" className="chip" aria-pressed={!tipo} onClick={() => setTipo(undefined)}>
          Todas
        </button>
        {TIPOS_MOVIMENTACAO.map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={tipo === t} onClick={() => setTipo(t)}>
            {NOMES_TIPO[t]}s
          </button>
        ))}
      </div>
      {porMes.size === 0 && <Card className="suave text-sm">Nenhuma movimentação encontrada.</Card>}
      {[...porMes].map(([chave, movs]) => (
        <section key={chave}>
          <h2 className="mb-2 font-semibold first-letter:uppercase">{formatarMes(chave)}</h2>
          <Card className="py-2">
            <ul className="divide-y divide-sand/40">
              {movs.map((m) => (
                <ItemMovimentacao key={m.id} mov={m} nomeAtivo={nomes.get(m.ativoId)} />
              ))}
            </ul>
          </Card>
        </section>
      ))}
    </>
  )
}
