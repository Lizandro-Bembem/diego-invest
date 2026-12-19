const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
export const ACEITA_FOTO = TIPOS.join(',')
const LADO = 384
const MAXIMO_MB = 15
export const ZOOM_MAXIMO = 4

/** Quadrado recortado da imagem: centro em pixels dela e zoom a partir do maior quadrado que cabe. */
export interface Corte {
  zoom: number
  x: number
  y: number
}
type Tamanho = Pick<ImageBitmap, 'width' | 'height'>

/** Lança erro com mensagem para o usuário. */
export async function abrirFoto(arquivo: File): Promise<ImageBitmap> {
  if (!TIPOS.includes(arquivo.type)) throw new Error('Escolha uma imagem JPG, PNG, WebP, GIF ou AVIF.')
  if (arquivo.size > MAXIMO_MB * 1024 * 1024) throw new Error(`A imagem deve ter até ${MAXIMO_MB} MB.`)
  try {
    return await createImageBitmap(arquivo)
  } catch {
    throw new Error('Não foi possível ler essa imagem. O arquivo pode estar danificado.')
  }
}

const ladoDo = (i: Tamanho, zoom: number) => Math.min(i.width, i.height) / zoom

/** Impede zoom fora da faixa e recorte além das bordas. */
export function limitarCorte(i: Tamanho, c: Corte): Corte {
  const zoom = Math.min(Math.max(c.zoom, 1), ZOOM_MAXIMO)
  const meio = ladoDo(i, zoom) / 2
  return { zoom, x: Math.min(Math.max(c.x, meio), i.width - meio), y: Math.min(Math.max(c.y, meio), i.height - meio) }
}

/** Recorte sempre quadrado, então a imagem nunca distorce. */
export function desenharCorte(ctx: CanvasRenderingContext2D, lado: number, imagem: ImageBitmap, { zoom, x, y }: Corte) {
  const corte = ladoDo(imagem, zoom)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, lado, lado)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(imagem, x - corte / 2, y - corte / 2, corte, corte, 0, 0, lado, lado)
}

/** Reduz para a foto caber no armazenamento do navegador. */
export function exportarFoto(imagem: ImageBitmap, corte: Corte): string {
  const tela = document.createElement('canvas')
  tela.width = tela.height = LADO
  const ctx = tela.getContext('2d')
  if (ctx) desenharCorte(ctx, LADO, imagem, corte)
  return tela.toDataURL('image/jpeg', 0.85)
}
