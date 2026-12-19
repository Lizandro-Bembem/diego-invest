import type { Dados, RegistroAuditoria } from '../types'
import { formatarData, formatarMoeda } from './format'

// crypto.randomUUID só existe em HTTPS; este id também funciona ao abrir o app pela rede local.
export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2)

// shortcut: guarda as 500 últimas alterações por causa do limite do localStorage; rever ao migrar para um banco.
const LIMITE = 500

export function registrar(d: Dados, r: Omit<RegistroAuditoria, 'id' | 'quando'>): Dados {
  const registro = { ...r, id: novoId(), quando: new Date().toISOString() }
  return { ...d, auditoria: [registro, ...d.auditoria].slice(0, LIMITE) }
}

type Formato = (v: unknown) => string
const texto: Formato = (v) => (v === undefined || v === '' ? '—' : String(v))
export const formatos = {
  texto,
  moeda: ((v) => (typeof v === 'number' ? formatarMoeda(v) : '—')) as Formato,
  data: ((v) => (typeof v === 'string' ? formatarData(v) : '—')) as Formato,
  simNao: ((v) => (v ? 'Sim' : 'Não')) as Formato,
}

/** Campos que mudaram, já em texto legível. */
export function comparar<T extends object>(antes: T, depois: T, campos: { [K in keyof T]?: [string, Formato] }) {
  const mudancas: NonNullable<RegistroAuditoria['mudancas']> = []
  for (const chave in campos) {
    const campo = campos[chave]
    if (campo && antes[chave] !== depois[chave]) {
      mudancas.push({ campo: campo[0], antes: campo[1](antes[chave]), depois: campo[1](depois[chave]) })
    }
  }
  return mudancas
}
