import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { excluirPagamento, salvarPagamento } from '../lib/acoes'
import { isoLocal } from '../lib/calc'
import { salarioAtual, salariosEsperados, salariosPendentes, somarDias } from '../lib/financas'
import { formatarData } from '../lib/format'
import { useDados } from '../lib/store'
import type { Pagamento } from '../types'
import { BottomSheet, Confirmar } from './BottomSheet'
import { Erro } from './Erro'
import { MoneyInput } from './MoneyInput'

/** Com `pagamento`, edita; sem ele, registra o que era esperado em `previsto` (ou o mais antigo pendente). */
export function PagamentoForm({ pagamento, previsto, onFechar }: { pagamento?: Pagamento; previsto?: string; onFechar: () => void }) {
  const { dados, atualizar } = useDados()
  const hoje = isoLocal(new Date())
  // O próximo também aparece, para quando o salário cai adiantado.
  const proximo = salariosEsperados(dados, somarDias(hoje, 1), somarDias(hoje, 45)).slice(0, 1)
  const esperados = [...salariosPendentes(dados, hoje), ...proximo]
  const [referente, setReferente] = useState(pagamento ? (pagamento.previsto ?? '') : (previsto ?? esperados[0]?.data ?? ''))
  const [valor, setValor] = useState<number | null>(
    pagamento?.valor ?? esperados.find((o) => o.data === referente)?.valor ?? salarioAtual(dados)?.valor ?? null,
  )
  const [data, setData] = useState(pagamento?.data ?? '')
  const [erro, setErro] = useState('')
  const [excluindo, setExcluindo] = useState(false)
  const opcoes = [...new Set([...(pagamento?.previsto ? [pagamento.previsto] : []), ...esperados.map((o) => o.data)])]

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!valor) return setErro('Informe o valor recebido.')
    if (!data) return setErro('Informe o dia em que o dinheiro caiu.')
    if (data > hoje) return setErro('A data não pode ser depois de hoje. Registre quando o pagamento cair.')
    atualizar((d) => salvarPagamento(d, { valor, data, previsto: referente || undefined }, pagamento?.id), 'Pagamento salvo.')
    onFechar()
  }

  if (excluindo && pagamento) {
    return (
      <Confirmar
        titulo="Excluir pagamento?"
        texto={`O pagamento de ${formatarData(pagamento.data)} sairá dos relatórios. Isso não pode ser desfeito.`}
        acao="Excluir"
        onFechar={() => setExcluindo(false)}
        onConfirmar={() => {
          atualizar((d) => excluirPagamento(d, pagamento.id), 'Pagamento excluído.')
          onFechar()
        }}
      />
    )
  }

  return (
    <BottomSheet titulo={pagamento ? 'Editar pagamento' : 'Registrar pagamento'} onFechar={onFechar}>
      <form noValidate onSubmit={enviar} className="space-y-4">
        <div className="grade-campos">
          <MoneyInput rotulo="Valor recebido (R$) *" required valor={valor} onValor={setValor} />
          <label className="rotulo">
            Recebido em *
            <input type="date" className="campo" required max={hoje} value={data} onChange={(e) => setData(e.target.value)} />
          </label>
        </div>
        <label className="rotulo">
          Referente a
          <select className="campo" value={referente} onChange={(e) => setReferente(e.target.value)}>
            {opcoes.map((o) => (
              <option key={o} value={o}>
                Salário previsto para {formatarData(o)}
              </option>
            ))}
            <option value="">Pagamento extra (13º, bônus, férias…)</option>
          </select>
        </label>
        <p className="suave text-xs">Use o dia em que o dinheiro caiu de verdade. É essa data que vale nos relatórios.</p>
        <Erro texto={erro} />
        <button type="submit" className="btn-ink w-full">
          Salvar pagamento
        </button>
        {pagamento && (
          <button type="button" className="btn-claro w-full text-down-texto" onClick={() => setExcluindo(true)}>
            <Trash2 size={18} aria-hidden /> Excluir pagamento
          </button>
        )}
      </form>
    </BottomSheet>
  )
}
