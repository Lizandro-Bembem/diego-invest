import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { VigiaLembretes } from './components/VigiaLembretes'
import { ProvedorDados } from './lib/store'
import { useTema } from './lib/useTema'
import { Auditoria } from './pages/Auditoria'
import { Financas } from './pages/Financas'
import { Lembretes } from './pages/Lembretes'
import { Carteira } from './pages/Carteira'
import { AtivoDetalhe } from './pages/AtivoDetalhe'
import { Desempenho } from './pages/Desempenho'
import { Mais } from './pages/Mais'
import { Inicio } from './pages/Inicio'

function Telas() {
  useTema()
  const { pathname } = useLocation()
  useEffect(() => {
    // As chaves importam: scrollTo devolve uma Promise nos navegadores novos.
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return (
    <main key={pathname} className="tela px-4 pt-5 pb-32">
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/carteira" element={<Carteira />} />
        <Route path="/ativo/:id" element={<AtivoDetalhe />} />
        <Route path="/desempenho" element={<Desempenho />} />
        <Route path="/financas" element={<Financas />} />
        <Route path="/mais/auditoria" element={<Auditoria />} />
        <Route path="/mais/notificacoes" element={<Lembretes />} />
        <Route path="/mais" element={<Mais />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}

export default function App() {
  return (
    // Sem transição de baixa prioridade: em aparelho lento, a troca de tela ficava esperando as animações de números.
    <BrowserRouter useTransitions={false}>
      <ProvedorDados>
        <div className="mx-auto min-h-dvh max-w-[430px]">
          <Telas />
          <BottomNav />
          <VigiaLembretes />
        </div>
      </ProvedorDados>
    </BrowserRouter>
  )
}
