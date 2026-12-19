import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AtivoForm } from '../components/AtivoForm'
import { GraficoLinha } from '../components/GraficoLinha'
import { BottomSheet, Confirmar } from '../components/BottomSheet'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { ItemMovimentacao } from '../components/ItemMovimentacao'
import { AVISO_COTACAO, LinhaCotacao } from '../components/Mercado'
import { MoneyInput } from '../components/MoneyInput'
import { MoneyText } from '../components/MoneyText'
import { Olho } from '../components/Olho'
import { ProgressBar } from '../components/ProgressBar'
import { StatusChip } from '../components/StatusChip'
import { editarAtivo, excluirAtivo, registrarMovimentacao } from '../lib/acoes'
import * as calc from '../lib/calc'
import { NOMES_TIPO, formatarData, formatarQuantidade, lerQuantidade, formatarMoeda, formatarPctSinal } from '../lib/format'
import { simboloDe, useCotacoes } from '../lib/cotacoes'
import { useDados } from '../lib/store'
import { useHoje } from '../lib/useHoje'
import { useOcultos } from '../lib/useOcultos'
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

  const { oculto } = useOcultos()
  const chave = `ativo:${ativo.id}`
  const rent = calc.rentabilidade(ativo)
  const status = calc.statusDe(rent)
  const progresso = calc.progressoMetaAtivo(ativo)
  const movs = dados.movimentacoes.filter((m) => m.ativoId === ativo.id).sort((a, b) => b.data.localeCompare(a.data))
  const evolucao = calc.evolucaoAtivo(ativo, movs, calc.mesesDaCarteira([ativo], useHoje(), 60))
  const fechar = () => setAberto(undefined)

  return (
    <div className="space-y-4">
      <Cabecalho titulo={ativo.nome} voltar="/carteira" />

      <Card>
        <p className="suave text-sm font-medium">{ativo.ticker ? `${ativo.ticker} · ${ativo.categoria}` : ativo.categoria}</p>
        <p className="flex items-center justify-between gap-2">
          <MoneyText valor={ativo.valorAtual} oculto={oculto(chave)} className="text-4xl" />
          <Olho className="-mr-2" chave={chave} nome="valor atual" />
        </p>
        <div className="mt-2 mb-4 flex items-center justify-between gap-2">
          <span className="suave text-sm">
            <strong className="font-semibold text-ink">{formatarPctSinal(rent)}</strong> desde a compra
          </span>
          <StatusChip status={status} />
        </div>
        <GraficoLinha titulo="Evolução do ativo" dados={evolucao} altura={190} formatar={(v) => formatarMoeda(v, oculto(chave))} />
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
        <dl className="text-sm">
          <LinhaValor nome="Valor investido" valor={ativo.valorInvestido} chave={`ativo-investido:${ativo.id}`} />
          <LinhaValor nome="Rendimento" valor={ativo.valorAtual - ativo.valorInvestido} chave={`ativo-rendimento:${ativo.id}`} />
          {ativo.metaValor !== undefined && <LinhaValor nome="Meta financeira" valor={ativo.metaValor} chave={`ativo-meta:${ativo.id}`} />}
          <div className="flex min-h-11 items-center justify-between gap-3">
            <dt className="suave">Data da compra</dt>
            <dd className="font-semibold">{formatarData(ativo.dataCompra)}</dd>
          </div>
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
              <ItemMovimentacao key={m.id} mov={m} />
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
  const { atualizar } = useDados()
  const { oculto } = useOcultos()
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
            Pela cotação, sua posição vale <strong className="font-semibold">{formatarMoeda(valor, oculto(`ativo:${ativo.id}`))}</strong>.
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

function LinhaValor({ nome, valor, chave }: { nome: string; valor: number; chave: string }) {
  const { oculto } = useOcultos()
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <dt className="suave">{nome}</dt>
      <dd className="flex items-center font-semibold">
        {formatarMoeda(valor, oculto(chave))}
        <Olho className="-mr-3" chave={chave} nome={nome.toLowerCase()} />
      </dd>
    </div>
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
