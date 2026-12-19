import { useState } from 'react'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { Olho } from '../components/Olho'
import { formatarMomento } from '../lib/format'
import { useDados } from '../lib/store'
import { useOcultos } from '../lib/useOcultos'
import type { RegistroAuditoria } from '../types'

/** Os registros guardam valores já em texto; esconde só a parte em reais. */
const mascarar = (texto: string, oculto: boolean) => (oculto ? texto.replace(/-?R\$\s?[\d.]+,\d{2}/g, 'R$ ••••') : texto)

const temValor = (r: RegistroAuditoria) => [r.descricao, ...(r.mudancas ?? []).flatMap((m) => [m.antes, m.depois])].some((t) => t.includes('R$'))

export function Auditoria() {
  const { auditoria } = useDados().dados
  const { oculto } = useOcultos()
  const [item, setItem] = useState<string>()
  const itens = [...new Set(auditoria.map((r) => r.item))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const visiveis = auditoria.filter((r) => !item || r.item === item)

  return (
    <div className="space-y-4">
      <Cabecalho titulo="Auditoria" voltar="/mais" />
      <p className="suave text-sm">O que mudou nas suas informações financeiras. Ficam guardadas as 500 alterações mais recentes, só neste navegador.</p>
      {itens.length > 1 && (
        <label className="rotulo">
          Mostrar
          <select className="campo" value={item ?? ''} onChange={(e) => setItem(e.target.value || undefined)}>
            <option value="">Tudo</option>
            {itens.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
      )}
      {visiveis.length === 0 ? (
        <Card className="suave text-sm">Nenhuma alteração registrada ainda. Elas aparecem aqui assim que você cadastrar, editar ou excluir algo.</Card>
      ) : (
        <ol className="space-y-3">
          {visiveis.map((r) => {
            const chave = `auditoria:${r.id}`
            const ver = (t: string) => mascarar(t, oculto(chave))
            return (
            <li key={r.id}>
              <Card className="p-4 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-semibold">
                    {r.acao}: {r.item}
                  </h2>
                  <time dateTime={r.quando} className="suave shrink-0 text-xs">
                    {formatarMomento(r.quando)}
                  </time>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="suave min-w-0 break-words">{ver(r.descricao)}</p>
                  {temValor(r) && <Olho className="-mr-2" chave={chave} nome={`valores de ${r.item.toLowerCase()}, ${formatarMomento(r.quando)}`} />}
                </div>
                {r.mudancas && r.mudancas.length > 0 && (
                  <dl className="mt-3 space-y-2 border-t border-sand/40 pt-3 text-xs">
                    {r.mudancas.map((m) => (
                      <div key={m.campo} className="break-words">
                        <dt className="font-semibold">{m.campo}</dt>
                        <dd className="suave">
                          de <span className="line-through">{ver(m.antes)}</span> para <strong className="font-semibold text-ink">{ver(m.depois)}</strong>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </Card>
            </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
