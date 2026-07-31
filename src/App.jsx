import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import RequireCampus from './components/RequireCampus'
import Home from './pages/Home'
import ProdutoDetalhe from './pages/ProdutoDetalhe'
import PerfilUsuario from './pages/PerfilUsuario'
import Login from './pages/Login'
import SelecionarCampus from './pages/SelecionarCampus'
import Carrinho from './pages/Carrinho'
import Checkout from './pages/Checkout'
import PedidoConfirmado from './pages/PedidoConfirmado'
import MinhaConta from './pages/MinhaConta'
import VendedorPainel from './pages/VendedorPainel'
import VendedorNovoProduto from './pages/VendedorNovoProduto'
import { useAuth } from './context/AuthContext'

function TelaCarregamento() {
  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

export default function App() {
  const { loading } = useAuth()

  if (loading) return <TelaCarregamento />

  return (
    <BrowserRouter>
      <Routes>
        {/* Primeiro passo — sem guard */}
        <Route path="/selecionar-campus" element={<SelecionarCampus />} />

        {/* Todas as outras rotas exigem campus selecionado */}
        <Route element={<RequireCampus />}>
          <Route path="/login" element={<Login />} />

          <Route element={<Layout />}>
            {/* Públicas */}
            <Route path="/" element={<Home />} />
            <Route path="/produto/:id" element={<ProdutoDetalhe />} />
            <Route path="/usuario/:id" element={<PerfilUsuario />} />

            {/* Requer qualquer login */}
            <Route element={<ProtectedRoute />}>
              <Route path="/carrinho" element={<Carrinho />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/pedido-confirmado" element={<PedidoConfirmado />} />
              <Route path="/minha-conta" element={<MinhaConta />} />
            </Route>

            {/* Requer papel vendedor */}
            <Route element={<ProtectedRoute papelRequerido="vendedor" />}>
              <Route path="/vendedor/painel" element={<VendedorPainel />} />
              <Route path="/vendedor/novo-produto" element={<VendedorNovoProduto />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
