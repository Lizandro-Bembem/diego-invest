import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { excluirSalario, salvarSalario, validarInicioSalario } from '../lib/acoes'
import type { ModoSalario } from '../lib/acoes'
import { isoLocal } from '../lib/calc'
import { salarioAtual } from '../lib/financas'
import { NOMES_PERIODICIDADE } from '../lib/format'
import { useDados } from '../lib/store'
import { PERIODICIDADES } from '../types'
import type { Periodicidade } from '../types'
import { BottomSheet, Confirmar } from './BottomSheet'
import { Erro } from './Erro'
import { MoneyInput } from './MoneyInput'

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

  if (excluindo) {
    return (
      <Confirmar
        titulo="Excluir salário?"
        texto="O salário e seus reajustes sairão de todos os relatórios, inclusive dos meses passados. Se você só parou de receber, cancele e preencha “Último pagamento”."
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
      <form noValidate onSubmit={enviar} className="space-y-4">
        {atual && (
          <div>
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
                ? 'Troca as informações do salário atual, inclusive nos meses que já passaram.'
                : 'Para aumento ou mudança: o salário anterior continua valendo até a nova data.'}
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
        <div className="grid grid-cols-2 gap-3">
          <label className="rotulo min-w-0">
            Primeiro pagamento *
            <input type="date" className="campo min-w-0" required value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <label className="rotulo min-w-0">
            Último (opcional)
            <input type="date" className="campo min-w-0" min={inicio} value={fim} onChange={(e) => setFim(e.target.value)} />
          </label>
        </div>
        <p className="suave text-xs">Cada pagamento entra nos totais só quando a data chega, nunca antes.</p>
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
