import { useLayoutEffect } from 'react'
import { useDados } from './store'

const COR_FUNDO = { claro: '#FBF6EE', escuro: '#111816' }

/** Aplica o tema escolhido na página inteira; em "sistema", acompanha a mudança na hora. */
export function useTema() {
  const { tema } = useDados().dados.config
  useLayoutEffect(() => {
    const sistema = matchMedia('(prefers-color-scheme: dark)')
    const aplicar = () => {
      const efetivo = tema === 'sistema' ? (sistema.matches ? 'escuro' : 'claro') : tema
      document.documentElement.dataset.tema = efetivo
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_FUNDO[efetivo])
    }
    aplicar()
    sistema.addEventListener('change', aplicar)
    return () => sistema.removeEventListener('change', aplicar)
  }, [tema])
}
