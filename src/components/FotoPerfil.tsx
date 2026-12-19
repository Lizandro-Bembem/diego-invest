import { Camera, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent, PointerEvent } from 'react'
import { ACEITA_FOTO, ZOOM_MAXIMO, abrirFoto, desenharCorte, exportarFoto, limitarCorte } from '../lib/foto'
import type { Corte } from '../lib/foto'
import { useDados } from '../lib/store'
import { Avatar } from './Avatar'
import { BottomSheet, Confirmar } from './BottomSheet'
import { Erro } from './Erro'

export function FotoPerfil() {
  const { dados, atualizar } = useDados()
  const { foto } = dados.config
  const campo = useRef<HTMLInputElement>(null)
  const [imagem, setImagem] = useState<ImageBitmap>()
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
      setImagem(await abrirFoto(arquivo))
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível usar essa imagem.')
    } finally {
      setCarregando(false)
    }
  }
  const gravar = (nova: string | undefined, sucesso: string) =>
    atualizar((d) => ({ ...d, config: { ...d.config, foto: nova } }), sucesso)
  const abrirArquivo = () => campo.current?.click()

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
          <button type="button" className="btn-claro" disabled={carregando} onClick={abrirArquivo}>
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

      {imagem ? (
        <BottomSheet titulo="Ajustar foto" onFechar={() => setImagem(undefined)}>
          <Enquadrar
            imagem={imagem}
            erro={erro}
            onTrocar={abrirArquivo}
            onCancelar={() => setImagem(undefined)}
            onSalvar={(nova) => {
              gravar(nova, 'Foto salva.')
              setImagem(undefined)
            }}
          />
        </BottomSheet>
      ) : (
        <Erro texto={erro} />
      )}
      {aberto === 'ver' && foto && (
        <BottomSheet modal titulo="Foto de perfil" onFechar={() => setAberto(undefined)}>
          <img src={foto} alt="Sua foto de perfil" className="aspect-square w-full rounded-full object-cover" />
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

interface PropsEnquadrar {
  imagem: ImageBitmap
  erro: string
  onTrocar: () => void
  onCancelar: () => void
  onSalvar: (foto: string) => void
}

const LADO_PREVIA = 480

/** A prévia usa o mesmo desenho da foto final, então o que aparece no círculo é o que fica salvo. */
function Enquadrar({ imagem, erro, onTrocar, onCancelar, onSalvar }: PropsEnquadrar) {
  const centro = { zoom: 1, x: imagem.width / 2, y: imagem.height / 2 }
  const [estado, setEstado] = useState<{ imagem: ImageBitmap; corte: Corte }>({ imagem, corte: centro })
  // Uma foto substituída começa centralizada.
  const corte = estado.imagem === imagem ? estado.corte : centro
  const tela = useRef<HTMLCanvasElement>(null)
  const dedos = useRef(new Map<number, { x: number; y: number }>())

  useEffect(() => {
    const ctx = tela.current?.getContext('2d')
    if (ctx) desenharCorte(ctx, LADO_PREVIA, imagem, corte)
  })

  const mudar = (fn: (c: Corte) => Corte) =>
    setEstado((e) => ({ imagem, corte: limitarCorte(imagem, fn(e.imagem === imagem ? e.corte : centro)) }))
  /** Pixels da imagem por pixel da tela. */
  const escala = (c: Corte) => Math.min(imagem.width, imagem.height) / c.zoom / (tela.current?.clientWidth || 1)

  function mover(e: PointerEvent) {
    const antes = dedos.current.get(e.pointerId)
    if (!antes) return
    const outro = [...dedos.current].find(([id]) => id !== e.pointerId)?.[1]
    const agora = { x: e.clientX, y: e.clientY }
    dedos.current.set(e.pointerId, agora)
    // Com dois dedos, cada um move metade, e a distância entre eles dá o zoom.
    const parte = outro ? 0.5 : 1
    const distancia = (p: { x: number; y: number }) => (outro ? Math.max(Math.hypot(p.x - outro.x, p.y - outro.y), 1) : 1)
    const fator = distancia(agora) / distancia(antes)
    mudar((c) => ({
      zoom: c.zoom * fator,
      x: c.x - (agora.x - antes.x) * parte * escala(c),
      y: c.y - (agora.y - antes.y) * parte * escala(c),
    }))
  }
  const soltar = (e: PointerEvent) => dedos.current.delete(e.pointerId)
  function teclar(e: KeyboardEvent) {
    const passos: Record<string, [number, number]> = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }
    if (!(e.key in passos)) return
    e.preventDefault()
    const [dx, dy] = passos[e.key]
    mudar((c) => ({ ...c, x: c.x + dx * escala(c), y: c.y + dy * escala(c) }))
  }

  return (
    <>
      <canvas
        ref={tela}
        width={LADO_PREVIA}
        height={LADO_PREVIA}
        tabIndex={0}
        role="img"
        aria-label="Prévia do avatar. Arraste ou use as setas para reposicionar."
        className="mx-auto size-60 cursor-move touch-none rounded-full ring-4 ring-card"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onWheel={(e) => {
          const fator = Math.exp(-e.deltaY / 500)
          mudar((c) => ({ ...c, zoom: c.zoom * fator }))
        }}
        onKeyDown={teclar}
      />
      <label className="rotulo mt-5">
        Zoom
        <input
          type="range"
          className="mt-1 block h-11 w-full accent-(--grafico)"
          min={1}
          max={ZOOM_MAXIMO}
          step={0.01}
          value={corte.zoom}
          onChange={(e) => mudar((c) => ({ ...c, zoom: Number(e.target.value) }))}
        />
      </label>
      <p className="suave text-center text-xs">Arraste para reposicionar. A foto fica só neste navegador e nos seus backups.</p>
      <Erro texto={erro} />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" className="btn-claro" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="button" className="btn-claro" onClick={onTrocar}>
          Outra foto
        </button>
        <button type="button" className="btn-ink col-span-2" onClick={() => onSalvar(exportarFoto(imagem, corte))}>
          Salvar foto
        </button>
      </div>
    </>
  )
}
