import { useState } from 'react'
import type { FormEvent } from 'react'
import { adicionarAtivo, aporteInicial, editarAtivo } from '../lib/acoes'
import { isoLocal } from '../lib/calc'
import { formatarData, formatarQuantidade, lerQuantidade } from '../lib/format'
import { useDados } from '../lib/store'
import { CATEGORIAS } from '../types'
import type { Ativo, Categoria } from '../types'
import { BottomSheet } from './BottomSheet'
import { MoneyInput } from './MoneyInput'

/** Sem `ativo`, cadastra um novo. */
export function AtivoForm({ ativo, onFechar }: { ativo?: Ativo; onFechar: () => void }) {
  const { dados, atualizar } = useDados()
  const hoje = isoLocal(new Date())
  const [nome, setNome] = useState(ativo?.nome ?? '')
  const [ticker, setTicker] = useState(ativo?.ticker ?? '')
  const [categoria, setCategoria] = useState<Categoria | undefined>(ativo?.categoria)
  const [investido, setInvestido] = useState(ativo?.valorInvestido ?? null)
  const [atual, setAtual] = useState(ativo?.valorAtual ?? null)
  const [data, setData] = useState(ativo?.dataCompra ?? hoje)
  const [metaValor, setMetaValor] = useState(ativo?.metaValor ?? null)
  const [quantidade, setQuantidade] = useState(ativo?.quantidade ? formatarQuantidade(ativo.quantidade) : '')
  const [observacao, setObservacao] = useState(ativo?.observacao ?? '')
  const [erro, setErro] = useState('')

  // A compra não pode ficar depois de uma movimentação já registrada.
  const inicial = ativo && aporteInicial(ativo, dados.movimentacoes)
  const dataLimite = dados.movimentacoes
    .filter((m) => m.ativoId === ativo?.id && m !== inicial)
    .reduce((menor, m) => (m.data < menor ? m.data : menor), hoje)

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!nome.trim()) return setErro('Informe o nome do ativo.')
    if (!categoria) return setErro('Escolha a categoria.')
    // Um ativo totalmente resgatado vale zero e ainda pode ser editado.
    const valido = (v: number | null): v is number => v !== null && (v > 0 || ativo !== undefined)
    if (!valido(investido)) return setErro('Informe um valor investido maior que zero.')
    if (!valido(atual)) return setErro('Informe um valor atual maior que zero.')
    const qtd = lerQuantidade(quantidade)
    if (quantidade.trim() && !qtd) return setErro('Use uma quantidade maior que zero, como 100 ou 0,015.')
    if (!data) return setErro('Informe a data da compra.')
    if (data > dataLimite) return setErro(`A data da compra deve ser até ${formatarData(dataLimite)}.`)

    const campos = {
      nome: nome.trim(),
      ticker: ticker.trim().toUpperCase() || undefined,
      categoria,
      quantidade: qtd,
      valorInvestido: investido,
      valorAtual: atual,
      dataCompra: data,
      metaValor: metaValor || undefined,
      observacao: observacao.trim() || undefined,
    }
    atualizar((d) => (ativo ? editarAtivo(d, { ...campos, id: ativo.id }, hoje) : adicionarAtivo(d, campos)), ativo ? 'Ativo atualizado.' : 'Ativo adicionado.')
    onFechar()
  }

  return (
    <BottomSheet titulo={ativo ? 'Editar ativo' : 'Novo ativo'} onFechar={onFechar}>
      <form noValidate onSubmit={enviar} className="space-y-4">
        <label className="rotulo">
          Nome *
          <input className="campo" required maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="rotulo">
            Categoria *
            <select
              className="campo"
              required
              value={categoria ?? ''}
              onChange={(e) => setCategoria(CATEGORIAS.find((c) => c === e.target.value))}
            >
              <option value="" disabled>
                Escolha
              </option>
              {CATEGORIAS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="rotulo">
            Ticker
            <input
              className="campo uppercase placeholder:normal-case"
              maxLength={10}
              placeholder="Ex.: PETR4"
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
            />
          </label>
          <MoneyInput rotulo="Valor investido (R$) *" required valor={investido} onValor={setInvestido} />
          <MoneyInput rotulo="Valor atual (R$) *" required valor={atual} onValor={setAtual} />
          <label className="rotulo min-w-0">
            Data da compra *
            <input
              type="date"
              className="campo min-w-0"
              required
              max={dataLimite}
              value={data}
              onChange={(e) => setData(e.target.value)}
            />
          </label>
          <MoneyInput rotulo="Meta (R$)" valor={metaValor} onValor={setMetaValor} />
          <label className="rotulo col-span-2">
            Quantidade (opcional, para usar a cotação de mercado)
            <input
              className="campo"
              inputMode="decimal"
              maxLength={18}
              placeholder="Ex.: 100 ou 0,015"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
            />
          </label>
        </div>
        <label className="rotulo">
          Observação
          <textarea
            className="campo py-3"
            rows={2}
            maxLength={300}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
          />
        </label>
        {erro && (
          <p role="alert" className="text-sm font-medium text-down-texto">
            {erro}
          </p>
        )}
        <button type="submit" className="btn-ink w-full">
          {ativo ? 'Salvar alterações' : 'Adicionar ativo'}
        </button>
      </form>
    </BottomSheet>
  )
}
