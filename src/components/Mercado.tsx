import { RefreshCw } from 'lucide-react'
import { IBOVESPA, simboloDe, useCotacoes } from '../lib/cotacoes'
import type { Cotacao, EstadoCotacao } from '../lib/cotacoes'
import { formatarDecimal, formatarMomento, formatarMoeda, formatarPctSinal } from '../lib/format'
import { useDados } from '../lib/store'
import { Card } from './Card'

const ENDERECO_FONTE: Record<Cotacao['fonte'], string> = {
  CoinGecko: 'https://www.coingecko.com',
  'brapi.dev': 'https://brapi.dev',
}

/** Preço, variação, fonte e horário de uma cotação, ou por que ela não está disponível. */
export function LinhaCotacao({ nome, estado, pontos }: { nome: string; estado: EstadoCotacao; pontos?: boolean }) {
  if (estado.tipo === 'carregando') {
    return (
      <div className="flex min-h-14 items-center justify-between gap-3">
        <span className="text-sm font-semibold">{nome}</span>
        <span className="suave text-xs motion-safe:animate-pulse">Carregando…</span>
      </div>
    )
  }
  if (estado.tipo === 'erro') {
    return (
      <div className="flex min-h-14 items-center justify-between gap-3">
        <span className="shrink-0 text-sm font-semibold">{nome}</span>
        <span className="text-right text-xs">
          <strong className="block font-semibold">Indisponível</strong>
          <span className="suave">{estado.mensagem}</span>
        </span>
      </div>
    )
  }
  const { preco, variacao, atualizadaEm, fonte } = estado.cotacao
  return (
    <div className="flex min-h-14 items-center justify-between gap-3">
      <div>
        <p className="text-sm font-semibold">{nome}</p>
        <p className="suave text-xs">
          <a href={ENDERECO_FONTE[fonte]} target="_blank" rel="noreferrer" className="underline">
            {fonte}
          </a>
          , {formatarMomento(atualizadaEm)}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold tabular-nums">{pontos ? `${formatarDecimal(preco)} pts` : formatarMoeda(preco)}</p>
        {variacao !== undefined && (
          <p className={`text-xs font-semibold ${variacao < 0 ? 'text-down-texto' : 'text-up-texto'}`}>
            {formatarPctSinal(variacao)} {fonte === 'CoinGecko' ? 'em 24 h' : 'no dia'}
          </p>
        )}
      </div>
    </div>
  )
}

export const AVISO_COTACAO = 'Cotações em reais, só para informação e sujeitas a atraso. Não são recomendação de compra ou venda.'

export function Mercado() {
  const { ativos } = useDados().dados
  // No máximo quatro ativos, para respeitar o limite de consultas gratuitas.
  const daCarteira = [...ativos].sort((a, b) => b.valorAtual - a.valorAtual).flatMap((a) => simboloDe(a) ?? [])
  const simbolos = [...new Set(['BTC', IBOVESPA, ...daCarteira])].slice(0, 6)
  const { estadoDe, atualizar, carregando } = useCotacoes(simbolos)
  const nomes: Record<string, string> = { BTC: 'Bitcoin', [IBOVESPA]: 'Ibovespa' }

  return (
    <Card aria-busy={carregando}>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Mercado</h2>
        <button
          type="button"
          className="-my-2 -mr-2 flex size-11 items-center justify-center rounded-full text-slate disabled:opacity-50"
          aria-label="Atualizar cotações"
          disabled={carregando}
          onClick={atualizar}
        >
          <RefreshCw size={18} aria-hidden className={carregando ? 'motion-safe:animate-spin' : ''} />
        </button>
      </div>
      <ul className="divide-y divide-sand/40">
        {simbolos.map((s) => (
          <li key={s}>
            <LinhaCotacao nome={nomes[s] ?? s} estado={estadoDe(s)} pontos={s === IBOVESPA} />
          </li>
        ))}
      </ul>
      <p className="suave mt-2 text-xs">{AVISO_COTACAO}</p>
    </Card>
  )
}
