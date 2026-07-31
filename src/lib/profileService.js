import { supabase } from './supabaseClient'

export async function buscarProfile(id) {
  const { data, error } = await supabase.from('profiles').select().eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function buscarProfilePorEmail(email) {
  const { data, error } = await supabase.from('profiles').select().eq('email', email).maybeSingle()
  if (error) throw error
  return data
}

export async function listarVendedores() {
  const { data, error } = await supabase.from('profiles').select().eq('papel', 'vendedor')
  if (error) throw error
  return data
}

export async function atualizarProfile(id, dados) {
  const { data, error } = await supabase.from('profiles').update(dados).eq('id', id).select().single()
  if (error) throw error
  return data
}
