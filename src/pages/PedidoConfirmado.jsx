import { Link, Navigate, useLocation } from 'react-router-dom'
import { CheckCircle, Package, ArrowRight } from 'lucide-react'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function PedidoConfirmado() {
  const { state } = useLocation()

  // Acesso direto sem pedidos → volta ao início
  if (!state?.pedidos?.length) return <Navigate to="/" replace />

  const { pedidos } = state

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">

      {/* Ícone de sucesso */}
      <div className="flex flex-col items-center text-center mb-10">
        <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-6">
          <CheckCircle size={40} className="text-green-500" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 mb-2">
          Pedido{pedidos.length > 1 ? 's' : ''} confirmado{pedidos.length > 1 ? 's' : ''}!
        </h1>
        <p className="text-zinc-500 text-sm max-w-sm">
          Seu{pedidos.length > 1 ? 's' : ''} pedido{pedidos.length > 1 ? 's' : ''}{' '}
          {pedidos.length > 1 ? 'foram recebidos' : 'foi recebido'} e
          {pedidos.length > 1 ? ' serão' : ' será'} processado{pedidos.length > 1 ? 's' : ''} em breve.
        </p>
      </div>

      {/* Cards dos pedidos */}
      <div className="flex flex-col gap-4 mb-10">
        {pedidos.map((pedido) => (
          <div
            key={pedido.id}
            className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col gap-4"
          >
            {/* Cabeçalho */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide mb-1">
                  Número do pedido
                </p>
                <p className="font-mono text-sm font-bold text-zinc-900 bg-zinc-100
                               rounded-lg px-3 py-1.5 inline-block">
                  {pedido.id}
                </p>
              </div>
              <span className="shrink-0 px-3 py-1 rounded-full bg-green-100 text-green-700
                               text-xs font-semibold capitalize">
                {pedido.status}
              </span>
            </div>

            {/* Itens */}
            <div className="flex flex-col gap-2">
              {pedido.itens.map((item) => (
                <div key={item.produto_id} className="flex items-center justify-between text-sm">
                  <span className="text-zinc-600 flex items-center gap-2">
                    <Package size={13} className="text-zinc-400 shrink-0" />
                    <span className="line-clamp-1">{item.nome}</span>
                    <span className="text-zinc-400 shrink-0">× {item.quantidade}</span>
                  </span>
                  <span className="font-medium text-zinc-900 shrink-0 ml-4">
                    {brl.format(item.preco * item.quantidade)}
                  </span>
                </div>
              ))}
            </div>

            {/* Total do pedido */}
            <div className="border-t border-zinc-100 pt-3 flex justify-between items-center">
              <span className="text-sm font-semibold text-zinc-700">Total</span>
              <span className="font-bold text-orange-600 text-base">{brl.format(pedido.total)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* CTAs */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          to="/minha-conta"
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl
                     border border-zinc-300 text-zinc-700 hover:border-orange-400
                     hover:text-orange-600 text-sm font-medium transition-colors"
        >
          Ver meus pedidos
        </Link>
        <Link
          to="/"
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl
                     bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold
                     transition-colors shadow-md shadow-orange-200"
        >
          Continuar comprando
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  )
}
