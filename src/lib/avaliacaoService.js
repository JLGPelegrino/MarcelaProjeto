import { supabase } from './supabaseClient'

const SELECT_COM_AVALIADOR = '*, avaliador:profiles!avaliacoes_avaliador_id_fkey(id,nome)'

export async function criarAvaliacao({ pedido_id = null, proposta_id = null, avaliador_id, avaliado_id, direcao, estrelas, comentario }) {
  const { data, error } = await supabase
    .from('avaliacoes')
    .insert({ pedido_id, proposta_id, avaliador_id, avaliado_id, direcao, estrelas, comentario })
    .select(SELECT_COM_AVALIADOR)
    .single()
  if (error) throw error
  return data
}

export async function getAvaliacoesPorUsuario(userId) {
  const { data, error } = await supabase
    .from('avaliacoes')
    .select(SELECT_COM_AVALIADOR)
    .eq('avaliado_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getMediaAvaliacaoUsuario(userId) {
  const { data, error } = await supabase.from('avaliacoes').select('estrelas').eq('avaliado_id', userId)
  if (error) throw error
  if (!data || data.length === 0) return null
  const soma = data.reduce((acc, a) => acc + a.estrelas, 0)
  return +(soma / data.length).toFixed(1)
}

export async function getAvaliacaoPorPedido(pedidoId, direcao) {
  let query = supabase.from('avaliacoes').select().eq('pedido_id', pedidoId)
  if (direcao) query = query.eq('direcao', direcao)
  const { data, error } = await query.maybeSingle()
  if (error) throw error
  return data
}

export async function getAvaliacaoPorProposta(propostaId, direcao) {
  let query = supabase.from('avaliacoes').select().eq('proposta_id', propostaId)
  if (direcao) query = query.eq('direcao', direcao)
  const { data, error } = await query.maybeSingle()
  if (error) throw error
  return data
}
