import type { Lembrete, Notificacoes, TipoLembrete } from '../types'
import { TIPOS_LEMBRETE } from '../types'

export const TEXTOS_LEMBRETE: Record<TipoLembrete, { nome: string; mensagem: string; para: string }> = {
  economia: {
    nome: 'Economia',
    mensagem: 'Que tal reservar um minutinho para pensar nos seus planos de economia?',
    para: '/financas',
  },
  relatorios: {
    nome: 'Revisão dos relatórios',
    mensagem: 'Seu relatório está à disposição. Dê uma olhada quando quiser.',
    para: '/desempenho?aba=relatorios',
  },
  despesas: {
    nome: 'Acompanhamento de despesas',
    mensagem: 'Se tiver alguma despesa recente, este é um bom momento para anotar.',
    para: '/financas',
  },
}

/** Último horário programado até `agora`, em ms. */
export function ultimoHorario(l: Lembrete, agora: Date): number {
  const [h, m] = l.hora.split(':').map(Number)
  const em = (mes: number, dia: number) => new Date(agora.getFullYear(), mes, dia, h, m).getTime()
  const [mes, dia] = [agora.getMonth(), agora.getDate()]
  const limite = agora.getTime()
  if (l.frequencia === 'mensal') return em(mes, l.diaMes) <= limite ? em(mes, l.diaMes) : em(mes - 1, l.diaMes)
  if (l.frequencia === 'diaria') return em(mes, dia) <= limite ? em(mes, dia) : em(mes, dia - 1)
  const alvo = dia - ((agora.getDay() - l.diaSemana + 7) % 7)
  return em(mes, alvo) <= limite ? em(mes, alvo) : em(mes, alvo - 7)
}

const TOLERANCIA_MS = 5 * 60_000

/** Lembretes que venceram. Só os `pontuais` podem virar aviso do navegador; os atrasados ficam no sino. */
export function verificar(n: Notificacoes, agora: Date): { tipo: TipoLembrete; pontual: boolean }[] {
  const limite = agora.getTime()
  if (!n.ativas || (n.pausadasAte ?? 0) > limite) return []
  return TIPOS_LEMBRETE.flatMap((tipo) => {
    const l = n.lembretes[tipo]
    const horario = ultimoHorario(l, agora)
    // Horários que caíram durante a pausa não são cobrados depois.
    if (!l.ativo || horario <= l.tratadoAte || horario <= (n.pausadasAte ?? 0)) return []
    return [{ tipo, pontual: limite - horario <= TOLERANCIA_MS }]
  })
}

export function marcarAvisados(n: Notificacoes, tipos: TipoLembrete[], agora: Date): Notificacoes {
  const lembretes = { ...n.lembretes }
  for (const t of tipos) lembretes[t] = { ...lembretes[t], tratadoAte: agora.getTime(), pendente: true }
  return { ...n, lembretes }
}

/** Ao ligar ou mudar um horário, só valem os próximos: nada do passado dispara. */
export const reiniciarContagem = (l: Lembrete, agora: Date): Lembrete => ({ ...l, tratadoAte: agora.getTime() })
