import { createContext, use, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Dados } from '../types'
import { aoMudarEmOutraAba, carregarDados, salvarDados } from './storage'

interface Loja {
  dados: Dados
  /** Grava e, se der certo, mostra `sucesso`. Devolve false se o navegador recusar a gravação. */
  atualizar: (fn: (d: Dados) => Dados, sucesso?: string) => boolean
  avisar: (texto: string) => void
}

const Contexto = createContext<Loja | null>(null)

export function ProvedorDados({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState(carregarDados)
  const [falhou, setFalhou] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string }>()
  // Sempre a versão mais nova, também para temporizadores e duas gravações seguidas.
  const atuais = useRef(dados)

  const avisar = useCallback((texto: string) => setAviso({ texto }), [])
  const atualizar: Loja['atualizar'] = useCallback((fn, sucesso) => {
    const novos = fn(atuais.current)
    let salvou = true
    if (novos !== atuais.current) {
      salvou = salvarDados(novos)
      atuais.current = novos
      setFalhou(!salvou)
      setDados(novos)
    }
    if (salvou && sucesso) setAviso({ texto: sucesso })
    return salvou
  }, [])

  useEffect(
    () =>
      aoMudarEmOutraAba((novos) => {
        atuais.current = novos
        setDados(novos)
      }),
    [],
  )
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(undefined), 4000)
    return () => clearTimeout(t)
  }, [aviso])

  return (
    <Contexto value={{ dados, atualizar, avisar }}>
      {falhou && (
        <p role="alert" className="sticky top-0 z-30 bg-down p-3 text-center text-sm font-medium text-white">
          Não foi possível salvar neste navegador. Use “Salvar backup” em Configurações para não perder seus dados.
        </p>
      )}
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-28 z-30 flex justify-center">
        {aviso && <p className="subir rounded-full bg-ink px-5 py-3 text-center text-sm font-medium text-cream shadow-card">{aviso.texto}</p>}
      </div>
    </Contexto>
  )
}

export function useDados() {
  const loja = use(Contexto)
  if (!loja) throw new Error('useDados precisa estar dentro de ProvedorDados')
  return loja
}
