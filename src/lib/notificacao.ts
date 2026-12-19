export const suportaNotificacao = () => 'Notification' in window && window.isSecureContext

export const permissaoNotificacao = () => (suportaNotificacao() ? Notification.permission : 'denied')

/** Devolve false se o navegador não puder mostrar; quem chama avisa dentro do app. */
export function mostrarNotificacao(mensagem: string, marca: string): boolean {
  if (permissaoNotificacao() !== 'granted') return false
  try {
    // A mesma marca em duas abas substitui o aviso em vez de repetir.
    const n = new Notification('Diego Invest', { body: mensagem, tag: marca, icon: '/favicon.png', lang: 'pt-BR' })
    n.onclick = () => {
      window.focus()
      n.close()
    }
    return true
  } catch {
    // O Chrome no Android só aceita notificações vindas do service worker.
    if (!navigator.serviceWorker?.controller) return false
    void navigator.serviceWorker.ready.then((r) => r.showNotification('Diego Invest', { body: mensagem, tag: marca, icon: '/icone-192.png' }))
    return true
  }
}
