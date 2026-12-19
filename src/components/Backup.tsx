import { Download, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { mesclarBackup, substituirPorBackup } from '../lib/acoes'
import { isoLocal } from '../lib/calc'
import { formatarMomento } from '../lib/format'
import { criarVazio } from '../lib/seed'
import { apagarCopias, gerarBackup, lerBackup } from '../lib/storage'
import type { LeituraBackup } from '../lib/storage'
import { useDados } from '../lib/store'
import type { Dados } from '../types'
import { BottomSheet } from './BottomSheet'
import { Card } from './Card'
import { Erro } from './Erro'

const MAXIMO_BYTES = 10 * 1024 * 1024
const PALAVRA = 'APAGAR'

export function Backup() {
  const { dados, avisar } = useDados()
  const campo = useRef<HTMLInputElement>(null)
  const [lido, setLido] = useState<Extract<LeituraBackup, { ok: true }>>()
  const [apagando, setApagando] = useState(false)
  const [erro, setErro] = useState('')
  const [salvoComo, setSalvoComo] = useState('')

  function salvar() {
    const url = URL.createObjectURL(new Blob([gerarBackup(dados)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `diego-invest-backup-${isoLocal(new Date())}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setSalvoComo(link.download)
    avisar('Download do backup iniciado.')
  }

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    setErro('')
    const falhar = (motivo: string) => setErro(`${motivo} Nada foi alterado.`)
    const grande = arquivo.size > MAXIMO_BYTES
    const texto = grande ? '' : await arquivo.text().catch(() => '')
    e.target.value = '' // permite escolher o mesmo arquivo de novo
    if (grande) return falhar('O arquivo é grande demais para ser um backup do Diego Invest.')
    const leitura = lerBackup(texto)
    if (!leitura.ok) return falhar(leitura.erro)
    setLido(leitura)
  }

  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Backup e restauração</h2>
      <p className="suave text-sm">Tudo fica só neste navegador. O backup é um arquivo sem senha, com seus valores e sua foto: guarde em lugar seguro.</p>
      <button type="button" className="btn-claro w-full" onClick={salvar}>
        <Download size={18} aria-hidden /> Salvar backup
      </button>
      {salvoComo && (
        <p className="suave text-xs break-words">
          Arquivo <strong className="font-semibold">{salvoComo}</strong> enviado para a pasta de downloads do navegador.
        </p>
      )}
      <button type="button" className="btn-claro w-full" onClick={() => campo.current?.click()}>
        <Upload size={18} aria-hidden /> Restaurar backup
      </button>
      <input ref={campo} type="file" accept="application/json,.json" aria-label="Arquivo de backup" hidden onChange={(e) => void escolher(e)} />
      <Erro texto={erro} />
      <button type="button" className="btn-claro h-auto w-full py-2 text-down-texto" onClick={() => setApagando(true)}>
        <RotateCcw size={18} aria-hidden className="shrink-0" /> Restaurar todas as informações definitivamente
      </button>
      {lido && <ConfirmarBackup leitura={lido} onFechar={() => setLido(undefined)} />}
      {apagando && <ApagarTudo onFechar={() => setApagando(false)} />}
    </Card>
  )
}

function Resumo({ dados: d }: { dados: Dados }) {
  const linhas = [
    ['Nome', d.config.nomeUsuario || 'não informado'],
    ['Investimentos', d.ativos.length],
    ['Movimentações', d.movimentacoes.length],
    ['Receitas', d.lancamentos.filter((l) => l.tipo === 'receita').length],
    ['Despesas', d.lancamentos.filter((l) => l.tipo === 'despesa').length],
    ['Salário', d.salarios.length > 0 ? 'cadastrado' : 'não cadastrado'],
    ['Foto', d.config.foto ? 'sim' : 'não'],
  ]
  return (
    <dl className="space-y-1.5 rounded-2xl bg-card p-4 text-sm">
      {linhas.map(([nome, valor]) => (
        <div key={nome} className="flex justify-between gap-3">
          <dt className="suave">{nome}</dt>
          <dd className="min-w-0 truncate font-semibold">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}

function ConfirmarBackup({ leitura, onFechar }: { leitura: Extract<LeituraBackup, { ok: true }>; onFechar: () => void }) {
  const { atualizar } = useDados()
  const [modo, setModo] = useState<'mesclar' | 'substituir'>('mesclar')
  const { dados, versao, salvoEm } = leitura
  return (
    <BottomSheet titulo="Restaurar backup" onFechar={onFechar}>
      <div className="space-y-4">
        <p className="suave text-sm">
          Arquivo válido, versão {versao}
          {salvoEm && `, salvo em ${formatarMomento(salvoEm)}`}. Conteúdo:
        </p>
        <Resumo dados={dados} />
        <div role="group" aria-label="Como restaurar" className="seg">
          <button type="button" aria-pressed={modo === 'mesclar'} onClick={() => setModo('mesclar')}>
            Mesclar
          </button>
          <button type="button" aria-pressed={modo === 'substituir'} onClick={() => setModo('substituir')}>
            Substituir
          </button>
        </div>
        <p className="text-sm">
          {modo === 'mesclar'
            ? 'Acrescenta o que falta. Se algo existir nos dois lugares, vale o que está no app agora, inclusive perfil e preferências.'
            : 'Apaga o que está no app agora e coloca o conteúdo do backup no lugar. Isso não pode ser desfeito.'}
        </p>
        <div className="flex gap-3">
          <button type="button" className="btn-claro flex-1" onClick={onFechar}>
            Cancelar
          </button>
          <button
            type="button"
            className={`${modo === 'mesclar' ? 'btn-ink' : 'btn-perigo'} flex-1`}
            onClick={() => {
              atualizar((d) => (modo === 'mesclar' ? mesclarBackup(d, dados) : substituirPorBackup(dados)), 'Backup restaurado.')
              onFechar()
            }}
          >
            {modo === 'mesclar' ? 'Mesclar agora' : 'Substituir tudo'}
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}

function ApagarTudo({ onFechar }: { onFechar: () => void }) {
  const { atualizar } = useDados()
  const [palavra, setPalavra] = useState('')
  const confirmado = palavra.trim().toUpperCase() === PALAVRA
  return (
    <BottomSheet titulo="Apagar tudo e recomeçar" onFechar={onFechar}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!confirmado) return
          if (atualizar(() => criarVazio(), 'Informações apagadas.')) apagarCopias()
          onFechar()
        }}
      >
        <p className="text-sm">
          Isto <strong>apaga para sempre</strong> seus investimentos, salário, receitas, despesas, foto, preferências e auditoria deste
          navegador. Não há como desfazer. Se quiser guardar algo, cancele e use “Salvar backup” antes.
        </p>
        <label className="rotulo">
          Para confirmar, digite {PALAVRA}
          <input className="campo" autoComplete="off" autoCapitalize="characters" value={palavra} onChange={(e) => setPalavra(e.target.value)} />
        </label>
        <div className="flex gap-3">
          <button type="button" className="btn-claro flex-1" onClick={onFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn-perigo flex-1" disabled={!confirmado}>
            Apagar tudo
          </button>
        </div>
      </form>
    </BottomSheet>
  )
}
