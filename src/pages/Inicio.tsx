import { Bell, ChartNoAxesColumn, ChevronRight, PiggyBank } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { ConviteLembretes } from '../components/ConviteLembretes'
import { GraficoBarras } from '../components/GraficoBarras'
import { GraficoLinha } from '../components/GraficoLinha'
import { BottomSheet } from '../components/BottomSheet'
import { Card } from '../components/Card'
import { CategoriaIcone } from '../components/CategoriaIcone'
import { Logo } from '../components/Logo'
import { Mercado } from '../components/Mercado'
import { MoneyText } from '../components/MoneyText'
import { Olho } from '../components/Olho'
import { ResumoFluxo } from '../components/ResumoFluxo'
import { StatusChip } from '../components/StatusChip'
import * as calc from '../lib/calc'
import { formatarMoeda, formatarPct, formatarPctSinal, saudacao } from '../lib/format'
import { TEXTOS_LEMBRETE } from '../lib/lembretes'
import { montarRelatorio, salariosPendentes } from '../lib/financas'
import { useDados } from '../lib/store'
import { useHoje } from '../lib/useHoje'
import { useOcultos } from '../lib/useOcultos'
import { TIPOS_LEMBRETE } from '../types'
import type { TipoLembrete } from '../types'

export function Inicio() {
  const { dados, atualizar } = useDados()
  const { ativos, movimentacoes, config } = dados
  const { oculto } = useOcultos()
  const [alertasAbertos, setAlertasAbertos] = useState(false)

  const hoje = useHoje()
  const meta = calc.metaDoAno(dados.metas, hoje.getFullYear())
  const patrimonio = calc.patrimonioTotal(ativos)
  const rentAno = calc.rentabilidadePeriodo(ativos, movimentacoes, `${hoje.getFullYear()}-01-01`, calc.isoLocal(hoje))
  const mensal = calc.evolucaoMensal(movimentacoes, calc.mesesDaCarteira(ativos, hoje, 12))
  const maiores = [...ativos].sort((a, b) => b.valorAtual - a.valorAtual).slice(0, 3)

  const alertas = ativos
    .filter((a) => calc.statusDe(calc.rentabilidade(a)) === 'Em queda')
    .map((a) => ({
      para: `/ativo/${a.id}`,
      texto: `${a.nome} está em queda: ${formatarPctSinal(calc.rentabilidade(a))} desde a compra.`,
    }))
  const progresso = calc.progressoMetaAnual(patrimonio, meta)
  if (meta.valorAlvo > 0 && calc.ritmoMeta(progresso, meta.ano, hoje) === 'Atrasado') {
    alertas.push({ para: '/desempenho', texto: `Meta de ${meta.ano} atrasada: ${formatarPct(progresso)} concluída.` })
  }

  const hojeIso = calc.isoLocal(hoje)
  const aConfirmar = salariosPendentes(dados, hojeIso).length
  if (aConfirmar > 0) {
    alertas.push({ para: '/financas', texto: aConfirmar === 1 ? 'Um pagamento de salário espera sua confirmação.' : `${aConfirmar} pagamentos de salário esperam sua confirmação.` })
  }

  const { lembretes } = config.notificacoes
  const pendentes = TIPOS_LEMBRETE.filter((t) => lembretes[t].pendente)
  const avisos = alertas.length + pendentes.length
  const dispensar = (tipo: TipoLembrete) =>
    atualizar((d) => {
      const { notificacoes } = d.config
      const atual = { ...notificacoes.lembretes, [tipo]: { ...notificacoes.lembretes[tipo], pendente: false } }
      return { ...d, config: { ...d.config, notificacoes: { ...notificacoes, lembretes: atual } } }
    })
  const mes = montarRelatorio(dados, 'mes', hojeIso, hojeIso)

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Logo />
        <button
          type="button"
          className="btn-icone relative ml-auto"
          aria-label={avisos ? `Alertas (${avisos})` : 'Alertas'}
          onClick={() => setAlertasAbertos(true)}
        >
          <Bell size={20} aria-hidden />
          {avisos > 0 && <span className="absolute top-2.5 right-2.5 size-2.5 rounded-full bg-gold ring-2 ring-card" />}
        </button>
        <Link to="/mais" aria-label="Perfil e configurações" className="rounded-full">
          <Avatar />
        </Link>
      </div>

      <header>
        <h1 className="text-2xl font-semibold break-words">
          {saudacao(new Date().getHours())}
          {config.nomeUsuario && `, ${config.nomeUsuario}`}
        </h1>
        <p className="suave text-xl font-medium">
          Aqui está o resumo do seu <span className="font-semibold text-gold-texto">patrimônio.</span>
        </p>
      </header>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="suave text-sm font-medium">Patrimônio total</h2>
          <Olho className="-my-2 -mr-2" chave="patrimonio" nome="patrimônio" />
        </div>
        <p>
          <MoneyText valor={patrimonio} oculto={oculto('patrimonio')} className="text-4xl" />
        </p>
        <div className="mt-2 mb-4 flex items-center justify-between gap-2">
          <span className="suave text-sm">
            <strong className="font-semibold text-ink">{formatarPctSinal(rentAno)}</strong> no ano
          </span>
          <StatusChip status={calc.statusDe(rentAno)} />
        </div>
        {ativos.length > 0 ? (
          <GraficoLinha
            titulo="Patrimônio por mês"
            dados={calc.evolucaoPatrimonio(ativos, movimentacoes, calc.mesesDaCarteira(ativos, hoje, 60))}
            altura={180}
            formatar={(v) => formatarMoeda(v, oculto('patrimonio'))}
          />
        ) : (
          <p className="suave text-sm">Cadastre um investimento na Carteira para ver a evolução mês a mês.</p>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Seu mês até hoje</h2>
        {mes.ocorrencias.length > 0 ? (
          <ResumoFluxo resumo={mes.resumo} />
        ) : (
          <p className="suave text-sm">Nada registrado neste mês. Cadastre seu salário, receitas e despesas para acompanhar o saldo.</p>
        )}
        <Link to="/financas" className="btn-claro mt-4 w-full">
          Abrir finanças
        </Link>
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3">
        <Card className="min-w-0 p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-medium text-slate">
              <PiggyBank size={20} aria-hidden className="shrink-0 text-gold-texto max-[400px]:hidden" /> Investido
            </h2>
            <Olho className="-my-2 -mr-3" chave="investido" nome="total investido" />
          </div>
          <p className="mt-2 mb-3">
            <MoneyText valor={calc.totalInvestido(ativos)} oculto={oculto('investido')} className="text-lg" />
          </p>
          <GraficoBarras
            mini
            titulo="Aportes por mês"
            dados={mensal.map((m) => ({ rotulo: m.rotulo, nome: m.nome, valor: m.aporte }))}
            altura={56}
            descrever={(b) => `${formatarMoeda(b.valor, oculto('investido'))} em aportes`}
          />
        </Card>
        <Card className="min-w-0 p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-medium text-slate">
              <ChartNoAxesColumn size={20} aria-hidden className="shrink-0 text-gold-texto max-[400px]:hidden" /> Rendimento
            </h2>
            <Olho className="-my-2 -mr-3 -ml-2" chave="rendimento" nome="rendimento total" />
          </div>
          <p className="mt-2 mb-3">
            <MoneyText valor={calc.rendimentoTotal(ativos)} oculto={oculto('rendimento')} className="text-lg" />
          </p>
          <GraficoBarras
            mini
            titulo="Rendimento por mês"
            dados={mensal.map((m) => ({ rotulo: m.rotulo, nome: m.nome, valor: m.rendimento }))}
            altura={56}
            descrever={(b) => `${formatarMoeda(b.valor, oculto('rendimento'))} no mês`}
          />
        </Card>
      </div>

      <Mercado />

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Seus ativos</h2>
          <Link to="/carteira" className="flex min-h-11 items-center text-sm font-semibold text-gold-texto">
            Ver todos
          </Link>
        </div>
        {maiores.length === 0 && <Card className="suave text-sm">Nenhum ativo por aqui ainda.</Card>}
        <ul className="space-y-3">
          {maiores.map((a) => {
            const rent = calc.rentabilidade(a)
            return (
              <li key={a.id}>
                <Card className="flex items-center gap-3 p-4">
                  <CategoriaIcone categoria={a.categoria} />
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 text-sm font-semibold break-words">{a.nome}</h3>
                    <p className="suave text-xs">{a.categoria}</p>
                  </div>
                  <StatusChip status={calc.statusDe(rent)} texto={formatarPctSinal(rent)} />
                  <Link
                    to={`/ativo/${a.id}`}
                    aria-label={`Ver ${a.nome}`}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream text-slate"
                  >
                    <ChevronRight size={20} aria-hidden />
                  </Link>
                </Card>
              </li>
            )
          })}
        </ul>
      </section>

      <ConviteLembretes />
      {alertasAbertos && (
        <BottomSheet titulo="Alertas" onFechar={() => setAlertasAbertos(false)}>
          {avisos === 0 && <p className="suave text-sm">Tudo certo: nenhum alerta no momento.</p>}
          <ul className="space-y-2">
            {pendentes.map((t) => (
              <li key={t} className="flex items-center gap-2 rounded-2xl bg-card px-4 py-2 text-sm">
                <Link to={TEXTOS_LEMBRETE[t].para} className="flex min-h-11 flex-1 items-center" onClick={() => dispensar(t)}>
                  {TEXTOS_LEMBRETE[t].mensagem}
                </Link>
                <button type="button" className="min-h-11 shrink-0 px-2 font-semibold text-gold-texto" onClick={() => dispensar(t)}>
                  Dispensar
                </button>
              </li>
            ))}
            {alertas.map((a) => (
              <li key={a.texto}>
                <Link to={a.para} className="flex min-h-12 items-center gap-3 rounded-2xl bg-card px-4 py-3 text-sm">
                  <span className="flex-1">{a.texto}</span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-slate" />
                </Link>
              </li>
            ))}
          </ul>
        </BottomSheet>
      )}
    </div>
  )
}
