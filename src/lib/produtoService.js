import { supabase } from './supabaseClient'

export async function listarProdutos() {
  const { data, error } = await supabase.from('produtos').select().eq('status', 'ativo')
  if (error) throw error
  return data
}

export async function buscarProduto(id) {
  const { data, error } = await supabase.from('produtos').select().eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function listarProdutosPorVendedor(vendedorId) {
  const { data, error } = await supabase.from('produtos').select().eq('vendedor_id', vendedorId)
  if (error) throw error
  return data
}

export async function criarProduto(dados) {
  const { data, error } = await supabase.from('produtos').insert(dados).select().single()
  if (error) throw error
  return data
}

export async function atualizarProduto(id, dados) {
  const { data, error } = await supabase.from('produtos').update(dados).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function removerProduto(id) {
  const { error } = await supabase.from('produtos').delete().eq('id', id)
  if (error) throw error
}
