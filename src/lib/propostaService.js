import { supabase } from './supabaseClient'

const SELECT_COM_RELACOES = '*, produto:produtos(id,nome,fotos), solicitante:profiles!propostas_solicitante_id_fkey(id,nome), vendedor:profiles!propostas_vendedor_id_fkey(id,nome)'

export async function criarProposta(dados) {
  const { data, error } = await supabase.from('propostas').insert(dados).select(SELECT_COM_RELACOES).single()
  if (error) throw error
  return data
}

export async function getPropostasPorVendedor(vendedorId) {
  const { data, error } = await supabase.from('propostas').select(SELECT_COM_RELACOES).eq('vendedor_id', vendedorId)
  if (error) throw error
  return data
}

export async function getPropostasPorSolicitante(userId) {
  const { data, error } = await supabase.from('propostas').select(SELECT_COM_RELACOES).eq('solicitante_id', userId)
  if (error) throw error
  return data
}

export async function atualizarProposta(id, dados) {
  const { data, error } = await supabase.from('propostas').update(dados).eq('id', id).select(SELECT_COM_RELACOES).single()
  if (error) throw error
  return data
}

export async function atualizarStatusProposta(id, status) {
  return atualizarProposta(id, { status })
}

export async function aceitarProposta(id) {
  return atualizarProposta(id, { status: 'agendando' })
}

export async function agendarEncontro(id, data_encontro) {
  return atualizarProposta(id, { status: 'agendada', data_encontro })
}

export async function confirmarConclusao(id, papel) {
  const { data: atual, error: erroLeitura } = await supabase
    .from('propostas')
    .select('confirmacao_vendedor,confirmacao_solicitante')
    .eq('id', id)
    .single()
  if (erroLeitura) throw erroLeitura

  const campo = papel === 'vendedor' ? 'confirmacao_vendedor' : 'confirmacao_solicitante'
  const patch = { [campo]: true }
  const outroJaConfirmou = papel === 'vendedor' ? atual.confirmacao_solicitante : atual.confirmacao_vendedor
  if (outroJaConfirmou) patch.status = 'concluida'

  return atualizarProposta(id, patch)
}
