import { suportaNotificacao } from '../lib/notificacao'
import { useDados } from '../lib/store'
import { useLembretes } from '../lib/useLembretes'
import { BottomSheet } from './BottomSheet'

/** Convite da primeira abertura. A permissão do navegador só é pedida no toque em "Ativar". */
export function ConviteLembretes() {
  const { ativas, convidado } = useDados().dados.config.notificacoes
  const { mudar, ligar, ligarNavegador } = useLembretes()
  if (ativas || convidado) return null
  const recusar = () => mudar((n) => ({ ...n, convidado: true }))
  return (
    <BottomSheet titulo="Quer receber lembretes?" onFechar={recusar}>
      <p className="text-sm">Eles ajudam você a:</p>
      <ul className="my-3 list-disc space-y-1 pl-5 text-sm">
        <li>separar um dinheiro para economizar</li>
        <li>revisar seus relatórios</li>
        <li>anotar as despesas</li>
      </ul>
      <p className="suave text-xs">
        {suportaNotificacao()
          ? 'O navegador vai pedir sua permissão em seguida. Se preferir não permitir, os lembretes aparecem dentro do app.'
          : 'Este navegador não mostra avisos do sistema, então os lembretes aparecem dentro do app. No iPhone, instale o app na Tela de Início para poder recebê-los.'}{' '}
        Funcionam com o app aberto, nunca mostram valores e podem ser mudados em Configurações.
      </p>
      <div className="mt-5 flex gap-3">
        <button type="button" className="btn-claro flex-1" onClick={recusar}>
          Agora não
        </button>
        <button
          type="button"
          className="btn-ink flex-1"
          onClick={() => {
            ligar(true)
            void ligarNavegador(true)
          }}
        >
          Ativar lembretes
        </button>
      </div>
    </BottomSheet>
  )
}
