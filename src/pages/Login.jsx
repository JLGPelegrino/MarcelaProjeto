import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { CAMPI } from '../lib/constantes'

const inputClass =
  'w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm ' +
  'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ' +
  'placeholder:text-gray-400'

export default function Login() {
  const { usuario, login, signup } = useAuth()
  const navigate = useNavigate()

  const [aba, setAba] = useState('entrar') // 'entrar' | 'cadastro'
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [campus, setCampus] = useState('')
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [carregando, setCarregando] = useState(false)

  // Já autenticado — redireciona direto
  if (usuario) return <Navigate to="/" replace />

  function trocarAba(novaAba) {
    setAba(novaAba)
    setErro('')
    setMensagem('')
  }

  async function handleEntrar(e) {
    e.preventDefault()
    setErro('')
    setCarregando(true)

    const resultado = await login(email, senha)

    setCarregando(false)

    if (!resultado.ok) {
      setErro(resultado.erro)
      return
    }

    navigate('/')
  }

  async function handleCadastrar(e) {
    e.preventDefault()
    setErro('')
    setMensagem('')
    setCarregando(true)

    const resultado = await signup(email, senha, nome.trim(), campus)

    setCarregando(false)

    if (!resultado.ok) {
      setErro(resultado.erro)
      return
    }

    if (resultado.precisaConfirmarEmail) {
      setMensagem('Conta criada! Verifique seu e-mail para confirmar antes de entrar.')
      setAba('entrar')
      return
    }

    navigate('/')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">

        {/* Logo / título */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Mercatu</h1>
          <p className="mt-0.5 text-xs font-medium text-orange-500 tracking-wide">Marketplace UFSCar</p>
          <p className="mt-2 text-sm text-gray-500">
            {aba === 'entrar' ? 'Entre na sua conta para continuar' : 'Crie sua conta com seu e-mail institucional'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">

          {/* Abas */}
          <div className="flex mb-6 rounded-lg bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => trocarAba('entrar')}
              className={`flex-1 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer
                          ${aba === 'entrar' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => trocarAba('cadastro')}
              className={`flex-1 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer
                          ${aba === 'cadastro' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Criar conta
            </button>
          </div>

          {mensagem && (
            <p className="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-2.5 mb-5">
              {mensagem}
            </p>
          )}

          {aba === 'entrar' ? (
            <form onSubmit={handleEntrar} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  E-mail institucional
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@estudante.ufscar.br"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Senha
                </label>
                <input
                  type="password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>

              {erro && (
                <p className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5">
                  {erro}
                </p>
              )}

              <button
                type="submit"
                disabled={carregando}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60
                           text-white font-semibold rounded-lg px-4 py-2.5 text-sm
                           transition-colors cursor-pointer"
              >
                {carregando ? 'Entrando…' : 'Entrar'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCadastrar} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  E-mail institucional
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@estudante.ufscar.br"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Campus
                </label>
                <select
                  required
                  value={campus}
                  onChange={(e) => setCampus(e.target.value)}
                  className={`${inputClass} cursor-pointer bg-white`}
                >
                  <option value="">Selecione…</option>
                  {CAMPI.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Senha
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className={inputClass}
                />
              </div>

              {erro && (
                <p className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5">
                  {erro}
                </p>
              )}

              <button
                type="submit"
                disabled={carregando}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60
                           text-white font-semibold rounded-lg px-4 py-2.5 text-sm
                           transition-colors cursor-pointer"
              >
                {carregando ? 'Criando conta…' : 'Criar conta'}
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  )
}
