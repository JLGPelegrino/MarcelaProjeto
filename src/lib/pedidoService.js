import { supabase } from './supabaseClient'

const SELECT_COM_NOMES = '*, vendedor:profiles!pedidos_vendedor_id_fkey(id,nome,campus), consumidor:profiles!pedidos_consumidor_id_fkey(id,nome)'

export async function criarPedido(dados) {
  const { data, error } = await supabase.from('pedidos').insert(dados).select(SELECT_COM_NOMES).single()
  if (error) throw error
  return data
}

export async function processarCompra({ consumidor_id, vendedor_id, itens, total }) {
  const { data, error } = await supabase.rpc('processar_compra', {
    p_consumidor_id: consumidor_id,
    p_vendedor_id: vendedor_id,
    p_itens: itens,
    p_total: total,
  })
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
