import { useCallback, useEffect, useState } from 'react'
import type { Ativo } from '../types'

export interface Cotacao {
  preco: number
  /** Variação em fração; ausente se a fonte não informar. */
  variacao?: number
  /** Momento (ms) do preço segundo a fonte, não da consulta. */
  atualizadaEm: number
  fonte: 'CoinGecko' | 'brapi.dev'
}
export type EstadoCotacao = { tipo: 'carregando' } | { tipo: 'ok'; cotacao: Cotacao } | { tipo: 'erro'; mensagem: string }

export const IBOVESPA = '^BVSP'

/** Códigos aceitos na CoinGecko. shortcut: só as moedas mais comuns; incluir outras aqui quando alguém pedir. */
const MOEDAS: Record<string, string> = {
  BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', XRP: 'ripple', ADA: 'cardano', USDT: 'tether', USDC: 'usd-coin',
}
/** A brapi gratuita renova os preços a cada 30 minutos e limita a 1.000 consultas por mês. */
const VALIDADE_BRAPI_MS = 30 * 60_000
const VALIDADE_MS = 5 * 60_000
/** A brapi libera estes sem chave. */
const SEM_CHAVE = ['PETR4', 'MGLU3', 'VALE3', 'ITUB4']
const FALTA_CHAVE = 'Requer a chave BRAPI_TOKEN no servidor (veja o README).'
const cache = new Map<string, { em: number; cotacao: Cotacao }>()

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const preco = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
const fracao = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v / 100 : undefined)

/** Código de mercado do ativo, ou undefined se não houver cotação para ele. */
export function simboloDe(a: Ativo): string | undefined {
  const ticker = a.ticker?.trim().toUpperCase()
  if (!ticker) return undefined
  if (a.categoria === 'Cripto') return ticker in MOEDAS ? ticker : undefined
  return (a.categoria === 'Ações' || a.categoria === 'FIIs') && /^[A-Z0-9]{4}\d{1,2}$/.test(ticker) ? ticker : undefined
}

class ErroCotacao extends Error {}

async function buscarJson(url: string): Promise<unknown> {
  let r: Response
  try {
    r = await fetch(url, { signal: AbortSignal.timeout(10_000) })
  } catch {
    throw new ErroCotacao('Sem resposta da fonte. Verifique sua conexão.')
  }
  if (r.status === 429) throw new ErroCotacao('Limite de consultas atingido. Tente de novo em alguns minutos.')
  if (r.status === 401) throw new ErroCotacao(import.meta.env.VITE_TEM_CHAVE_BRAPI ? 'A chave BRAPI_TOKEN não foi aceita.' : FALTA_CHAVE)
  if (r.status === 403) throw new ErroCotacao('Não incluída no seu plano da fonte.')
  if (r.status === 404) throw new ErroCotacao('Código não encontrado na fonte.')
  if (!r.ok) throw new ErroCotacao('Fonte indisponível no momento.')
  try {
    return await r.json()
  } catch {
    throw new ErroCotacao('Serviço de cotações não configurado neste servidor.')
  }
}

export function lerCoinGecko(v: unknown, id: string): Cotacao | undefined {
  const m = ehObjeto(v) ? v[id] : undefined
  if (!ehObjeto(m) || !preco(m.brl) || !preco(m.last_updated_at)) return undefined
  return { preco: m.brl, variacao: fracao(m.brl_24h_change), atualizadaEm: m.last_updated_at * 1000, fonte: 'CoinGecko' }
}

export function lerBrapi(v: unknown): Cotacao | undefined {
  const r: unknown = ehObjeto(v) && Array.isArray(v.results) ? v.results[0] : undefined
  if (!ehObjeto(r) || !preco(r.regularMarketPrice) || typeof r.regularMarketTime !== 'string') return undefined
  const atualizadaEm = Date.parse(r.regularMarketTime)
  if (Number.isNaN(atualizadaEm)) return undefined
  return { preco: r.regularMarketPrice, variacao: fracao(r.regularMarketChangePercent), atualizadaEm, fonte: 'brapi.dev' }
}

const emAndamento = new Map<string, Promise<EstadoCotacao>>()
/** Pedidos simultâneos do mesmo código compartilham uma única consulta. */
function buscar(simbolo: string, forcar: boolean): Promise<EstadoCotacao> {
  const atual = emAndamento.get(simbolo) ?? consultar(simbolo, forcar).finally(() => emAndamento.delete(simbolo))
  emAndamento.set(simbolo, atual)
  return atual
}

let filaBrapi: Promise<unknown> = Promise.resolve()
/** O plano gratuito da brapi aceita uma consulta por vez; pedidos juntos voltariam com erro 429. */
function naFila(url: string): Promise<unknown> {
  const pedido = filaBrapi.then(() => buscarJson(url))
  filaBrapi = pedido.catch(() => undefined)
  return pedido
}

async function consultar(simbolo: string, forcar: boolean): Promise<EstadoCotacao> {
  if (!import.meta.env.VITE_TEM_CHAVE_BRAPI && !MOEDAS[simbolo] && !SEM_CHAVE.includes(simbolo)) {
    return { tipo: 'erro', mensagem: FALTA_CHAVE }
  }
  const salvo = cache.get(simbolo)
  if (!forcar && salvo && Date.now() - salvo.em < (MOEDAS[simbolo] ? VALIDADE_MS : VALIDADE_BRAPI_MS)) return { tipo: 'ok', cotacao: salvo.cotacao }
  try {
    const id = MOEDAS[simbolo]
    const cotacao = id
      ? lerCoinGecko(
          await buscarJson(
            `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=brl&include_24hr_change=true&include_last_updated_at=true`,
          ),
          id,
        )
      : lerBrapi(await naFila(`/api/brapi/quote/${encodeURIComponent(simbolo)}`))
    if (!cotacao) throw new ErroCotacao('A fonte respondeu em um formato inesperado.')
    cache.set(simbolo, { em: Date.now(), cotacao })
    return { tipo: 'ok', cotacao }
  } catch (e) {
    // Sem preço novo, não mostra o antigo como se fosse atual.
    cache.delete(simbolo)
    return { tipo: 'erro', mensagem: e instanceof ErroCotacao ? e.message : 'Cotação indisponível.' }
  }
}

export function useCotacoes(simbolos: string[]) {
  const chave = simbolos.join(',')
  const [estados, setEstados] = useState<Record<string, EstadoCotacao>>({})
  const [pedido, setPedido] = useState(0)

  useEffect(() => {
    let ativo = true
    for (const s of chave ? chave.split(',') : []) {
      void buscar(s, pedido > 0).then((estado) => {
        if (ativo) setEstados((atual) => ({ ...atual, [s]: estado }))
      })
    }
    return () => {
      ativo = false
    }
  }, [chave, pedido])

  const atualizar = useCallback(() => {
    setEstados({})
    setPedido((p) => p + 1)
  }, [])
  const estadoDe = (s: string): EstadoCotacao => estados[s] ?? { tipo: 'carregando' }
  return { estadoDe, atualizar, carregando: simbolos.some((s) => estadoDe(s).tipo === 'carregando') }
}
