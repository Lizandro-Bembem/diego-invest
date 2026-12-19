import type { ComponentProps } from 'react'
import { formatarDecimal } from '../lib/format'

interface Props extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
  rotulo: string
  valor: number | null
  onValor: (v: number | null) => void
}

/** Digitação em centavos, como nos apps de banco: evita ambiguidade entre ponto e vírgula. */
export function MoneyInput({ rotulo, valor, onValor, ...props }: Props) {
  return (
    <label className="rotulo">
      {rotulo}
      <input
        {...props}
        className="campo"
        inputMode="numeric"
        placeholder="0,00"
        autoComplete="off"
        value={valor === null ? '' : formatarDecimal(valor)}
        // Cursor sempre no fim: no meio do número, os dígitos entrariam na casa errada.
        onSelect={({ currentTarget: campo }) => {
          const fim = campo.value.length
          if (campo.selectionStart === campo.selectionEnd && campo.selectionEnd !== fim) campo.setSelectionRange(fim, fim)
        }}
        onChange={(e) => {
          const digitos = e.target.value.replace(/\D/g, '').slice(0, 13)
          const novo = Number(digitos) / 100
          onValor(digitos === '' || (novo === 0 && valor !== null) ? null : novo)
        }}
      />
    </label>
  )
}
