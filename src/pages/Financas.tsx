import { ArrowDownLeft, ArrowUpRight, Briefcase, ChevronRight, Plus, Repeat } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { LancamentoForm } from '../components/LancamentoForm'
import { ResumoFluxo } from '../components/ResumoFluxo'
import { SalarioForm } from '../components/SalarioForm'
import { SeletorPeriodo } from '../components/SeletorPeriodo'
import type { Selecao } from '../components/SeletorPeriodo'
import { isoLocal } from '../lib/calc'
import { montarRelatorio, salarioAtual } from '../lib/financas'
import type { Ocorrencia } from '../lib/financas'
import { NOMES_PERIODICIDADE, formatarData, formatarMoeda } from '../lib/format'
import { useDados } from '../lib/store'
import type { Lancamento, TipoLancamento } from '../types'

type Formulario = { tipo: 'salario' } | { tipo: TipoLancamento; lancamento?: Lancamento }

export function Financas() {
  const { dados } = useDados()
  const hoje = isoLocal(new Date())
  const oculto = dados.config.ocultarValores
  const [selecao, setSelecao] = useState<Selecao>({ tipo: 'mes', ref: hoje })
  const [filtro, setFiltro] = useState<TipoLancamento>()
  const [aberto, setAberto] = useState<Formulario>()

  const salario = salarioAtual(dados)
  const { resumo, ocorrencias, previstas } = montarRelatorio(dados, selecao.tipo, selecao.ref, hoje)
  const filtrar = (o: Ocorrencia) => !filtro || o.tipo === filtro
  const abrir = (o: Ocorrencia) => {
    const lancamento = dados.lancamentos.find((l) => l.id === o.origem)
    setAberto(lancamento ? { tipo: lancamento.tipo, lancamento } : { tipo: 'salario' })
  }

  return (
    <div className="space-y-4">
      <Cabecalho titulo="Finanças" />

      <button type="button" className="block w-full rounded-[28px] text-left" onClick={() => setAberto({ tipo: 'salario' })}>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sand/60 text-slate">
            <Briefcase size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">
              {salario ? `Salário: ${formatarMoeda(salario.valor, oculto)}` : 'Cadastre seu salário'}
            </span>
            <span className="suave block text-xs">
              {!salario
                ? 'Informe valor, periodicidade e início para ele entrar nos relatórios.'
                : salario.fim
                  ? `${NOMES_PERIODICIDADE[salario.periodicidade]}, até ${formatarData(salario.fim)}`
                  : `${NOMES_PERIODICIDADE[salario.periodicidade]}, desde ${formatarData(salario.inicio)}`}
            </span>
          </span>
          <ChevronRight size={20} aria-hidden className="shrink-0 text-slate" />
        </Card>
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-ink" onClick={() => setAberto({ tipo: 'receita' })}>
          <Plus size={18} aria-hidden /> Receita
        </button>
        <button type="button" className="btn-ink" onClick={() => setAberto({ tipo: 'despesa' })}>
          <Plus size={18} aria-hidden /> Despesa
        </button>
      </div>

      <SeletorPeriodo selecao={selecao} hoje={hoje} onMudar={setSelecao} />

      <Card>
        <ResumoFluxo resumo={resumo} />
        <Link to="/desempenho?aba=relatorios" className="btn-claro mt-4 w-full">
          Ver relatório completo
        </Link>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Lançamentos</h2>
        <div role="group" aria-label="Tipo de lançamento" className="flex gap-2">
          <button type="button" className="chip" aria-pressed={!filtro} onClick={() => setFiltro(undefined)}>
            Todos
          </button>
          <button type="button" className="chip" aria-pressed={filtro === 'receita'} onClick={() => setFiltro('receita')}>
            Receitas
          </button>
          <button type="button" className="chip" aria-pressed={filtro === 'despesa'} onClick={() => setFiltro('despesa')}>
            Despesas
          </button>
        </div>
        <Lista
          itens={ocorrencias.filter(filtrar)}
          oculto={oculto}
          onAbrir={abrir}
          vazio="Nada registrado neste período. Use “Receita” ou “Despesa” acima para começar."
        />
        {previstas.some(filtrar) && (
          <>
            <h3 className="pt-2 text-sm font-semibold">
              Previstos <span className="suave font-medium">(ainda não contam nos totais)</span>
            </h3>
            <Lista itens={previstas.filter(filtrar).reverse()} oculto={oculto} onAbrir={abrir} />
          </>
        )}
      </section>

      <p className="suave text-xs">
        Aportes e resgates da carteira não entram aqui: eles só trocam seu dinheiro de lugar. Se tirar um resgate para gastar,
        registre a despesa.
      </p>

      {aberto?.tipo === 'salario' && <SalarioForm onFechar={() => setAberto(undefined)} />}
      {aberto && aberto.tipo !== 'salario' && (
        <LancamentoForm tipo={aberto.tipo} lancamento={aberto.lancamento} onFechar={() => setAberto(undefined)} />
      )}
    </div>
  )
}

interface PropsLista {
  itens: Ocorrencia[]
  oculto: boolean
  onAbrir: (o: Ocorrencia) => void
  vazio?: string
}

function Lista({ itens, oculto, onAbrir, vazio }: PropsLista) {
  if (itens.length === 0) return <Card className="suave text-sm">{vazio}</Card>
  return (
    <Card className="px-3 py-2">
      <ul className="divide-y divide-sand/40">
        {itens.map((o) => {
          const receita = o.tipo === 'receita'
          const Icone = receita ? ArrowDownLeft : ArrowUpRight
          return (
            <li key={o.chave}>
              <button type="button" className="flex w-full items-center gap-3 rounded-2xl p-2 py-3 text-left hover:bg-sand/15" onClick={() => onAbrir(o)}>
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${receita ? 'bg-up/15 text-up-texto' : 'bg-down/12 text-down-texto'}`}>
                  <Icone size={18} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{o.descricao || o.categoria}</span>
                  <span className="suave flex items-center gap-1 text-xs">
                    {o.descricao && `${o.categoria} · `}
                    {formatarData(o.data)}
                    {o.recorrente && <Repeat size={12} role="img" aria-label="Repete" />}
                  </span>
                </span>
                <span className={`text-sm font-semibold whitespace-nowrap ${receita ? 'text-up-texto' : 'text-down-texto'}`}>
                  <span className="sr-only">{receita ? 'Entrada de ' : 'Gasto de '}</span>
                  {!oculto && (receita ? '+' : '−')}
                  {formatarMoeda(o.valor, oculto)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
