import { useEffect, useState } from 'react'
import { isoLocal } from './calc'

/** Dia local de hoje; atualiza sozinho na virada, inclusive a do ano, com o app aberto. */
export function useHoje(): Date {
  const [hoje, setHoje] = useState(() => new Date())
  useEffect(() => {
    const conferir = () => setHoje((antes) => (isoLocal(antes) === isoLocal(new Date()) ? antes : new Date()))
    const t = setInterval(conferir, 30_000)
    document.addEventListener('visibilitychange', conferir)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', conferir)
    }
  }, [])
  return hoje
}
