import { ArrowDownLeft, ArrowUpRight, Briefcase, CalendarCheck, ChevronRight, Plus, Repeat } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { LancamentoForm } from '../components/LancamentoForm'
import { Olho } from '../components/Olho'
import { PagamentoForm } from '../components/PagamentoForm'
import { ResumoFluxo } from '../components/ResumoFluxo'
import { SalarioForm } from '../components/SalarioForm'
import { SeletorPeriodo } from '../components/SeletorPeriodo'
import type { Selecao } from '../components/SeletorPeriodo'
import { isoLocal } from '../lib/calc'
import { montarRelatorio, salarioAtual, salariosPendentes } from '../lib/financas'
import type { Ocorrencia } from '../lib/financas'
import { NOMES_PERIODICIDADE, formatarData, formatarMoeda } from '../lib/format'
import { useDados } from '../lib/store'
import { useHoje } from '../lib/useHoje'
import { useOcultos } from '../lib/useOcultos'
import type { Lancamento, Pagamento, TipoLancamento } from '../types'

type Formulario =
  | { tipo: 'salario' }
  | { tipo: 'pagamento'; pagamento?: Pagamento; previsto?: string }
  | { tipo: TipoLancamento; lancamento?: Lancamento }

export function Financas() {
  const { dados } = useDados()
  const hoje = isoLocal(useHoje())
  const { oculto } = useOcultos()
  const [selecao, setSelecao] = useState<Selecao>({ tipo: 'mes', ref: hoje })
  const [filtro, setFiltro] = useState<TipoLancamento>()
  const [aberto, setAberto] = useState<Formulario>()

  const salario = salarioAtual(dados)
  const { resumo, ocorrencias, previstas } = montarRelatorio(dados, selecao.tipo, selecao.ref, hoje)
  const filtrar = (o: Ocorrencia) => !filtro || o.tipo === filtro
  const abrir = (o: Ocorrencia) => {
    const lancamento = dados.lancamentos.find((l) => l.id === o.origem)
    if (lancamento) return setAberto({ tipo: lancamento.tipo, lancamento })
    const pagamento = dados.pagamentos.find((p) => p.id === o.origem)
    if (pagamento) return setAberto({ tipo: 'pagamento', pagamento })
    setAberto(o.data <= hoje ? { tipo: 'pagamento', previsto: o.data } : { tipo: 'salario' })
  }
  const aConfirmar = salariosPendentes(dados, hoje).length
  const vistas = previstas.filter(filtrar)

  return (
    <div className="space-y-4">
      <Cabecalho titulo="Finanças" />

      <Card className="space-y-3 p-4">
        <div className="flex items-center">
          <button type="button" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left" onClick={() => setAberto({ tipo: 'salario' })}>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sand/60 text-slate">
            <Briefcase size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">
              {salario ? `Salário: ${formatarMoeda(salario.valor, oculto('salario'))}` : 'Cadastre seu salário'}
            </span>
            <span className="suave block text-xs">
              {!salario
                ? 'Informe valor e periodicidade para o app prever os pagamentos.'
                : salario.fim
                  ? `${NOMES_PERIODICIDADE[salario.periodicidade]}, até ${formatarData(salario.fim)}`
                  : `${NOMES_PERIODICIDADE[salario.periodicidade]}, desde ${formatarData(salario.inicio)}`}
            </span>
          </span>
            <ChevronRight size={20} aria-hidden className="shrink-0 text-slate" />
          </button>
          {salario && <Olho className="-mr-2" chave="salario" nome="salário" />}
        </div>
        {salario && (
          <button type="button" className="btn-claro w-full" onClick={() => setAberto({ tipo: 'pagamento' })}>
            <CalendarCheck size={18} aria-hidden /> Registrar pagamento{aConfirmar > 0 && ` (${aConfirmar} a confirmar)`}
          </button>
        )}
      </Card>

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
          onAbrir={abrir}
          vazio="Nada registrado neste período. Use “Receita” ou “Despesa” acima para começar."
        />
        {vistas.length > 0 && (
          <>
            <h3 className="pt-2 text-sm font-semibold">
              Previstos e a confirmar <span className="suave font-medium">(ainda não contam nos totais)</span>
            </h3>
            <Lista itens={vistas} hoje={hoje} onAbrir={abrir} />
          </>
        )}
      </section>

      <p className="suave text-xs">
        Aportes e resgates da carteira não entram aqui: eles só trocam seu dinheiro de lugar. Se tirar um resgate para gastar,
        registre a despesa.
      </p>

      {aberto?.tipo === 'salario' && <SalarioForm onFechar={() => setAberto(undefined)} />}
      {aberto?.tipo === 'pagamento' && (
        <PagamentoForm pagamento={aberto.pagamento} previsto={aberto.previsto} onFechar={() => setAberto(undefined)} />
      )}
      {aberto && aberto.tipo !== 'salario' && aberto.tipo !== 'pagamento' && (
        <LancamentoForm tipo={aberto.tipo} lancamento={aberto.lancamento} onFechar={() => setAberto(undefined)} />
      )}
    </div>
  )
}

interface PropsLista {
  itens: Ocorrencia[]
  /** Só nas previsões: marca o que já passou da data e espera confirmação. */
  hoje?: string
  onAbrir: (o: Ocorrencia) => void
  vazio?: string
}

function Lista({ itens, hoje, onAbrir, vazio }: PropsLista) {
  const { oculto } = useOcultos()
  if (itens.length === 0) return <Card className="suave text-sm">{vazio}</Card>
  return (
    <Card className="px-3 py-2">
      <ul className="divide-y divide-sand/40">
        {itens.map((o) => {
          const receita = o.tipo === 'receita'
          const Icone = receita ? ArrowDownLeft : ArrowUpRight
          const chave = `lancamento:${o.chave}`
          const nome = o.descricao || o.categoria
          return (
            <li key={o.chave} className="flex items-center">
              <button type="button" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-3 pl-2 text-left hover:bg-sand/15" onClick={() => onAbrir(o)}>
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${receita ? 'bg-up/15 text-up-texto' : 'bg-down/12 text-down-texto'}`}>
                  <Icone size={18} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{nome}</span>
                  <span className="suave flex items-center gap-1 text-xs">
                    {o.descricao && `${o.categoria} · `}
                    {formatarData(o.data)}
                    {hoje && o.data <= hoje && ' · a confirmar'}
                    {o.recorrente && !hoje && <Repeat size={12} role="img" aria-label="Repete" />}
                  </span>
                </span>
                <span className={`text-sm font-semibold whitespace-nowrap ${receita ? 'text-up-texto' : 'text-down-texto'}`}>
                  <span className="sr-only">{receita ? 'Entrada de ' : 'Gasto de '}</span>
                  {!oculto(chave) && (receita ? '+' : '−')}
                  {formatarMoeda(o.valor, oculto(chave))}
                </span>
              </button>
              <Olho chave={chave} nome={`valor de ${nome}, ${formatarData(o.data)}`} />
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
