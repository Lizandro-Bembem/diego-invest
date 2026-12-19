import { useDados } from './store'

/** Cada valor tem sua chave: esconder um não mexe nos outros. */
export function useOcultos() {
  const { dados, atualizar } = useDados()
  return {
    oculto: (chave: string) => dados.config.ocultos.includes(chave),
    alternar: (chave: string) =>
      atualizar((d) => {
        const { ocultos } = d.config
        const novos = ocultos.includes(chave) ? ocultos.filter((c) => c !== chave) : [...ocultos, chave]
        return { ...d, config: { ...d.config, ocultos: novos } }
      }),
  }
}
