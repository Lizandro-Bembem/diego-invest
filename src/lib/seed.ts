import type { Config, Dados, Lembrete, TipoLembrete } from '../types'

function configPadrao(): Config {
  const lembrete = (extra: Partial<Lembrete>): Lembrete => ({
    ativo: true, frequencia: 'semanal', hora: '19:00', diaSemana: 0, diaMes: 1, tratadoAte: 0, pendente: false, ...extra,
  })
  const lembretes: Record<TipoLembrete, Lembrete> = {
    economia: lembrete({ frequencia: 'mensal', diaMes: 5 }),
    relatorios: lembrete({ diaSemana: 0 }),
    despesas: lembrete({ diaSemana: 5 }),
  }
  return {
    nomeUsuario: '', cdiAnual: 11, ocultarValores: false, tema: 'claro',
    notificacoes: { ativas: false, navegador: false, lembretes },
  }
}

/** App sem nenhum registro. A meta zero significa "ainda não definida". */
export const criarVazio = (hoje = new Date()): Dados => ({
  ativos: [],
  movimentacoes: [],
  salarios: [],
  lancamentos: [],
  meta: { valorAlvo: 0, ano: hoje.getFullYear() },
  config: configPadrao(),
  auditoria: [],
})
