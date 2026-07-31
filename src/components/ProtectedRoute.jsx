import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function acessoVendedorExpirado(usuario) {
  if (usuario.vinculo !== 'ex-aluno' || !usuario.ano_formatura) return false
  const anoAtual = new Date().getFullYear()
  return anoAtual - usuario.ano_formatura > 1
}

export default function ProtectedRoute({ papelRequerido }) {
  const { usuario } = useAuth()

  if (!usuario) {
    return <Navigate to="/login" replace />
  }

  if (papelRequerido && usuario.papel !== papelRequerido) {
    return <Navigate to="/" replace />
  }

  if (papelRequerido === 'vendedor' && acessoVendedorExpirado(usuario)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <p className="text-5xl mb-4">🎓</p>
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Acesso encerrado</h2>
        <p className="text-zinc-500 text-sm leading-relaxed">
          Seu acesso como vendedor expirou. Ex-alunos podem vender por até 1 ano após a formatura.
        </p>
      </div>
    )
  }

  return <Outlet />
}
