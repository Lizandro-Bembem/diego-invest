import { Pencil, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AtivoForm } from '../components/AtivoForm'
import { Dica } from '../components/GraficoBarras'
import { BottomSheet, Confirmar } from '../components/BottomSheet'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { ItemMovimentacao } from '../components/ItemMovimentacao'
import { AVISO_COTACAO, LinhaCotacao } from '../components/Mercado'
import { MoneyInput } from '../components/MoneyInput'
import { MoneyText } from '../components/MoneyText'
import { ProgressBar } from '../components/ProgressBar'
import { StatusChip } from '../components/StatusChip'
import { editarAtivo, excluirAtivo, registrarMovimentacao } from '../lib/acoes'
import * as calc from '../lib/calc'
import { NOMES_TIPO, formatarData, formatarQuantidade, lerQuantidade, formatarMoeda, formatarPctSinal } from '../lib/format'
import { simboloDe, useCotacoes } from '../lib/cotacoes'
import { useDados } from '../lib/store'
import { TIPOS_MOVIMENTACAO } from '../types'
import type { Ativo, TipoMovimentacao } from '../types'

export function AtivoDetalhe() {
  const { id } = useParams()
  const ativo = useDados().dados.ativos.find((a) => a.id === id)
  if (ativo) return <Detalhe ativo={ativo} />
  return (
    <div className="space-y-4">
      <Cabecalho titulo="Ativo não encontrado" voltar="/carteira" />
      <Link to="/carteira" className="btn-ink">
        Ir para a carteira
      </Link>
    </div>
  )
}

function Detalhe({ ativo }: { ativo: Ativo }) {
  const { dados, atualizar } = useDados()
  const navegar = useNavigate()
  const [aberto, setAberto] = useState<TipoMovimentacao | 'editar' | 'excluir'>()

  const oculto = dados.config.ocultarValores
  const rent = calc.rentabilidade(ativo)
  const status = calc.statusDe(rent)
  const progresso = calc.progressoMetaAtivo(ativo)
  const movs = dados.movimentacoes.filter((m) => m.ativoId === ativo.id).sort((a, b) => b.data.localeCompare(a.data))
  const evolucao = calc.evolucaoAtivo(ativo, movs, calc.listarMeses(6, new Date()))
  const fechar = () => setAberto(undefined)

  return (
    <div className="space-y-4">
      <Cabecalho titulo={ativo.nome} voltar="/carteira" />

      <Card>
        <p className="suave text-sm font-medium">{ativo.ticker ? `${ativo.ticker} · ${ativo.categoria}` : ativo.categoria}</p>
        <p className="mt-1">
          <MoneyText valor={ativo.valorAtual} className="text-4xl" />
        </p>
        <div className="mt-2 mb-4 flex items-center justify-between gap-2">
          <span className="suave text-sm">
            <strong className="font-semibold text-ink">{formatarPctSinal(rent)}</strong> desde a compra
          </span>
          <StatusChip status={status} />
        </div>
        <GraficoArea dados={evolucao} oculto={oculto} />
      </Card>

      <CotacaoDoAtivo ativo={ativo} />

      <div className="grid grid-cols-3 gap-2">
        {TIPOS_MOVIMENTACAO.map((t) => (
          <button key={t} type="button" className="btn-ink px-2" onClick={() => setAberto(t)}>
            {NOMES_TIPO[t]}
          </button>
        ))}
      </div>

      <Card>
        <dl className="space-y-2 text-sm">
          <Linha nome="Valor investido" valor={formatarMoeda(ativo.valorInvestido, oculto)} />
          <Linha nome="Rendimento" valor={formatarMoeda(ativo.valorAtual - ativo.valorInvestido, oculto)} />
          <Linha nome="Data da compra" valor={formatarData(ativo.dataCompra)} />
          {ativo.metaValor !== undefined && <Linha nome="Meta" valor={formatarMoeda(ativo.metaValor, oculto)} />}
        </dl>
        {progresso !== undefined && (
          <div className="mt-3">
            <ProgressBar valor={progresso} emQueda={status === 'Em queda'} rotulo="Progresso da meta" />
          </div>
        )}
        {ativo.observacao && <p className="suave mt-3 text-sm break-words whitespace-pre-line">{ativo.observacao}</p>}
      </Card>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Movimentações</h2>
        <Card className="py-2">
          {movs.length === 0 && <p className="suave py-3 text-sm">Nenhuma movimentação registrada.</p>}
          <ul className="divide-y divide-sand/40">
            {movs.map((m) => (
              <ItemMovimentacao key={m.id} mov={m} oculto={oculto} />
            ))}
          </ul>
        </Card>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-claro" onClick={() => setAberto('editar')}>
          <Pencil size={18} aria-hidden /> Editar
        </button>
        <button type="button" className="btn-claro text-down-texto" onClick={() => setAberto('excluir')}>
          <Trash2 size={18} aria-hidden /> Excluir
        </button>
      </div>

      {aberto === 'editar' && <AtivoForm ativo={ativo} onFechar={fechar} />}
      {aberto === 'excluir' && (
        <Confirmar
          titulo="Excluir ativo?"
          texto={`“${ativo.nome}” e todas as suas movimentações serão apagados. Isso não pode ser desfeito.`}
          acao="Excluir"
          onFechar={fechar}
          onConfirmar={() => {
            atualizar((d) => excluirAtivo(d, ativo.id), 'Ativo excluído.')
            navegar('/carteira', { replace: true })
          }}
        />
      )}
      {aberto && aberto !== 'editar' && aberto !== 'excluir' && (
        <MovimentacaoForm ativo={ativo} tipo={aberto} onFechar={fechar} />
      )}
    </div>
  )
}

function CotacaoDoAtivo({ ativo }: { ativo: Ativo }) {
  const { dados, atualizar } = useDados()
  const simbolo = simboloDe(ativo)
  const { estadoDe } = useCotacoes(simbolo ? [simbolo] : [])
  if (!simbolo) return null
  const estado = estadoDe(simbolo)
  const valor = estado.tipo === 'ok' && ativo.quantidade ? Math.round(estado.cotacao.preco * ativo.quantidade * 100) / 100 : undefined
  return (
    <Card className="py-3">
      <LinhaCotacao nome={`Cotação de ${simbolo}`} estado={estado} />
      {!ativo.quantidade && (
        <p className="suave mb-2 text-xs">Para calcular o valor do investimento pela cotação, use “Editar” e informe a quantidade.</p>
      )}
      {valor !== undefined && valor !== ativo.valorAtual && (
        <div className="mb-2 space-y-2">
          <p className="text-sm">
            Pela cotação, sua posição vale <strong className="font-semibold">{formatarMoeda(valor, dados.config.ocultarValores)}</strong>.
          </p>
          <button
            type="button"
            className="btn-claro w-full"
            onClick={() =>
              atualizar((d) => editarAtivo(d, { ...ativo, valorAtual: valor }, calc.isoLocal(new Date())), 'Valor atualizado pela cotação.')
            }
          >
            Usar este valor
          </button>
        </div>
      )}
      <p className="suave text-xs">{AVISO_COTACAO}</p>
    </Card>
  )
}

function Linha({ nome, valor }: { nome: string; valor: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="suave">{nome}</dt>
      <dd className="font-semibold">{valor}</dd>
    </div>
  )
}

function GraficoArea({ dados, oculto }: { dados: { rotulo: string; valor: number }[]; oculto: boolean }) {
  const id = useId()
  return (
    <figure>
      <figcaption className="sr-only">
        Evolução do ativo: {dados.map((d) => `${d.rotulo}, ${formatarMoeda(d.valor, oculto)}`).join('; ')}
      </figcaption>
      <div aria-hidden>
        <ResponsiveContainer width="100%" height={180} initialDimension={{ width: 1, height: 180 }}>
          <AreaChart data={dados} margin={{ top: 8, right: 24, bottom: 0, left: 24 }} accessibilityLayer={false}>
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="var(--grafico)" stopOpacity={0.5} />
                <stop offset="1" stopColor="var(--grafico-base)" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tick={{ fill: 'var(--slate)', fontSize: 12 }} />
            {/* Não parte do zero, para a variação ficar visível. */}
            <YAxis hide domain={[(min: number) => min * 0.95, 'auto']} />
            <Tooltip
              cursor={{ stroke: 'var(--sand)' }}
              content={({ active, label, payload }) => {
                const valor: unknown = payload?.[0]?.value
                return active && typeof valor === 'number' ? (
                  <Dica titulo={String(label)} texto={formatarMoeda(valor, oculto)} />
                ) : null
              }}
            />
            <Area type="monotone" dataKey="valor" stroke="var(--grafico)" strokeWidth={2.5} fill={`url(#${id})`} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

function MovimentacaoForm({ ativo, tipo, onFechar }: { ativo: Ativo; tipo: TipoMovimentacao; onFechar: () => void }) {
  const { atualizar } = useDados()
  const hoje = calc.isoLocal(new Date())
  const [valor, setValor] = useState<number | null>(null)
  const [quantidade, setQuantidade] = useState(ativo.quantidade ? formatarQuantidade(ativo.quantidade) : '')
  const [perda, setPerda] = useState(false)
  const [data, setData] = useState(hoje)
  const [erro, setErro] = useState('')

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!valor) return setErro('Informe um valor maior que zero.')
    if ((tipo === 'resgate' || perda) && valor > ativo.valorAtual) {
      return setErro(`O valor não pode passar do saldo atual (${formatarMoeda(ativo.valorAtual)}).`)
    }
    const pedeQuantidade = ativo.quantidade !== undefined && tipo !== 'rendimento'
    const qtd = pedeQuantidade ? lerQuantidade(quantidade) : undefined
    // Num resgate total não sobra nada, e a quantidade antiga deixa de importar.
    if (pedeQuantidade && !qtd && !(tipo === 'resgate' && valor === ativo.valorAtual)) {
      return setErro('Informe a quantidade que você passa a ter.')
    }
    if (!data || data < ativo.dataCompra || data > hoje) {
      return setErro(`Use uma data entre ${formatarData(ativo.dataCompra)} e ${formatarData(hoje)}.`)
    }
    atualizar((d) => registrarMovimentacao(d, { ativoId: ativo.id, tipo, valor: perda ? -valor : valor, data }, qtd), 'Movimentação registrada.')
    onFechar()
  }

  return (
    <BottomSheet titulo={`Registrar ${tipo}`} onFechar={onFechar}>
      <form noValidate onSubmit={enviar} className="space-y-4">
        {tipo === 'rendimento' && (
          <div role="group" aria-label="Tipo de rendimento" className="seg">
            <button type="button" aria-pressed={!perda} onClick={() => setPerda(false)}>
              Ganho
            </button>
            <button type="button" aria-pressed={perda} onClick={() => setPerda(true)}>
              Perda
            </button>
          </div>
        )}
        <MoneyInput rotulo="Valor (R$) *" required autoFocus valor={valor} onValor={setValor} />
        {ativo.quantidade !== undefined && tipo !== 'rendimento' && (
          <label className="rotulo">
            Quantidade total depois deste {tipo}
            <input className="campo" inputMode="decimal" maxLength={18} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
          </label>
        )}
        <label className="rotulo">
          Data *
          <input
            type="date"
            className="campo"
            required
            min={ativo.dataCompra}
            max={hoje}
            value={data}
            onChange={(e) => setData(e.target.value)}
          />
        </label>
        {erro && (
          <p role="alert" className="text-sm font-medium text-down-texto">
            {erro}
          </p>
        )}
        <button type="submit" className="btn-ink w-full">
          Registrar
        </button>
      </form>
    </BottomSheet>
  )
}
