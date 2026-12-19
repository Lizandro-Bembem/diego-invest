const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
export const ACEITA_FOTO = TIPOS.join(',')
const LADO = 384
const MAXIMO_MB = 15

/** Recorta o centro e reduz, para a foto caber no armazenamento do navegador. Lança erro com mensagem para o usuário. */
export async function prepararFoto(arquivo: File): Promise<string> {
  if (!TIPOS.includes(arquivo.type)) throw new Error('Escolha uma imagem JPG, PNG, WebP, GIF ou AVIF.')
  if (arquivo.size > MAXIMO_MB * 1024 * 1024) throw new Error(`A imagem deve ter até ${MAXIMO_MB} MB.`)
  let imagem: ImageBitmap
  try {
    imagem = await createImageBitmap(arquivo)
  } catch {
    throw new Error('Não foi possível ler essa imagem. O arquivo pode estar danificado.')
  }
  const corte = Math.min(imagem.width, imagem.height)
  const tela = document.createElement('canvas')
  tela.width = tela.height = LADO
  const ctx = tela.getContext('2d')
  if (!ctx) throw new Error('Este navegador não conseguiu preparar a imagem.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, LADO, LADO)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(imagem, (imagem.width - corte) / 2, (imagem.height - corte) / 2, corte, corte, 0, 0, LADO, LADO)
  imagem.close()
  return tela.toDataURL('image/jpeg', 0.85)
}
