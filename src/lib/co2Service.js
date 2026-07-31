import { supabase } from './supabaseClient'
import { CATEGORIAS_CO2 } from './constantes'

export function calcularCO2Produto(produto) {
  const cfg = CATEGORIAS_CO2[produto.categoria]
  if (!cfg) return 0
  const peso = produto.peso_kg ?? cfg.peso_medio_kg
  return +(cfg.co2_por_kg * peso).toFixed(2)
}

export async function calcularCO2TotalComunidade() {
  const [{ data: pedidos, error: erroPedidos }, { data: propostas, error: erroPropostas }, { data: produtos, error: erroProdutos }] =
    await Promise.all([
      supabase.from('pedidos').select('itens').eq('status', 'entregue'),
      supabase.from('propostas').select('produto_id').eq('status', 'concluida'),
      supabase.from('produtos').select('id,categoria,peso_kg'),
    ])
  if (erroPedidos) throw erroPedidos
  if (erroPropostas) throw erroPropostas
  if (erroProdutos) throw erroProdutos

  const produtosMap = {}
  ;(produtos ?? []).forEach((p) => { produtosMap[p.id] = p })

  let total = 0

  ;(pedidos ?? []).forEach((pedido) => {
    ;(pedido.itens ?? []).forEach((item) => {
      const produto = produtosMap[item.produto_id]
      if (!produto) return
      const cfg = CATEGORIAS_CO2[produto.categoria]
      if (!cfg) return
      const peso = produto.peso_kg ?? cfg.peso_medio_kg
      total += cfg.co2_por_kg * peso * item.quantidade
    })
  })

  ;(propostas ?? []).forEach((proposta) => {
    const produto = produtosMap[proposta.produto_id]
    if (!produto) return
    const cfg = CATEGORIAS_CO2[produto.categoria]
    if (!cfg) return
    const peso = produto.peso_kg ?? cfg.peso_medio_kg
    total += cfg.co2_por_kg * peso
  })

  return +total.toFixed(1)
}
