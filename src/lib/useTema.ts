import { useLayoutEffect } from 'react'
import { useDados } from './store'

const COR_FUNDO = { claro: '#FBF6EE', escuro: '#111816' }

/** Aplica o tema escolhido na página inteira. */
export function useTema() {
  const { tema } = useDados().dados.config
  useLayoutEffect(() => {
    document.documentElement.dataset.tema = tema
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_FUNDO[tema])
  }, [tema])
}
