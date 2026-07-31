import { createContext, useContext, useState } from 'react'
import { getItem, setItem } from '../lib/storage'

const CarrinhoContext = createContext(null)

export function CarrinhoProvider({ children }) {
  const [itens, setItens] = useState(() => getItem('carrinho') ?? [])

  function adicionar(produto, quantidade = 1) {
    setItens((prev) => {
      const idx = prev.findIndex((i) => i.id === produto.id)
      const novo =
        idx >= 0
          ? prev.map((i, n) => (n === idx ? { ...i, quantidade: i.quantidade + quantidade } : i))
          : [...prev, { ...produto, quantidade }]
      setItem('carrinho', novo)
      return novo
    })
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
