// Guarda só os arquivos do app. Cotações e dados financeiros nunca passam por este cache.
const CACHE = 'diego-invest-v1'
const FIXOS = ['/logo.png', '/favicon.png', '/icone-192.png', '/manifest.webmanifest']

/** Guarda a página e os arquivos com hash que ela cita; só depois descarta os da versão anterior. */
async function guardarPagina(resposta) {
  const cache = await caches.open(CACHE)
  const html = await resposta.clone().text()
  const atuais = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  const faltam = []
  for (const url of atuais) if (!(await cache.match(url))) faltam.push(url)
  await cache.addAll(faltam)
  await cache.put('/', resposta)
  for (const pedido of await cache.keys()) {
    const { origin, pathname } = new URL(pedido.url)
    if (origin === location.origin && pathname.startsWith('/assets/') && !atuais.includes(pathname)) await cache.delete(pedido)
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      await (await caches.open(CACHE)).addAll(FIXOS)
      const pagina = await fetch('/', { cache: 'no-cache' })
      if (!pagina.ok) throw new Error('Página indisponível')
      await guardarPagina(pagina)
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const nome of await caches.keys()) if (nome !== CACHE) await caches.delete(nome)
      await self.clients.claim()
    })(),
  )
})

async function abrirPagina(e) {
  try {
    const resposta = await fetch(e.request)
    if (resposta.ok) e.waitUntil(guardarPagina(resposta.clone()).catch(() => undefined))
    return resposta
  } catch {
    return (await caches.match('/')) ?? Response.error()
  }
}

async function cacheAntes(e) {
  const salvo = await caches.match(e.request)
  if (salvo) return salvo
  const resposta = await fetch(e.request)
  // As fontes do Google chegam como "opaque" (sem status visível), mas servem para uso offline.
  if (resposta.ok || resposta.type === 'opaque') {
    const copia = resposta.clone()
    e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia)).catch(() => undefined))
  }
  return resposta
}

self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request
  const { origin, pathname, hostname } = new URL(url)
  if (method !== 'GET') return
  if (mode === 'navigate') return e.respondWith(abrirPagina(e))
  const doApp = origin === location.origin && (pathname.startsWith('/assets/') || FIXOS.includes(pathname))
  if (doApp || hostname === 'fonts.googleapis.com' || hostname === 'fonts.gstatic.com') e.respondWith(cacheAntes(e))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((abas) => (abas[0] ? abas[0].focus() : self.clients.openWindow('/'))),
  )
})
