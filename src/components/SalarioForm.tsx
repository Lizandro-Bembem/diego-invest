import { Check, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { confirmarPendentes, excluirSalario, salvarSalario, validarInicioSalario } from '../lib/acoes'
import type { ModoSalario } from '../lib/acoes'
import { isoLocal } from '../lib/calc'
import { salarioAtual, salariosPendentes } from '../lib/financas'
import { NOMES_PERIODICIDADE, formatarData, formatarMoeda } from '../lib/format'
import { useDados } from '../lib/store'
import { PERIODICIDADES } from '../types'
import type { Pagamento, Periodicidade } from '../types'
import { BottomSheet, Confirmar } from './BottomSheet'
import { Erro } from './Erro'
import { MoneyInput } from './MoneyInput'
import { PagamentoForm } from './PagamentoForm'

export function SalarioForm({ onFechar }: { onFechar: () => void }) {
  const { dados, atualizar } = useDados()
  const atual = salarioAtual(dados)
  const [modo, setModo] = useState<ModoSalario>('correcao')
  const [valor, setValor] = useState(atual?.valor ?? null)
  const [periodicidade, setPeriodicidade] = useState<Periodicidade>(atual?.periodicidade ?? 'mensal')
  const [inicio, setInicio] = useState(atual?.inicio ?? '')
  const [fim, setFim] = useState(atual?.fim ?? '')
  const [erro, setErro] = useState('')
  const [excluindo, setExcluindo] = useState(false)
  const [registro, setRegistro] = useState<{ pagamento?: Pagamento; previsto?: string }>()

  function mudarModo(novo: ModoSalario) {
    setModo(novo)
    setInicio(novo === 'reajuste' ? isoLocal(new Date()) : (atual?.inicio ?? ''))
    setFim(novo === 'reajuste' ? '' : (atual?.fim ?? ''))
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!valor) return setErro('Informe um valor maior que zero.')
    if (!inicio) return setErro('Informe a data do primeiro pagamento com esse valor.')
    const erroInicio = validarInicioSalario(dados, inicio, modo)
    if (erroInicio) return setErro(erroInicio)
    if (fim && fim < inicio) return setErro('O último pagamento não pode ser antes do primeiro.')
    atualizar((d) => salvarSalario(d, { valor, periodicidade, inicio, fim: fim || undefined }, modo), 'Salário salvo.')
    onFechar()
  }

  if (registro) return <PagamentoForm {...registro} onFechar={() => setRegistro(undefined)} />
  if (excluindo) {
    return (
      <Confirmar
        titulo="Excluir salário?"
        texto="O app deixa de prever novos pagamentos. Os que você já registrou continuam no histórico e nos relatórios."
        acao="Excluir"
        onFechar={() => setExcluindo(false)}
        onConfirmar={() => {
          atualizar(excluirSalario, 'Salário excluído.')
          onFechar()
        }}
      />
    )
  }

  return (
    <BottomSheet titulo={atual ? 'Editar salário' : 'Cadastrar salário'} onFechar={onFechar}>
      {atual && <Pagamentos onAbrir={setRegistro} />}
      <form noValidate onSubmit={enviar} className="space-y-4">
        {atual && (
          <div>
            <h3 className="mb-3 font-semibold">Dados do salário</h3>
            <div role="group" aria-label="O que você quer fazer" className="seg">
              <button type="button" aria-pressed={modo === 'correcao'} onClick={() => mudarModo('correcao')}>
                Corrigir
              </button>
              <button type="button" aria-pressed={modo === 'reajuste'} onClick={() => mudarModo('reajuste')}>
                Novo valor
              </button>
            </div>
            <p className="suave mt-2 text-xs">
              {modo === 'correcao'
                ? 'Troca as informações do salário atual. Os pagamentos já registrados não mudam.'
                : 'Para aumento ou mudança: o salário anterior vale até a nova data. Os pagamentos já registrados não mudam.'}
            </p>
          </div>
        )}
        <MoneyInput rotulo="Valor líquido de cada pagamento (R$) *" required valor={valor} onValor={setValor} />
        <label className="rotulo">
          Periodicidade *
          <select
            className="campo"
            value={periodicidade}
            onChange={(e) => setPeriodicidade(PERIODICIDADES.find((p) => p === e.target.value) ?? 'mensal')}
          >
            {PERIODICIDADES.map((p) => (
              <option key={p} value={p}>
                {NOMES_PERIODICIDADE[p]}
              </option>
            ))}
          </select>
        </label>
        <div className="grade-campos">
          <label className="rotulo">
            Primeiro pagamento *
            <input type="date" className="campo" required value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <label className="rotulo">
            Último pagamento (opcional)
            <input type="date" className="campo" aria-describedby="ajuda-ultimo" min={inicio} value={fim} onChange={(e) => setFim(e.target.value)} />
          </label>
        </div>
        <div className="suave space-y-1 text-xs">
          <p>
            <strong className="font-semibold">Primeiro pagamento:</strong> serve só para prever os próximos. O dia pode variar, e a
            data real você informa ao registrar cada pagamento.
          </p>
          <p id="ajuda-ultimo">
            <strong className="font-semibold">Último pagamento:</strong> preencha só se este salário vai acabar ou já acabou. Vazio,
            ele continua sem data para terminar.
          </p>
        </div>
        <Erro texto={erro} />
        <button type="submit" className="btn-ink w-full">
          Salvar salário
        </button>
        {atual && (
          <button type="button" className="btn-claro w-full text-down-texto" onClick={() => setExcluindo(true)}>
            <Trash2 size={18} aria-hidden /> Excluir salário
          </button>
        )}
      </form>
    </BottomSheet>
  )
}

function Pagamentos({ onAbrir }: { onAbrir: (r: { pagamento?: Pagamento; previsto?: string }) => void }) {
  const { dados, atualizar } = useDados()
  const hoje = isoLocal(new Date())
  const pendentes = salariosPendentes(dados, hoje).reverse()
  const recebidos = [...dados.pagamentos].sort((a, b) => b.data.localeCompare(a.data))
  const lista = 'max-h-60 divide-y divide-sand/40 overflow-y-auto rounded-2xl bg-card px-4'
  const item = 'flex min-h-12 w-full items-center justify-between gap-3 text-left text-sm'
  return (
    <section className="mb-6 space-y-3">
      <button type="button" className="btn-ink w-full" onClick={() => onAbrir({})}>
        <Plus size={18} aria-hidden /> Registrar pagamento recebido
      </button>
      {pendentes.length > 0 && (
        <>
          <h3 className="text-sm font-semibold">
            A confirmar <span className="suave font-medium">(não contam nos relatórios até você registrar)</span>
          </h3>
          <ul className={lista}>
            {pendentes.map((o) => (
              <li key={o.chave}>
                <button type="button" className={item} onClick={() => onAbrir({ previsto: o.data })}>
                  <span>Previsto para {formatarData(o.data)}</span>
                  <span className="font-semibold text-gold-texto">Registrar</span>
                </button>
              </li>
            ))}
          </ul>
          {pendentes.length > 1 && (
            <button
              type="button"
              className="btn-claro w-full"
              onClick={() => atualizar((d) => confirmarPendentes(d, hoje), `${pendentes.length} pagamentos registrados.`)}
            >
              <Check size={18} aria-hidden /> Recebi todos nessas datas
            </button>
          )}
        </>
      )}
      {recebidos.length > 0 && (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-gold-texto">
            Pagamentos recebidos ({recebidos.length})
          </summary>
          <ul className={lista}>
            {recebidos.map((p) => (
              <li key={p.id}>
                <button type="button" className={item} onClick={() => onAbrir({ pagamento: p })}>
                  <span>
                    {formatarData(p.data)}
                    {!p.previsto && <span className="suave"> · extra</span>}
                  </span>
                  <span className="font-semibold">{formatarMoeda(p.valor)}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
