import { useEffect } from 'react'
import { TEXTOS_LEMBRETE, marcarAvisados, verificar } from '../lib/lembretes'
import { mostrarNotificacao } from '../lib/notificacao'
import { useDados } from '../lib/store'

const INTERVALO_MS = 20_000

/** Confere os horários enquanto o app está aberto. Tudo local: nada sai do navegador. */
export function VigiaLembretes() {
  const { atualizar, avisar } = useDados()
  useEffect(() => {
    const conferir = () => {
      const agora = new Date()
      let vencidos: ReturnType<typeof verificar> = []
      let navegador = false
      atualizar((d) => {
        const { notificacoes } = d.config
        vencidos = verificar(notificacoes, agora)
        navegador = notificacoes.navegador
        if (vencidos.length === 0) return d
        return { ...d, config: { ...d.config, notificacoes: marcarAvisados(notificacoes, vencidos.map((v) => v.tipo), agora) } }
      })
      for (const { tipo, pontual } of vencidos) {
        const { mensagem } = TEXTOS_LEMBRETE[tipo]
        if (!(pontual && navegador && mostrarNotificacao(mensagem, tipo))) avisar(mensagem)
      }
    }
    conferir()
    const t = setInterval(conferir, INTERVALO_MS)
    document.addEventListener('visibilitychange', conferir)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', conferir)
    }
  }, [atualizar, avisar])
  return null
}
