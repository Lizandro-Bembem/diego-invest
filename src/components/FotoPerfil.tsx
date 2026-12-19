import { Camera, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { ACEITA_FOTO, prepararFoto } from '../lib/foto'
import { useDados } from '../lib/store'
import { Avatar } from './Avatar'
import { BottomSheet, Confirmar } from './BottomSheet'
import { Erro } from './Erro'

export function FotoPerfil() {
  const { dados, atualizar } = useDados()
  const { foto } = dados.config
  const campo = useRef<HTMLInputElement>(null)
  const [previa, setPrevia] = useState('')
  const [aberto, setAberto] = useState<'ver' | 'remover'>()
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!arquivo) return
    setErro('')
    setCarregando(true)
    try {
      setPrevia(await prepararFoto(arquivo))
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível usar essa imagem.')
    } finally {
      setCarregando(false)
    }
  }
  const gravar = (nova: string | undefined, sucesso: string) =>
    atualizar((d) => ({ ...d, config: { ...d.config, foto: nova } }), sucesso)

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        {foto ? (
          <button type="button" className="rounded-full" aria-label="Ver foto de perfil" onClick={() => setAberto('ver')}>
            <Avatar className="size-20 text-2xl" />
          </button>
        ) : (
          <Avatar className="size-20 text-2xl" />
        )}
        <div className="flex flex-1 flex-wrap gap-2">
          <button type="button" className="btn-claro" disabled={carregando} onClick={() => campo.current?.click()}>
            <Camera size={18} aria-hidden /> {carregando ? 'Abrindo…' : foto ? 'Trocar foto' : 'Escolher foto'}
          </button>
          {foto && (
            <button type="button" className="btn-claro text-down-texto" onClick={() => setAberto('remover')}>
              <Trash2 size={18} aria-hidden /> Remover
            </button>
          )}
        </div>
        <input ref={campo} type="file" accept={ACEITA_FOTO} aria-label="Arquivo da foto" hidden onChange={(e) => void escolher(e)} />
      </div>
      <Erro texto={erro} />

      {previa && (
        <BottomSheet titulo="Usar esta foto?" onFechar={() => setPrevia('')}>
          <img src={previa} alt="Prévia da foto escolhida" className="mx-auto size-56 rounded-full object-cover" />
          <p className="suave mt-4 text-center text-xs">A foto é recortada no centro e fica só neste navegador e nos seus backups.</p>
          <div className="mt-5 flex gap-3">
            <button type="button" className="btn-claro flex-1" onClick={() => setPrevia('')}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn-ink flex-1"
              onClick={() => {
                gravar(previa, 'Foto salva.')
                setPrevia('')
              }}
            >
              Salvar foto
            </button>
          </div>
        </BottomSheet>
      )}
      {aberto === 'ver' && foto && (
        <BottomSheet modal titulo="Foto de perfil" onFechar={() => setAberto(undefined)}>
          <img src={foto} alt="Sua foto de perfil" className="aspect-square w-full rounded-3xl object-cover" />
        </BottomSheet>
      )}
      {aberto === 'remover' && (
        <Confirmar
          titulo="Remover foto?"
          texto="No lugar dela aparecerão as iniciais do seu nome."
          acao="Remover"
          onFechar={() => setAberto(undefined)}
          onConfirmar={() => {
            gravar(undefined, 'Foto removida.')
            setAberto(undefined)
          }}
        />
      )}
    </div>
  )
}
