import { supabase } from './supabaseClient'

const SELECT_COM_NOMES = '*, vendedor:profiles!vendedor_id(id,nome,campus), consumidor:profiles!consumidor_id(id,nome)'

export async function criarPedido(dados) {
  const { data, error } = await supabase.from('pedidos').insert(dados).select(SELECT_COM_NOMES).single()
  if (error) throw error
  return data
}

export async function getPedidosPorUsuario(userId) {
  const { data, error } = await supabase.from('pedidos').select(SELECT_COM_NOMES).eq('consumidor_id', userId)
  if (error) throw error
  return data
}

export async function getPedidosPorVendedor(vendedorId) {
  const { data, error } = await supabase.from('pedidos').select(SELECT_COM_NOMES).eq('vendedor_id', vendedorId)
  if (error) throw error
  return data
}

export async function atualizarStatusPedido(id, status) {
  const { data, error } = await supabase.from('pedidos').update({ status }).eq('id', id).select(SELECT_COM_NOMES).single()
  if (error) throw error
  return data
}
