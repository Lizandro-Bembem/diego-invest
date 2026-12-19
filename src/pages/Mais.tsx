import { Bell, ChevronRight, History, Wallet } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Backup } from '../components/Backup'
import { Cabecalho } from '../components/Cabecalho'
import { Card } from '../components/Card'
import { Erro } from '../components/Erro'
import { FotoPerfil } from '../components/FotoPerfil'
import { Olho } from '../components/Olho'
import { MoneyInput } from '../components/MoneyInput'
import { SalarioForm } from '../components/SalarioForm'
import { salvarMeta } from '../lib/acoes'
import { metaDoAno } from '../lib/calc'
import { salarioAtual } from '../lib/financas'
import { formatarMoeda } from '../lib/format'
import { useDados } from '../lib/store'
import { useHoje } from '../lib/useHoje'
import { useOcultos } from '../lib/useOcultos'
import { TEMAS } from '../types'
import type { Tema } from '../types'

const NOMES_TEMA: Record<Tema, string> = { claro: 'Claro', escuro: 'Escuro' }

export function Mais() {
  const { dados, atualizar } = useDados()
  const { config, metas, auditoria } = dados
  const { oculto } = useOcultos()
  const ano = useHoje().getFullYear()
  const [salarioAberto, setSalarioAberto] = useState(false)
  const salario = salarioAtual(dados)
  const linha = 'flex min-h-14 w-full items-center gap-3 text-left text-sm font-medium'

  return (
    <div className="space-y-4">
      <Cabecalho titulo="Configurações" />

      <Card className="space-y-5">
        <h2 className="font-semibold">Perfil</h2>
        <FotoPerfil />
        {/* A key recria o formulário quando os dados mudam por restauração. */}
        <Preferencias key={`${config.nomeUsuario}|${config.cdiAnual}|${metaDoAno(metas, ano).valorAlvo}|${ano}`} ano={ano} />
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Aparência</h2>
        <div role="group" aria-label="Tema" className="seg">
          {TEMAS.map((t) => (
            <button key={t} type="button" aria-pressed={config.tema === t} onClick={() => atualizar((d) => ({ ...d, config: { ...d.config, tema: t } }))}>
              {NOMES_TEMA[t]}
            </button>
          ))}
        </div>
      </Card>

      <Card className="divide-y divide-sand/40 py-2">
        <div className="flex items-center">
          <button type="button" className={linha} onClick={() => setSalarioAberto(true)}>
            <Wallet size={20} aria-hidden className="text-slate" />
            <span className="flex-1">Salário</span>
            <span className="suave">{salario ? formatarMoeda(salario.valor, oculto('salario')) : 'Cadastrar'}</span>
            <ChevronRight size={18} aria-hidden className="text-slate" />
          </button>
          {salario && <Olho className="-mr-2" chave="salario" nome="salário" />}
        </div>
        <Link to="/mais/notificacoes" className={linha}>
          <Bell size={20} aria-hidden className="text-slate" />
          <span className="flex-1">Notificações</span>
          <span className="suave">{config.notificacoes.ativas ? 'Ativadas' : 'Desativadas'}</span>
          <ChevronRight size={18} aria-hidden className="text-slate" />
        </Link>
        <Link to="/mais/auditoria" className={linha}>
          <History size={20} aria-hidden className="text-slate" />
          <span className="flex-1">Auditoria</span>
          <span className="suave">{auditoria.length}</span>
          <ChevronRight size={18} aria-hidden className="text-slate" />
        </Link>
      </Card>

      <Backup />
      {salarioAberto && <SalarioForm onFechar={() => setSalarioAberto(false)} />}
    </div>
  )
}

function Preferencias({ ano }: { ano: number }) {
  const { dados, atualizar } = useDados()
  const [nome, setNome] = useState(dados.config.nomeUsuario)
  const [alvo, setAlvo] = useState<number | null>(metaDoAno(dados.metas, ano).valorAlvo || null)
  const [cdi, setCdi] = useState<number | null>(dados.config.cdiAnual)
  const [erro, setErro] = useState('')

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (cdi === null || cdi > 100) return setErro('Informe uma taxa CDI entre 0 e 100%.')
    setErro('')
    const valorAlvo = alvo ?? 0
    atualizar((d) => {
      const novo = { ...d, config: { ...d.config, nomeUsuario: nome.trim(), cdiAnual: cdi } }
      return salvarMeta(novo, { valorAlvo, ano })
    }, 'Perfil salvo.')
  }

  return (
    <form noValidate onSubmit={enviar} className="space-y-4">
      <label className="rotulo">
        Seu nome
        <input className="campo" maxLength={40} autoComplete="given-name" value={nome} onChange={(e) => setNome(e.target.value)} />
      </label>
      <MoneyInput rotulo={`Meta de patrimônio para ${ano} (R$)`} valor={alvo} onValor={setAlvo} />
      <MoneyInput rotulo="Taxa CDI de referência (% ao ano)" required valor={cdi} onValor={setCdi} />
      <Erro texto={erro} />
      <button type="submit" className="btn-ink w-full">
        Salvar perfil
      </button>
    </form>
  )
}
