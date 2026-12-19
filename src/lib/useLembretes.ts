import type { Notificacoes } from '../types'
import { TIPOS_LEMBRETE } from '../types'
import { reiniciarContagem } from './lembretes'
import { mostrarNotificacao, permissaoNotificacao, suportaNotificacao } from './notificacao'
import { useDados } from './store'

export function useLembretes() {
  const { atualizar, avisar } = useDados()
  const mudar = (fn: (n: Notificacoes) => Notificacoes, sucesso?: string) =>
    atualizar((d) => ({ ...d, config: { ...d.config, notificacoes: fn(d.config.notificacoes) } }), sucesso)

  function ligar(ativas: boolean) {
    const agora = new Date()
    mudar((atual) => {
      const lembretes = { ...atual.lembretes }
      for (const t of TIPOS_LEMBRETE) lembretes[t] = { ...reiniciarContagem(lembretes[t], agora), pendente: false }
      return { ...atual, ativas, convidado: true, pausadasAte: undefined, lembretes }
    }, ativas ? 'Lembretes ativados.' : 'Lembretes desativados.')
  }

  /** Chame direto do toque da pessoa: os navegadores ignoram o pedido feito fora de um gesto. */
  async function ligarNavegador(navegador: boolean) {
    if (navegador && !suportaNotificacao()) return avisar('Lembretes ativados dentro do app. Este navegador não mostra avisos do sistema.')
    if (navegador && permissaoNotificacao() !== 'granted' && (await Notification.requestPermission()) !== 'granted') {
      return avisar('Sem permissão do navegador. Os lembretes aparecem dentro do app.')
    }
    mudar((atual) => ({ ...atual, navegador }))
    if (navegador && !mostrarNotificacao('Pronto! Os avisos vão aparecer assim.', 'teste')) {
      mudar((atual) => ({ ...atual, navegador: false }))
      avisar('Este navegador não mostra avisos. Os lembretes aparecem dentro do app.')
    }
  }

  return { mudar, ligar, ligarNavegador }
}
