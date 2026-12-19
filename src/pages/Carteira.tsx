import { Plus, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AtivoForm } from '../components/AtivoForm'
import { BottomSheet } from '../components/BottomSheet'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { CategoriaIcone } from '../components/CategoriaIcone'
import { Olho } from '../components/Olho'
import { ProgressBar } from '../components/ProgressBar'
import { StatusChip } from '../components/StatusChip'
import * as calc from '../lib/calc'
import { formatarData, formatarMoeda, formatarPctSinal } from '../lib/format'
import { useDados } from '../lib/store'
import { useOcultos } from '../lib/useOcultos'
import { CATEGORIAS, STATUS } from '../types'
import type { Categoria, Status } from '../types'

const ORDENS = ['Rentabilidade', 'Valor', 'Nome', 'Data'] as const
type Ordem = (typeof ORDENS)[number]

const COR_STATUS: Record<Status, string> = { 'Em alta': 'bg-up', Estável: 'bg-slate', 'Em queda': 'bg-down' }

export function Carteira() {
  const { ativos, movimentacoes } = useDados().dados
  const { oculto } = useOcultos()
  const [categoria, setCategoria] = useState<Categoria>()
  const [status, setStatus] = useState<Status>()
  const [ordem, setOrdem] = useState<Ordem>('Rentabilidade')
  const [aberto, setAberto] = useState<'filtro' | 'novo'>()

  const itens = ativos.map((ativo) => {
    const rent = calc.rentabilidade(ativo)
    return { ativo, rent, status: calc.statusDe(rent), ultima: calc.ultimaMovimentacao(ativo, movimentacoes) }
  })
  type Item = (typeof itens)[number]
  const comparar: Record<Ordem, (a: Item, b: Item) => number> = {
    Rentabilidade: (a, b) => b.rent - a.rent,
    Valor: (a, b) => b.ativo.valorAtual - a.ativo.valorAtual,
    Nome: (a, b) => a.ativo.nome.localeCompare(b.ativo.nome, 'pt-BR'),
    Data: (a, b) => b.ultima.localeCompare(a.ultima),
  }
  const visiveis = itens
    .filter((i) => (!categoria || i.ativo.categoria === categoria) && (!status || i.status === status))
    .sort(comparar[ordem])

  const contar = (c: Categoria) => ativos.filter((a) => a.categoria === c).length
  // "Fundos" só ganha chip quando houver algum.
  const chips = CATEGORIAS.filter((c) => c !== 'Fundos' || c === categoria || contar(c) > 0)
  const limpar = () => {
    setCategoria(undefined)
    setStatus(undefined)
  }

  return (
    <div className="space-y-4">
      <Cabecalho
        titulo="Carteira"
        voltar="/"
        acao={
          <button
            type="button"
            className="btn-icone relative"
            aria-label={categoria || status ? 'Filtrar (filtro ativo)' : 'Filtrar'}
            onClick={() => setAberto('filtro')}
          >
            <SlidersHorizontal size={20} aria-hidden />
            {(categoria || status) && <span className="absolute top-2.5 right-2.5 size-2.5 rounded-full bg-gold ring-2 ring-card" />}
          </button>
        }
      />

      {ativos.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="mb-5 font-medium">Nenhum ativo por aqui ainda</p>
          <button type="button" className="btn-ink" onClick={() => setAberto('novo')}>
            Adicionar primeiro ativo
          </button>
        </Card>
      ) : (
        <>
          <div role="group" aria-label="Categoria" className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-6 -mb-2 [scrollbar-width:none]">
            <button type="button" className="chip" aria-pressed={!categoria} onClick={() => setCategoria(undefined)}>
              Todos ({ativos.length})
            </button>
            {chips.map((c) => (
              <button key={c} type="button" className="chip" aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
                {c} ({contar(c)})
              </button>
            ))}
          </div>

          <label className="suave flex items-center justify-end gap-1 text-sm">
            Ordenar por
            <select
              className="min-h-11 rounded-full bg-transparent px-2 text-base font-semibold text-ink"
              value={ordem}
              onChange={(e) => setOrdem(ORDENS.find((o) => o === e.target.value) ?? 'Rentabilidade')}
            >
              {ORDENS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>

          {visiveis.length === 0 && (
            <Card className="text-center text-sm">
              <p className="mb-4">Nenhum ativo com esses filtros.</p>
              <button type="button" className="btn-claro" onClick={limpar}>
                Limpar filtros
              </button>
            </Card>
          )}
          <ol className="relative space-y-4 pl-6 before:absolute before:top-6 before:bottom-6 before:left-[5px] before:w-px before:bg-sand">
            {visiveis.map(({ ativo: a, rent, status: s, ultima }) => {
              const progresso = calc.progressoMetaAtivo(a)
              return (
                <li key={a.id} className="relative">
                  <span aria-hidden className={`absolute top-8 -left-6 size-[11px] rounded-full ring-4 ring-cream ${COR_STATUS[s]}`} />
                    <Card className="relative space-y-3 p-4">
                      <div className="flex items-center gap-3">
                        <CategoriaIcone categoria={a.categoria} />
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-sm font-semibold">
                            {/* O link cobre o cartão inteiro; só o olho fica por cima. */}
                            <Link to={`/ativo/${a.id}`} className="after:absolute after:inset-0 after:rounded-[28px]">
                              {a.nome}
                            </Link>
                          </h2>
                          <p className="suave truncate text-xs">{a.ticker ? `${a.ticker} · ${a.categoria}` : a.categoria}</p>
                        </div>
                        <StatusChip status={s} />
                      </div>
                      <div className="flex items-end justify-between gap-2">
                        <div>
                          <p className="flex items-center text-lg font-bold">
                            {formatarMoeda(a.valorAtual, oculto(`ativo:${a.id}`))}
                            <Olho className="relative z-1 -my-2" chave={`ativo:${a.id}`} nome={`valor de ${a.nome}`} />
                          </p>
                          <p className="suave text-xs">Última mov. {formatarData(ultima)}</p>
                        </div>
                        <StatusChip status={s} texto={formatarPctSinal(rent)} />
                      </div>
                      {progresso !== undefined && (
                        <ProgressBar valor={progresso} emQueda={s === 'Em queda'} rotulo={`Meta de ${a.nome}`} />
                      )}
                    </Card>
                </li>
              )
            })}
          </ol>
        </>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-10 mx-auto flex max-w-[430px] justify-end px-4">
        <button
          type="button"
          aria-label="Novo ativo"
          className="pointer-events-auto flex size-14 items-center justify-center rounded-full bg-gold text-[#101418] shadow-card transition active:scale-95"
          onClick={() => setAberto('novo')}
        >
          <Plus size={26} aria-hidden />
        </button>
      </div>

      {aberto === 'novo' && <AtivoForm onFechar={() => setAberto(undefined)} />}
      {aberto === 'filtro' && (
        <BottomSheet titulo="Filtrar ativos" onFechar={() => setAberto(undefined)}>
          <Opcoes titulo="Categoria" opcoes={CATEGORIAS} valor={categoria} onMudar={setCategoria} />
          <Opcoes titulo="Status" opcoes={STATUS} valor={status} onMudar={setStatus} />
          <div className="mt-6 flex gap-3">
            <button type="button" className="btn-claro flex-1" onClick={limpar}>
              Limpar
            </button>
            <button type="button" className="btn-ink flex-1" onClick={() => setAberto(undefined)}>
              Ver {visiveis.length} {visiveis.length === 1 ? 'ativo' : 'ativos'}
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  )
}

interface PropsOpcoes<T extends string> {
  titulo: string
  opcoes: readonly T[]
  valor: T | undefined
  onMudar: (v: T | undefined) => void
}

/** Tocar na opção já escolhida desmarca. */
function Opcoes<T extends string>({ titulo, opcoes, valor, onMudar }: PropsOpcoes<T>) {
  return (
    <fieldset className="mb-4">
      <legend className="rotulo mb-2">{titulo}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <button key={o} type="button" className="chip" aria-pressed={valor === o} onClick={() => onMudar(valor === o ? undefined : o)}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
