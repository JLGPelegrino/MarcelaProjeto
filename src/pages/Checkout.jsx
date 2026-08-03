import { useState, useMemo, useEffect, useCallback } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { QrCode, CreditCard, CheckCircle, User, MapPin } from 'lucide-react'
import { useCarrinho } from '../context/CarrinhoContext'
import { useAuth } from '../context/AuthContext'
import { buscarProfile } from '../lib/profileService'
import { processarCompra } from '../lib/pedidoService'
import { Carregando, ErroCarregar } from '../components/EstadoAssincrono'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const PAGAMENTOS = [
  { id: 'pix', Icon: QrCode, label: 'Pix', desc: 'Aprovação imediata' },
  { id: 'debito', Icon: CreditCard, label: 'Cartão de Débito', desc: 'Débito em conta' },
  { id: 'credito', Icon: CreditCard, label: 'Cartão de Crédito', desc: 'Até 10× sem juros' },
]

function SectionTitle({ numero, children }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="w-7 h-7 rounded-full bg-orange-500 text-white text-xs font-bold
                       flex items-center justify-center shrink-0">
        {numero}
      </span>
      <h2 className="font-bold text-zinc-900 text-base">{children}</h2>
    </div>
  )
}

export default function Checkout() {
  const { itens, total, limpar } = useCarrinho()
  const { usuario } = useAuth()
  const navigate = useNavigate()

  const [pagamento, setPagamento] = useState('pix')
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')

  const [vendedoresMap, setVendedoresMap] = useState({})
  const [carregandoVendedores, setCarregandoVendedores] = useState(true)
  const [erroVendedores, setErroVendedores] = useState('')

  const vendedorIds = useMemo(() => [...new Set(itens.map((i) => i.vendedor_id))], [itens])

  const carregarVendedores = useCallback(async () => {
    if (vendedorIds.length === 0) { setCarregandoVendedores(false); return }
    setCarregandoVendedores(true)
    setErroVendedores('')
    try {
      const perfis = await Promise.all(vendedorIds.map((id) => buscarProfile(id)))
      const mapa = {}
      perfis.forEach((p) => { if (p) mapa[p.id] = p })
      setVendedoresMap(mapa)
    } catch {
      setErroVendedores('Não foi possível carregar os dados dos vendedores.')
    } finally {
      setCarregandoVendedores(false)
    }
  }, [vendedorIds])

  useEffect(() => {
    carregarVendedores()
  }, [carregarVendedores])

  // Agrupa itens por vendedor
  const grupos = useMemo(() => {
    const map = {}
    itens.forEach((item) => {
      if (!map[item.vendedor_id]) {
        map[item.vendedor_id] = { vendedor: vendedoresMap[item.vendedor_id], itens: [] }
      }
      map[item.vendedor_id].itens.push(item)
    })
    return Object.values(map)
  }, [itens, vendedoresMap])

  // Redireciona se carrinho vazio
  if (itens.length === 0) return <Navigate to="/carrinho" replace />

  if (carregandoVendedores) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <Carregando texto="Carregando checkout…" />
      </div>
    )
  }

  if (erroVendedores) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <ErroCarregar mensagem={erroVendedores} onTentar={carregarVendedores} />
      </div>
    )
  }

  async function confirmarPedido(e) {
    e.preventDefault()
    setEnviando(true)
    setErroEnvio('')

    try {
      const pedidosCriados = await Promise.all(grupos.map(async ({ vendedor, itens: itensGrupo }) => {
        const totalGrupo = itensGrupo.reduce((acc, i) => acc + i.preco * i.quantidade, 0)
        const itensPedido = itensGrupo.map((i) => ({
          produto_id: i.id,
          nome: i.nome,
          preco: i.preco,
          quantidade: i.quantidade,
        }))

        const pedidoId = await processarCompra({
          consumidor_id: usuario.id,
          vendedor_id: vendedor.id,
          itens: itensPedido,
          total: totalGrupo,
        })

        return { id: pedidoId, itens: itensPedido, total: totalGrupo, status: 'pago' }
      }))

      limpar()
      navigate('/pedido-confirmado', { state: { pedidos: pedidosCriados } })
    } catch {
      setErroEnvio('Não foi possível confirmar o pedido. Tente novamente.')
      setEnviando(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-zinc-900 mb-8">Finalizar pedido</h1>

      <form onSubmit={confirmarPedido}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

          {/* ── Conteúdo principal ── */}
          <div className="lg:col-span-2 flex flex-col gap-6">

            {/* 1. Resumo por vendedor */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-6">
              <SectionTitle numero={1}>Resumo do pedido</SectionTitle>

              <div className="flex flex-col gap-4">
                {grupos.map(({ vendedor, itens: itensGrupo }) => {
                  const subtotalGrupo = itensGrupo.reduce(
                    (acc, i) => acc + i.preco * i.quantidade,
                    0,
                  )
                  return (
                    <div key={vendedor?.id} className="rounded-xl border border-zinc-100 overflow-hidden">
                      {/* Cabeçalho do vendedor */}
                      <div className="flex items-center gap-2.5 bg-zinc-50 px-4 py-3 border-b border-zinc-100">
                        <User size={14} className="text-orange-500 shrink-0" />
                        <span className="text-sm font-semibold text-zinc-800">
                          {vendedor?.nome ?? 'Vendedor desconhecido'}
                        </span>
                        {vendedor?.campus && (
                          <span className="flex items-center gap-1 text-xs text-zinc-400 ml-auto">
                            <MapPin size={11} />
                            {vendedor.campus}
                          </span>
                        )}
                      </div>

                      {/* Itens da loja */}
                      <div className="divide-y divide-zinc-100">
                        {itensGrupo.map((item) => (
                          <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                              <img
                                src={item.fotos[0]}
                                alt={item.nome}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <span className="flex-1 text-sm text-zinc-700 line-clamp-1">
                              {item.nome}
                            </span>
                            <span className="text-xs text-zinc-400 shrink-0">
                              {item.quantidade}×
                            </span>
                            <span className="text-sm font-semibold text-zinc-900 shrink-0 w-24 text-right">
                              {brl.format(item.preco * item.quantidade)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Subtotal da loja */}
                      <div className="flex justify-between items-center px-4 py-3 bg-zinc-50 border-t border-zinc-100">
                        <span className="text-xs text-zinc-500 font-medium">
                          Subtotal
                        </span>
                        <span className="text-sm font-bold text-zinc-900">
                          {brl.format(subtotalGrupo)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 2. Forma de pagamento */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-6">
              <SectionTitle numero={2}>Forma de pagamento</SectionTitle>

              <div className="flex flex-col gap-3">
                {PAGAMENTOS.map(({ id, Icon, label, desc }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPagamento(id)}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 text-left
                                transition-all cursor-pointer w-full
                                ${pagamento === id
                                  ? 'border-orange-500 bg-orange-50'
                                  : 'border-zinc-200 bg-white hover:border-orange-200'
                                }`}
                  >
                    <Icon
                      size={20}
                      className={pagamento === id ? 'text-orange-500' : 'text-zinc-400'}
                    />
                    <div className="flex-1">
                      <p className={`text-sm font-semibold ${pagamento === id ? 'text-orange-700' : 'text-zinc-800'}`}>
                        {label}
                      </p>
                      <p className="text-xs text-zinc-500">{desc}</p>
                    </div>
                    {pagamento === id && (
                      <CheckCircle size={18} className="text-orange-500 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Resumo lateral ── */}
          <div className="lg:sticky lg:top-24">
            <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col gap-5">
              <h2 className="font-bold text-zinc-900 text-lg">Total do pedido</h2>

              <div className="flex flex-col gap-2 text-sm text-zinc-600">
                <div className="flex justify-between">
                  <span>Produtos ({itens.length})</span>
                  <span>{brl.format(total)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Frete</span>
                  <span className="text-green-600 font-medium">Grátis</span>
                </div>
              </div>

              <div className="border-t border-zinc-100 pt-4 flex justify-between items-baseline">
                <span className="font-bold text-zinc-900">Total</span>
                <span className="text-2xl font-bold text-orange-600">{brl.format(total)}</span>
              </div>

              {erroEnvio && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  {erroEnvio}
                </p>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="w-full flex items-center justify-center gap-2 py-3.5
                           bg-orange-500 hover:bg-orange-600 disabled:opacity-60
                           text-white font-semibold text-sm rounded-2xl transition-colors
                           shadow-lg shadow-orange-200 cursor-pointer"
              >
                <CheckCircle size={18} />
                {enviando ? 'Processando…' : 'Confirmar pedido'}
              </button>

              <p className="text-center text-xs text-zinc-400">
                Seus dados são protegidos e não compartilhados.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
