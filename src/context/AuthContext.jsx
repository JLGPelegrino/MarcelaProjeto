import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { buscarProfile, atualizarProfile } from '../lib/profileService'

const AuthContext = createContext(null)

const DOMINIOS_PERMITIDOS = ['@estudante.ufscar.br', '@ufscar.br']

function emailValido(email) {
  const normalizado = email.trim().toLowerCase()
  return DOMINIOS_PERMITIDOS.some((dominio) => normalizado.endsWith(dominio))
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const { data: assinatura } = supabase.auth.onAuthStateChange(async (_evento, session) => {
      if (session?.user) {
        try {
          const profile = await buscarProfile(session.user.id)
          setUsuario(profile)
        } catch {
          setUsuario(null)
        }
      } else {
        setUsuario(null)
      }
      setLoading(false)
    })

    return () => assinatura.subscription.unsubscribe()
  }, [])

  async function login(email, senha) {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    if (error) return { ok: false, erro: 'E-mail ou senha incorretos.' }
    return { ok: true }
  }

  async function signup(email, senha, nome, campus) {
    if (!emailValido(email)) {
      return {
        ok: false,
        erro: 'Use seu e-mail institucional da UFSCar (@estudante.ufscar.br ou @ufscar.br).',
      }
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome, campus } },
    })
    if (error) return { ok: false, erro: error.message }
    return { ok: true, precisaConfirmarEmail: !data.session }
  }

  async function logout() {
    await supabase.auth.signOut()
    setUsuario(null)
  }

  async function virarVendedor(dadosAcademicos) {
    if (!usuario) return
    const atualizado = await atualizarProfile(usuario.id, { papel: 'vendedor', ...dadosAcademicos })
    setUsuario(atualizado)
  }

  return (
    <AuthContext.Provider value={{ usuario, loading, login, signup, logout, virarVendedor }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
