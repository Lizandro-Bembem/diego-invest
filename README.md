# Diego Invest

Organizador financeiro pessoal. Os dados ficam só no navegador (localStorage).

```
npm install
npm run dev      # abre em http://localhost:5173
npm test
npm run build
```

## Cotações de mercado

| Cotação | Fonte | Precisa de chave? |
| --- | --- | --- |
| Bitcoin e outras criptomoedas | [CoinGecko](https://www.coingecko.com) | Não |
| PETR4, MGLU3, VALE3 e ITUB4 | [brapi.dev](https://brapi.dev) | Não |
| Ibovespa, FIIs e demais ações | [brapi.dev](https://brapi.dev) | Sim, `BRAPI_TOKEN` |

Para configurar a chave:

1. Crie uma chave em https://brapi.dev/dashboard.
2. Copie `.env.example` para `.env.local` e preencha `BRAPI_TOKEN=`.
3. Reinicie `npm run dev`.

A chave é usada só pelo servidor do Vite, que encaminha `/api/brapi/quote/*` para a brapi (veja `vite.config.ts`).
Não crie uma variável com prefixo `VITE_`: ela iria parar no código do navegador.
Na Vercel, quem faz esse papel é `api/brapi/quote/[ticker].ts`: cadastre `BRAPI_TOKEN` em Settings > Environment Variables e publique de novo.

## Aplicativo instalável (PWA)

`public/manifest.webmanifest` e `public/sw.js` permitem instalar e abrir sem internet (só cotações exigem conexão).
O service worker só funciona na versão publicada ou em `npm run build` seguido de `npm run preview`.

## Notificações

Funcionam com o app aberto em alguma aba. Não há envio com o app fechado: isso exigiria um servidor de push.
