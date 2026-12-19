import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { excluirLancamento, salvarLancamento } from '../lib/acoes'
import { isoLocal } from '../lib/calc'
import { useDados } from '../lib/store'
import { CATEGORIAS_DESPESA, CATEGORIAS_RECEITA } from '../types'
import type { Lancamento, TipoLancamento } from '../types'
import { BottomSheet, Confirmar } from './BottomSheet'
import { Erro } from './Erro'
import { MoneyInput } from './MoneyInput'

/** Sem `lancamento`, cadastra um novo do `tipo`. */
export function LancamentoForm({ tipo, lancamento, onFechar }: { tipo: TipoLancamento; lancamento?: Lancamento; onFechar: () => void }) {
  const { atualizar } = useDados()
  const [valor, setValor] = useState(lancamento?.valor ?? null)
  const [data, setData] = useState(lancamento?.data ?? isoLocal(new Date()))
  const [categoria, setCategoria] = useState(lancamento?.categoria ?? '')
  const [descricao, setDescricao] = useState(lancamento?.descricao ?? '')
  const [recorrente, setRecorrente] = useState(lancamento?.recorrente ?? false)
  const [fim, setFim] = useState(lancamento?.fim ?? '')
  const [erro, setErro] = useState('')
  const [excluindo, setExcluindo] = useState(false)

  const nome = tipo === 'receita' ? 'receita' : 'despesa'
  const categorias: readonly string[] = tipo === 'receita' ? CATEGORIAS_RECEITA : CATEGORIAS_DESPESA

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!valor) return setErro('Informe um valor maior que zero.')
    if (!data) return setErro('Informe a data.')
    if (!categoria) return setErro('Escolha a categoria.')
    if (recorrente && fim && fim < data) return setErro('O fim da repetição deve ser depois da primeira data.')
    const campos = {
      tipo, valor, data, categoria, recorrente,
      descricao: descricao.trim() || undefined,
      fim: (recorrente && fim) || undefined,
    }
    atualizar((d) => salvarLancamento(d, campos, lancamento?.id), `${tipo === 'receita' ? 'Receita' : 'Despesa'} salva.`)
    onFechar()
  }

  if (excluindo && lancamento) {
    return (
      <Confirmar
        titulo={`Excluir ${nome}?`}
        texto={
          lancamento.recorrente
            ? `Todas as repetições desta ${nome} sairão dos relatórios, inclusive as passadas. Para só parar de repetir, cancele e preencha “Repetir até”.`
            : `Esta ${nome} sairá dos totais e relatórios. Isso não pode ser desfeito.`
        }
        acao="Excluir"
        onFechar={() => setExcluindo(false)}
        onConfirmar={() => {
          atualizar((d) => excluirLancamento(d, lancamento.id), `${tipo === 'receita' ? 'Receita' : 'Despesa'} excluída.`)
          onFechar()
        }}
      />
    )
  }

  return (
    <BottomSheet titulo={lancamento ? `Editar ${nome}` : `Nova ${nome}`} onFechar={onFechar}>
      <form noValidate onSubmit={enviar} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <MoneyInput rotulo="Valor (R$) *" required autoFocus={!lancamento} valor={valor} onValor={setValor} />
          <label className="rotulo min-w-0">
            Data *
            <input type="date" className="campo min-w-0" required value={data} onChange={(e) => setData(e.target.value)} />
          </label>
        </div>
        <label className="rotulo">
          Categoria *
          <select className="campo" required value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="" disabled>
              Escolha
            </option>
            {/* Um backup pode trazer uma categoria fora da lista. */}
            {[...new Set([...categorias, ...(categoria ? [categoria] : [])])].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="rotulo">
          Descrição
          <input className="campo" maxLength={80} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </label>
        <label className="flex min-h-12 items-center justify-between gap-3 text-sm font-medium">
          Repete todo mês
          <input type="checkbox" role="switch" className="interruptor" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)} />
        </label>
        {recorrente && (
          <div>
            <label className="rotulo">
              Repetir até (opcional)
              <input type="date" className="campo" min={data} value={fim} onChange={(e) => setFim(e.target.value)} />
            </label>
            <p className="suave mt-2 text-xs">
              Cada repetição só entra nos totais quando a data chega. Mudar o valor aqui muda também as repetições passadas; se o
              preço mudou, encerre esta e cadastre outra.
            </p>
          </div>
        )}
        <Erro texto={erro} />
        <button type="submit" className="btn-ink w-full">
          Salvar {nome}
        </button>
        {lancamento && (
          <button type="button" className="btn-claro w-full text-down-texto" onClick={() => setExcluindo(true)}>
            <Trash2 size={18} aria-hidden /> Excluir {nome}
          </button>
        )}
      </form>
    </BottomSheet>
  )
}
