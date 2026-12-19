import { CATEGORIAS, FREQUENCIAS, PERIODICIDADES, TEMAS, TIPOS_LEMBRETE, TIPOS_MOVIMENTACAO } from '../types'
import type {
  Ativo, Config, Dados, Lancamento, Lembrete, MetaAnual, Movimentacao, Notificacoes, Pagamento, RegistroAuditoria, Salario,
} from '../types'
import { criarVazio } from './seed'

const CHAVE = 'diego-invest'
const APP = 'diego-invest'
/** Versão 1: só investimentos, sem envelope. Versão 2: finanças, perfil, lembretes e auditoria. Versão 3: pagamentos de salário e metas por ano. */
const VERSAO = 3

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const ehTexto = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const ehNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const opcional = (v: unknown, valido: (v: unknown) => boolean) => v === undefined || valido(v)
const ehString = (v: unknown) => typeof v === 'string'
const umDe = (opcoes: readonly string[], v: unknown) => opcoes.some((o) => o === v)
const inteiroEntre = (v: unknown, min: number, max: number) => ehNumero(v) && Number.isInteger(v) && v >= min && v <= max
const positivo = (v: unknown) => ehNumero(v) && v > 0
const listaDe = <T extends { id: string }>(v: unknown, valido: (v: unknown) => v is T): v is T[] =>
  Array.isArray(v) && v.every(valido) && idsUnicos(v)
const ehData = (v: unknown) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v)
}
const idsUnicos = (itens: { id: string }[]) => new Set(itens.map((i) => i.id)).size === itens.length

const ehAtivo = (v: unknown): v is Ativo =>
  ehObjeto(v) &&
  ehTexto(v.id) &&
  ehTexto(v.nome) &&
  CATEGORIAS.some((c) => c === v.categoria) &&
  ehNumero(v.valorInvestido) &&
  v.valorInvestido >= 0 &&
  ehNumero(v.valorAtual) &&
  v.valorAtual >= 0 &&
  ehData(v.dataCompra) &&
  opcional(v.ticker, (t) => typeof t === 'string') &&
  opcional(v.observacao, (t) => typeof t === 'string') &&
  opcional(v.metaValor, positivo) &&
  opcional(v.quantidade, positivo)

const ehMovimentacao = (v: unknown): v is Movimentacao =>
  ehObjeto(v) &&
  ehTexto(v.id) &&
  ehTexto(v.ativoId) &&
  TIPOS_MOVIMENTACAO.some((t) => t === v.tipo) &&
  ehNumero(v.valor) &&
  (v.tipo === 'rendimento' || v.valor > 0) &&
  ehData(v.data)

const ehSalario = (v: unknown): v is Salario =>
  ehObjeto(v) &&
  ehTexto(v.id) &&
  positivo(v.valor) &&
  umDe(PERIODICIDADES, v.periodicidade) &&
  ehData(v.inicio) &&
  opcional(v.fim, ehData)

const ehPagamento = (v: unknown): v is Pagamento =>
  ehObjeto(v) && ehTexto(v.id) && positivo(v.valor) && ehData(v.data) && opcional(v.previsto, ehData)

const ehLancamento = (v: unknown): v is Lancamento =>
  ehObjeto(v) &&
  ehTexto(v.id) &&
  (v.tipo === 'receita' || v.tipo === 'despesa') &&
  positivo(v.valor) &&
  ehData(v.data) &&
  ehTexto(v.categoria) &&
  opcional(v.descricao, ehString) &&
  typeof v.recorrente === 'boolean' &&
  opcional(v.fim, ehData)

const ehRegistro = (v: unknown): v is RegistroAuditoria =>
  ehObjeto(v) &&
  ehTexto(v.id) &&
  ehTexto(v.quando) &&
  !Number.isNaN(Date.parse(v.quando)) &&
  umDe(['Criação', 'Edição', 'Exclusão', 'Restauração'], v.acao) &&
  ehTexto(v.item) &&
  ehString(v.descricao) &&
  opcional(
    v.mudancas,
    (m) => Array.isArray(m) && m.every((c: unknown) => ehObjeto(c) && ehString(c.campo) && ehString(c.antes) && ehString(c.depois)),
  )

const ehMeta = (v: unknown): v is MetaAnual =>
  ehObjeto(v) && ehNumero(v.valorAlvo) && v.valorAlvo >= 0 && Number.isInteger(v.ano)

const ehLembrete = (v: unknown): v is Lembrete =>
  ehObjeto(v) &&
  typeof v.ativo === 'boolean' &&
  umDe(FREQUENCIAS, v.frequencia) &&
  typeof v.hora === 'string' &&
  /^([01]\d|2[0-3]):[0-5]\d$/.test(v.hora) &&
  inteiroEntre(v.diaSemana, 0, 6) &&
  inteiroEntre(v.diaMes, 1, 28) &&
  ehNumero(v.tratadoAte) &&
  typeof v.pendente === 'boolean'

const ehNotificacoes = (v: unknown): v is Notificacoes => {
  if (!ehObjeto(v) || !ehObjeto(v.lembretes)) return false
  const { lembretes } = v
  return (
    typeof v.ativas === 'boolean' &&
    typeof v.navegador === 'boolean' &&
    opcional(v.pausadasAte, ehNumero) &&
    opcional(v.convidado, (c) => typeof c === 'boolean') &&
    TIPOS_LEMBRETE.every((t) => ehLembrete(lembretes[t]))
  )
}

// Só imagens embutidas: um backup adulterado não pode fazer o app buscar um endereço externo.
const ehFoto = (v: unknown) =>
  typeof v === 'string' && v.length < 400_000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)

const ehConfig = (v: unknown): v is Config =>
  ehObjeto(v) &&
  ehString(v.nomeUsuario) &&
  ehNumero(v.cdiAnual) &&
  v.cdiAnual >= 0 &&
  v.cdiAnual <= 100 &&
  Array.isArray(v.ocultos) &&
  v.ocultos.every(ehString) &&
  umDe(TEMAS, v.tema) &&
  opcional(v.foto, ehFoto) &&
  ehNotificacoes(v.notificacoes)

function ehDados(v: unknown): v is Dados {
  if (!ehObjeto(v)) return false
  const ativos: unknown = v.ativos
  const movs: unknown = v.movimentacoes
  if (!listaDe(ativos, ehAtivo) || !listaDe(movs, ehMovimentacao)) return false
  const ids = new Set(ativos.map((a) => a.id))
  return (
    movs.every((m) => ids.has(m.ativoId)) &&
    listaDe(v.salarios, ehSalario) &&
    listaDe(v.pagamentos, ehPagamento) &&
    listaDe(v.lancamentos, ehLancamento) &&
    listaDe(v.auditoria, ehRegistro) &&
    Array.isArray(v.metas) &&
    v.metas.every(ehMeta) &&
    ehConfig(v.config)
  )
}

const temaDoSistema = () => (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro')

/** Quem escondia tudo continua com tudo escondido, agora valor a valor. */
const ocultosDeAntes = (v: Record<string, unknown>) => [
  'patrimonio', 'investido', 'rendimento', 'rendimento-mensal', 'saldo', 'receitas', 'despesas', 'salario', 'meta',
  ...(Array.isArray(v.ativos) ? v.ativos : []).flatMap((a: unknown) =>
    ehObjeto(a) ? ['', '-investido', '-rendimento', '-meta'].map((parte) => `ativo${parte}:${String(a.id)}`) : [],
  ),
]

/** Completa dados de versões antigas com os campos novos; o resto passa intacto para a validação. */
function migrar(v: unknown): unknown {
  if (!ehObjeto(v) || !ehObjeto(v.config)) return v
  const { salarios, pagamentos, lancamentos, auditoria, config } = criarVazio()
  const { meta, ...resto } = v
  const { ocultarValores, ...preferencias } = v.config
  const novo = { ...config, ...preferencias }
  return {
    salarios, pagamentos, lancamentos, auditoria,
    // Uma meta inválida segue como está, para a validação recusar.
    metas: ehMeta(meta) ? (meta.valorAlvo > 0 ? [meta] : []) : meta,
    ...resto,
    config: {
      ...novo,
      ...(ocultarValores === true && !('ocultos' in preferencias) && { ocultos: ocultosDeAntes(v) }),
      ...(preferencias.tema === 'sistema' && { tema: temaDoSistema() }),
    },
  }
}

/** Exemplos que as primeiras versões criavam: nome, valor investido e valor atual. */
const EXEMPLOS: Record<string, [string, number, number]> = {
  'exemplo-1': ['Tesouro Selic 2029', 26000, 28660],
  'exemplo-2': ['Tesouro IPCA+ 2035', 13500, 14955],
  'exemplo-3': ['CDB Banco Inter', 8604.52, 9534],
  'exemplo-4': ['Petrobras', 8600, 10190],
  'exemplo-5': ['Itaú Unibanco', 7000, 8030],
  'exemplo-6': ['Magazine Luiza', 4000, 2710],
  'exemplo-7': ['CSHG Logística', 7000, 7055],
  'exemplo-8': ['Bitcoin', 6000, 5300],
}
const META_EXEMPLO = 100_000

/** Retira os investimentos de exemplo intactos. Os que a pessoa editou ou movimentou passaram a ser dela e ficam. */
function semExemplos(d: Dados): Dados {
  const remover = new Set(
    d.ativos
      .filter((a) => {
        const e = EXEMPLOS[a.id]
        const intacto = e && a.nome === e[0] && a.valorInvestido === e[1] && a.valorAtual === e[2]
        return intacto && d.movimentacoes.every((m) => m.ativoId !== a.id || m.id.startsWith('exemplo-mov-'))
      })
      .map((a) => a.id),
  )
  if (remover.size === 0) return d
  return {
    ...d,
    ativos: d.ativos.filter((a) => !remover.has(a.id)),
    movimentacoes: d.movimentacoes.filter((m) => !remover.has(m.ativoId)),
    // A meta também era de exemplo, a menos que tenha sido alterada.
    metas: d.metas.filter((m) => m.valorAlvo !== META_EXEMPLO),
  }
}

export type LeituraBackup =
  | { ok: true; dados: Dados; versao: number; salvoEm?: string }
  | { ok: false; erro: string }

export function gerarBackup(dados: Dados): string {
  return JSON.stringify({ app: APP, versao: VERSAO, salvoEm: new Date().toISOString(), dados }, null, 2)
}

/** Aceita o formato atual e os arquivos exportados antes de existir versão. */
export function lerBackup(texto: string): LeituraBackup {
  const erro = (erro: string): LeituraBackup => ({ ok: false, erro })
  let v: unknown
  try {
    v = JSON.parse(texto)
  } catch {
    return erro('O arquivo não é um JSON válido.')
  }
  if (!ehObjeto(v)) return erro('O arquivo não é um backup do Diego Invest.')
  const comEnvelope = 'versao' in v || 'app' in v
  if (comEnvelope && (v.app !== APP || !inteiroEntre(v.versao, 1, Number.MAX_SAFE_INTEGER))) {
    return erro('O arquivo não é um backup do Diego Invest.')
  }
  const versao = comEnvelope ? Number(v.versao) : 1
  if (versao > VERSAO) {
    return erro(`Este backup é da versão ${versao}, mas o app só entende até a versão ${VERSAO}. Atualize o app e tente de novo.`)
  }
  const dados = migrar(comEnvelope ? v.dados : v)
  if (!ehDados(dados)) return erro('O backup está incompleto ou tem informações inválidas.')
  const salvoEm = typeof v.salvoEm === 'string' && !Number.isNaN(Date.parse(v.salvoEm)) ? v.salvoEm : undefined
  return { ok: true, dados: semExemplos(dados), versao, salvoEm }
}

function lerSalvos(texto: string): Dados | null {
  try {
    const v = migrar(JSON.parse(texto))
    return ehDados(v) ? semExemplos(v) : null
  } catch {
    return null
  }
}

/** Avisa quando outra aba grava, para uma aba não sobrescrever a outra. */
export function aoMudarEmOutraAba(ouvir: (d: Dados) => void): () => void {
  const tratar = (e: StorageEvent) => {
    const dados = e.key === CHAVE && e.newValue !== null ? lerSalvos(e.newValue) : null
    if (dados) ouvir(dados)
  }
  window.addEventListener('storage', tratar)
  return () => window.removeEventListener('storage', tratar)
}

export function carregarDados(): Dados {
  try {
    const texto = localStorage.getItem(CHAVE)
    if (texto !== null) {
      const dados = lerSalvos(texto)
      if (dados) return dados
      // Dados ilegíveis não são descartados: ficam em outra chave antes de o app vazio ocupar esta.
      localStorage.setItem(`${CHAVE}-corrompido-${Date.now()}`, texto)
    }
  } catch {
    // Armazenamento bloqueado ou cheio: começa vazio sem sobrescrever nada.
    return criarVazio()
  }
  const vazio = criarVazio()
  salvarDados(vazio)
  return vazio
}

/** Devolve false se o navegador recusar a gravação (cota cheia, modo restrito). */
export function salvarDados(dados: Dados): boolean {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados))
    return true
  } catch {
    return false
  }
}

/** Remove também as cópias de dados ilegíveis guardadas por carregarDados. */
export function apagarCopias() {
  for (const chave of Object.keys(localStorage)) if (chave.startsWith(`${CHAVE}-corrompido-`)) localStorage.removeItem(chave)
}
