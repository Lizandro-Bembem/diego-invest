import { ArrowDownLeft, ArrowUpRight, Equal } from 'lucide-react'
import type { Resumo } from '../lib/financas'
import { useOcultos } from '../lib/useOcultos'
import { MoneyText } from './MoneyText'
import { Olho } from './Olho'

/** Entradas, gastos e saldo: cada um com ícone, sinal e rótulo, não só cor. */
export function ResumoFluxo({ resumo }: { resumo: Resumo }) {
  const { oculto } = useOcultos()
  return (
    <dl>
      <dt className="suave flex items-center gap-2 text-sm font-medium">
        <Equal size={16} aria-hidden /> Saldo do período
      </dt>
      <dd className="flex items-center justify-between text-3xl">
        <MoneyText valor={resumo.saldo} oculto={oculto('saldo')} />
        <Olho className="-mr-2" chave="saldo" nome="saldo" />
      </dd>
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-3">
        <div className="min-w-0 rounded-2xl bg-up/12 p-3">
          <dt className="flex items-center gap-1 text-xs font-semibold text-up-texto">
            <ArrowDownLeft size={16} aria-hidden /> + Entrou
          </dt>
          <dd className="flex flex-wrap items-center justify-between text-lg">
            <MoneyText valor={resumo.receitas} oculto={oculto('receitas')} />
            <Olho className="-mr-3" chave="receitas" nome="total que entrou" />
          </dd>
        </div>
        <div className="min-w-0 rounded-2xl bg-down/10 p-3">
          <dt className="flex items-center gap-1 text-xs font-semibold text-down-texto">
            <ArrowUpRight size={16} aria-hidden /> − Gasto
          </dt>
          <dd className="flex flex-wrap items-center justify-between text-lg">
            <MoneyText valor={resumo.despesas} oculto={oculto('despesas')} />
            <Olho className="-mr-3" chave="despesas" nome="total gasto" />
          </dd>
        </div>
      </div>
    </dl>
  )
}
