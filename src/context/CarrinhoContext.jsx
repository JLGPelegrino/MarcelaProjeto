import { createContext, useContext, useState } from 'react'
import { getItem, setItem } from '../lib/storage'
import { buscarProduto } from '../lib/produtoService'

const CarrinhoContext = createContext(null)

export function CarrinhoProvider({ children }) {
  const [itens, setItens] = useState(() => getItem('carrinho') ?? [])

  async function adicionar(produto, quantidade = 1) {
    const produtoAtual = await buscarProduto(produto.id)
    const estoqueAtual = produtoAtual?.estoque ?? produto.estoque
    const existente = itens.find((i) => i.id === produto.id)
    const quantidadeDesejada = (existente?.quantidade ?? 0) + quantidade

    if (quantidadeDesejada > estoqueAtual) {
      return {
        ok: false,
        erro: `Quantidade máxima disponível: ${estoqueAtual} unidade${estoqueAtual === 1 ? '' : 's'}.`,
      }
    }

    setItens((prev) => {
      const idx = prev.findIndex((i) => i.id === produto.id)
      const novo =
        idx >= 0
          ? prev.map((i, n) => (n === idx ? { ...i, quantidade: quantidadeDesejada, estoque: estoqueAtual } : i))
          : [...prev, { ...produto, estoque: estoqueAtual, quantidade }]
      setItem('carrinho', novo)
      return novo
    })

    return { ok: true }
  }

  function remover(produtoId) {
    setItens((prev) => {
      const novo = prev.filter((i) => i.id !== produtoId)
      setItem('carrinho', novo)
      return novo
    })
  }

  function limpar() {
    setItem('carrinho', [])
    setItens([])
  }

  function setQuantidade(produtoId, qty) {
    if (qty < 1) return
    setItens((prev) => {
      const novo = prev.map((i) => (i.id === produtoId ? { ...i, quantidade: qty } : i))
      setItem('carrinho', novo)
      return novo
    })
  }

  const total = itens.reduce((acc, i) => acc + i.preco * i.quantidade, 0)
  const totalItens = itens.reduce((acc, i) => acc + i.quantidade, 0)

  return (
    <CarrinhoContext.Provider value={{ itens, adicionar, remover, setQuantidade, limpar, total, totalItens }}>
      {children}
    </CarrinhoContext.Provider>
  )
}

export function useCarrinho() {
  return useContext(CarrinhoContext)
}
