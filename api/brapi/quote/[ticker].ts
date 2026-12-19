/** Encaminha a cotação à brapi com a chave do servidor, que nunca vai para o navegador. */
export async function GET(pedido: Request): Promise<Response> {
  const ticker = decodeURIComponent(new URL(pedido.url).pathname.split('/').pop() ?? '').toUpperCase()
  // Só códigos da B3 e o Ibovespa, para o endereço não servir de acesso livre à chave.
  if (!/^([A-Z0-9]{4}\d{1,2}|\^BVSP)$/.test(ticker)) return Response.json({ error: true }, { status: 400 })
  const chave = process.env.BRAPI_TOKEN
  try {
    const r = await fetch(`https://brapi.dev/api/quote/${encodeURIComponent(ticker)}`, {
      headers: chave ? { Authorization: `Bearer ${chave}` } : undefined,
      signal: AbortSignal.timeout(8000),
    })
    return new Response(await r.text(), {
      status: r.status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': r.ok ? 'public, s-maxage=1800' : 'no-store',
      },
    })
  } catch {
    return Response.json({ error: true }, { status: 502 })
  }
}
