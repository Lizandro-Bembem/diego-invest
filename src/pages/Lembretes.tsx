import { useState } from 'react'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { TEXTOS_LEMBRETE, reiniciarContagem } from '../lib/lembretes'
import { formatarMomento } from '../lib/format'
import { mostrarNotificacao, permissaoNotificacao, suportaNotificacao } from '../lib/notificacao'
import { useDados } from '../lib/store'
import { FREQUENCIAS, TIPOS_LEMBRETE } from '../types'
import type { Frequencia, Lembrete, Notificacoes, TipoLembrete } from '../types'

const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
const NOMES_FREQUENCIA: Record<Frequencia, string> = { diaria: 'Todo dia', semanal: 'Toda semana', mensal: 'Todo mês' }
const SEMANA_MS = 7 * 86_400_000

export function Lembretes() {
  const { dados, atualizar, avisar } = useDados()
  const n = dados.config.notificacoes
  const [permissao, setPermissao] = useState(permissaoNotificacao)
  const pausado = (n.pausadasAte ?? 0) > new Date().getTime()

  const mudar = (fn: (n: Notificacoes) => Notificacoes, sucesso?: string) =>
    atualizar((d) => ({ ...d, config: { ...d.config, notificacoes: fn(d.config.notificacoes) } }), sucesso)

  const mudarLembrete = (tipo: TipoLembrete, extra: Partial<Lembrete>) =>
    mudar((atual) => ({
      ...atual,
      lembretes: { ...atual.lembretes, [tipo]: reiniciarContagem({ ...atual.lembretes[tipo], ...extra }, new Date()) },
    }))

  function ligar(ativas: boolean) {
    const agora = new Date()
    mudar((atual) => {
      const lembretes = { ...atual.lembretes }
      for (const t of TIPOS_LEMBRETE) lembretes[t] = { ...reiniciarContagem(lembretes[t], agora), pendente: false }
      return { ...atual, ativas, pausadasAte: undefined, lembretes }
    }, ativas ? 'Lembretes ativados.' : 'Lembretes desativados.')
  }

  async function ligarNavegador(navegador: boolean) {
    if (navegador && permissao !== 'granted') {
      const resposta = await Notification.requestPermission()
      setPermissao(resposta)
      if (resposta !== 'granted') return avisar('Sem permissão. Os lembretes continuam dentro do app.')
    }
    mudar((atual) => ({ ...atual, navegador }))
    if (navegador && !mostrarNotificacao('Pronto! Os avisos vão aparecer assim.', 'teste')) {
      mudar((atual) => ({ ...atual, navegador: false }))
      avisar('Este navegador não mostra avisos. Os lembretes continuam dentro do app.')
    }
  }

  return (
    <div className="space-y-4">
      <Cabecalho titulo="Notificações" voltar="/mais" />
      <Card className="py-2">
        <label className="flex min-h-12 items-center justify-between gap-3 text-sm font-medium">
          Ativar lembretes
          <input type="checkbox" role="switch" className="interruptor" checked={n.ativas} onChange={(e) => ligar(e.target.checked)} />
        </label>
      </Card>
      <p className="suave text-sm">
        Os lembretes funcionam enquanto o app está aberto em alguma aba. Com ele fechado, nada é enviado: o que venceu aparece no
        sino do Início quando você voltar. Tudo é calculado neste aparelho.
      </p>

      {n.ativas && (
        <>
          <Card className="space-y-3">
            <h2 className="font-semibold">Avisos do navegador</h2>
            {!suportaNotificacao() ? (
              <p className="suave text-sm">Este navegador ou endereço não permite avisos. Os lembretes aparecem dentro do app.</p>
            ) : permissao === 'denied' ? (
              <p className="suave text-sm">
                Os avisos estão bloqueados para este site. Para liberar, use as permissões do site no navegador. Enquanto isso, os
                lembretes aparecem dentro do app.
              </p>
            ) : (
              <>
                <p className="suave text-sm">
                  Opcional. O navegador vai pedir sua permissão, usada só para mostrar os lembretes abaixo quando você estiver em outra
                  aba. Eles nunca mostram valores.
                </p>
                <label className="flex min-h-12 items-center justify-between gap-3 text-sm font-medium">
                  Mostrar avisos do navegador
                  <input
                    type="checkbox"
                    role="switch"
                    className="interruptor"
                    checked={n.navegador && permissao === 'granted'}
                    onChange={(e) => void ligarNavegador(e.target.checked)}
                  />
                </label>
              </>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-semibold">Pausa</h2>
            {pausado && n.pausadasAte ? (
              <>
                <p className="suave text-sm">Em pausa até {formatarMomento(n.pausadasAte)}.</p>
                <button type="button" className="btn-claro w-full" onClick={() => mudar((a) => ({ ...a, pausadasAte: Date.now() }), 'Lembretes retomados.')}>
                  Retomar agora
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-claro w-full"
                onClick={() => mudar((a) => ({ ...a, pausadasAte: Date.now() + SEMANA_MS }), 'Lembretes em pausa por 7 dias.')}
              >
                Pausar por 7 dias
              </button>
            )}
          </Card>

          {TIPOS_LEMBRETE.map((tipo) => (
            <EditarLembrete key={tipo} tipo={tipo} lembrete={n.lembretes[tipo]} onMudar={(extra) => mudarLembrete(tipo, extra)} />
          ))}
        </>
      )}
    </div>
  )
}

function EditarLembrete({ tipo, lembrete: l, onMudar }: { tipo: TipoLembrete; lembrete: Lembrete; onMudar: (l: Partial<Lembrete>) => void }) {
  const { nome, mensagem } = TEXTOS_LEMBRETE[tipo]
  return (
    <Card className="space-y-3">
      <label className="flex min-h-11 items-center justify-between gap-3 font-semibold">
        {nome}
        <input type="checkbox" role="switch" className="interruptor" checked={l.ativo} onChange={(e) => onMudar({ ativo: e.target.checked })} />
      </label>
      <p className="suave text-sm">“{mensagem}”</p>
      {l.ativo && (
        <div className="grid grid-cols-2 gap-3">
          <label className="rotulo">
            Frequência
            <select className="campo" value={l.frequencia} onChange={(e) => onMudar({ frequencia: FREQUENCIAS.find((f) => f === e.target.value) })}>
              {FREQUENCIAS.map((f) => (
                <option key={f} value={f}>
                  {NOMES_FREQUENCIA[f]}
                </option>
              ))}
            </select>
          </label>
          <label className="rotulo">
            Horário
            {/* O campo fica vazio durante a digitação; só grava horário completo. */}
            <input type="time" className="campo" required value={l.hora} onChange={(e) => e.target.value && onMudar({ hora: e.target.value })} />
          </label>
          {l.frequencia === 'semanal' && (
            <label className="rotulo col-span-2">
              Dia da semana
              <select className="campo" value={l.diaSemana} onChange={(e) => onMudar({ diaSemana: Number(e.target.value) })}>
                {DIAS.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          )}
          {l.frequencia === 'mensal' && (
            <label className="rotulo col-span-2">
              Dia do mês
              <select className="campo" value={l.diaMes} onChange={(e) => onMudar({ diaMes: Number(e.target.value) })}>
                {Array.from({ length: 28 }, (_, i) => (
                  <option key={i + 1}>{i + 1}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
    </Card>
  )
}
