import { Link } from 'react-router-dom'
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react'
import { useCarrinho } from '../context/CarrinhoContext'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function ItemCarrinho({ item }) {
  const { remover, setQuantidade } = useCarrinho()

  return (
    <div className="flex gap-4 p-4 bg-white rounded-2xl border border-zinc-200">
      {/* Foto */}
      <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden bg-zinc-100">
        <img
          src={item.fotos[0]}
          alt={item.nome}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-orange-500 capitalize">
              {item.categoria}
            </span>
            <p className="text-sm font-semibold text-zinc-900 leading-snug line-clamp-2">
              {item.nome}
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">{brl.format(item.preco)} cada</p>
          </div>
          <button
            onClick={() => remover(item.id)}
            aria-label="Remover item"
            className="shrink-0 p-1.5 rounded-lg text-zinc-400 hover:text-red-500
                       hover:bg-red-50 transition-colors cursor-pointer"
          >
            <Trash2 size={15} />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 mt-auto">
          {/* Seletor de quantidade */}
          <div className="flex items-center border border-zinc-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setQuantidade(item.id, item.quantidade - 1)}
              disabled={item.quantidade <= 1}
              className="w-8 h-8 flex items-center justify-center text-zinc-500
                         hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed
                         transition-colors cursor-pointer"
            >
              <Minus size={13} />
            </button>
            <span className="w-8 text-center text-sm font-semibold text-zinc-900 select-none">
              {item.quantidade}
            </span>
            <button
              onClick={() => setQuantidade(item.id, item.quantidade + 1)}
              disabled={item.quantidade >= item.estoque}
              className="w-8 h-8 flex items-center justify-center text-zinc-500
                         hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed
                         transition-colors cursor-pointer"
            >
              <Plus size={13} />
            </button>
          </div>

          {/* Subtotal */}
          <p className="text-base font-bold text-orange-600">
            {brl.format(item.preco * item.quantidade)}
          </p>
        </div>
      </div>
    </div>
  )
}

export default function Carrinho() {
  const { itens, total, totalItens } = useCarrinho()

  if (itens.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 flex flex-col items-center text-center">
        <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mb-6">
          <ShoppingBag size={36} className="text-orange-300" />
        </div>
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Seu carrinho está vazio</h2>
        <p className="text-zinc-500 text-sm mb-8">
          Adicione produtos para continuar com sua compra.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600
                     text-white font-semibold text-sm px-6 py-3 rounded-2xl transition-colors"
        >
          Ver produtos
          <ArrowRight size={16} />
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-zinc-900 mb-1">Seu carrinho</h1>
      <p className="text-sm text-zinc-400 mb-8">
        {totalItens} {totalItens === 1 ? 'item' : 'itens'}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">

        {/* Lista de itens */}
        <div className="flex flex-col gap-3">
          {itens.map((item) => (
            <ItemCarrinho key={item.id} item={item} />
          ))}
        </div>

        {/* Resumo */}
        <div className="lg:sticky lg:top-24">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col gap-5">
            <h2 className="font-bold text-zinc-900 text-lg">Resumo</h2>

            <div className="flex flex-col gap-2 text-sm">
              {itens.map((item) => (
                <div key={item.id} className="flex justify-between gap-2 text-zinc-600">
                  <span className="truncate flex-1">{item.nome}</span>
                  <span className="shrink-0">
                    {item.quantidade}× {brl.format(item.preco)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-zinc-100 pt-4 flex justify-between items-baseline">
              <span className="font-semibold text-zinc-900">Total</span>
              <span className="text-xl font-bold text-orange-600">{brl.format(total)}</span>
            </div>

            <Link
              to="/checkout"
              className="flex items-center justify-center gap-2 w-full py-3.5
                         bg-orange-500 hover:bg-orange-600 text-white font-semibold
                         text-sm rounded-2xl transition-colors shadow-md shadow-orange-200"
            >
              Finalizar pedido
              <ArrowRight size={16} />
            </Link>

            <Link
              to="/"
              className="text-center text-sm text-zinc-400 hover:text-orange-600 transition-colors"
            >
              Continuar comprando
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
