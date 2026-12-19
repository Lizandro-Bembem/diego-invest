import { ArrowDownLeft, ArrowUpRight, Equal } from 'lucide-react'
import type { Resumo } from '../lib/financas'
import { MoneyText } from './MoneyText'

/** Entradas, gastos e saldo: cada um com ícone, sinal e rótulo, não só cor. */
export function ResumoFluxo({ resumo }: { resumo: Resumo }) {
  return (
    <dl>
      <dt className="suave flex items-center gap-2 text-sm font-medium">
        <Equal size={16} aria-hidden /> Saldo do período
      </dt>
      <dd className="text-3xl">
        <MoneyText valor={resumo.saldo} />
      </dd>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="min-w-0 rounded-2xl bg-up/12 p-3">
          <dt className="flex items-center gap-1 text-xs font-semibold text-up-texto">
            <ArrowDownLeft size={16} aria-hidden /> + Entrou
          </dt>
          <dd className="mt-1 text-lg">
            <MoneyText valor={resumo.receitas} />
          </dd>
        </div>
        <div className="min-w-0 rounded-2xl bg-down/10 p-3">
          <dt className="flex items-center gap-1 text-xs font-semibold text-down-texto">
            <ArrowUpRight size={16} aria-hidden /> − Gasto
          </dt>
          <dd className="mt-1 text-lg">
            <MoneyText valor={resumo.despesas} />
          </dd>
        </div>
      </div>
    </dl>
  )
}
