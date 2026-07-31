import { useState } from 'react'

export function useLocalStorage(chave, valorInicial) {
  const [valor, setValor] = useState(() => {
    try {
      const raw = localStorage.getItem(chave)
      return raw ? JSON.parse(raw) : valorInicial
    } catch {
      return valorInicial
    }
  })

  function salvar(novoValor) {
    const v = typeof novoValor === 'function' ? novoValor(valor) : novoValor
    localStorage.setItem(chave, JSON.stringify(v))
    setValor(v)
  }

  return [valor, salvar]
}
