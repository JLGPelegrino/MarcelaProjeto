import { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Star, MapPin, Minus, Plus, ShoppingCart, ArrowLeft,
  CheckCircle, X, ArrowLeftRight, Gift, User, ImagePlus,
} from 'lucide-react'
import { buscarProduto } from '../lib/produtoService'
import { buscarProfile } from '../lib/profileService'
import { useCarrinho } from '../context/CarrinhoContext'
import { useAuth } from '../context/AuthContext'
import { calcularCO2Produto } from '../lib/co2Service'
import { getMediaAvaliacaoUsuario } from '../lib/avaliacaoService'
import { criarProposta } from '../lib/propostaService'
import { uploadImagem } from '../lib/imagemService'
import { LOCAIS_TROCA } from '../lib/constantes'
import { Carregando, ErroCarregar } from '../components/EstadoAssincrono'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const MAX_FOTOS_OFERTA = 4

function Estrelas({ nota }) {
  if (nota == null) {
    return <span className="text-sm text-zinc-400">Sem avaliações ainda</span>
  }
  return (
    <div className="flex items-center gap-1">
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            size={14}
            className={
              i <= Math.round(nota)
                ? 'fill-amber-400 text-amber-400'
                : 'fill-zinc-200 text-zinc-200'
            }
          />
        ))}
      </div>
      <span className="text-sm font-medium text-zinc-700">{nota.toFixed(1)}</span>
    </div>
  )
}

export default function ProdutoDetalhe() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { adicionar } = useCarrinho()
  const { usuario } = useAuth()

  const [produto, setProduto] = useState(null)
  const [vendedor, setVendedor] = useState(null)
  const [mediaVendedor, setMediaVendedor] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const [fotoAtiva, setFotoAtiva] = useState(0)
  const [quantidade, setQuantidade] = useState(1)
  const [adicionado, setAdicionado] = useState(false)
  const [erroCarrinho, setErroCarrinho] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const [modalAberto, setModalAberto] = useState(null) // 'troca' | 'doacao' | null
  const [mensagemProposta, setMensagemProposta] = useState('')
  const [localTroca, setLocalTroca] = useState('')
  const [fotosOferta, setFotosOferta] = useState([])
  const [processandoFotos, setProcessandoFotos] = useState(false)
  const [propostaEnviada, setPropostaEnviada] = useState(false)
  const [erroProposta, setErroProposta] = useState('')
  const [enviandoProposta, setEnviandoProposta] = useState(false)

  const carregarDados = useCallback(async () => {
    setCarregando(true)
    setErro('')
    try {
      const p = await buscarProduto(id)
      setProduto(p)
      if (p) {
        const v = await buscarProfile(p.vendedor_id)
        setVendedor(v)
        if (v) {
          const media = await getMediaAvaliacaoUsuario(v.id)
          setMediaVendedor(media)
        }
      }
    } catch {
      setErro('Não foi possível carregar este produto.')
    } finally {
      setCarregando(false)
    }
  }, [id])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  if (carregando) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <Carregando texto="Carregando produto…" />
      </div>
    )
  }

  if (erro) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <ErroCarregar mensagem={erro} onTentar={carregarDados} />
      </div>
    )
  }

  if (!produto) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="text-5xl mb-4">📦</p>
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Produto não encontrado</h2>
        <p className="text-zinc-500 text-sm mb-6">Este produto não existe ou foi removido.</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-white
                     bg-orange-500 hover:bg-orange-600 px-5 py-2.5 rounded-xl transition-colors"
        >
          <ArrowLeft size={16} />
          Voltar ao início
        </Link>
      </div>
    )
  }

  const modalidade = produto.modalidade ?? 'venda'
  const estoqueBaixo = produto.estoque > 0 && produto.estoque <= 5
  const co2 = calcularCO2Produto(produto)

  async function handleAdicionar() {
    setAdicionando(true)
    setErroCarrinho('')
    const resultado = await adicionar(produto, quantidade)
    setAdicionando(false)

    if (!resultado.ok) {
      setErroCarrinho(resultado.erro)
      return
    }

    setAdicionado(true)
    setTimeout(() => setAdicionado(false), 2500)
  }

  const locaisDoVendedor = vendedor ? (LOCAIS_TROCA[vendedor.campus] ?? []) : []

  function abrirModal(tipo) {
    if (!usuario) { navigate('/login'); return }
    setModalAberto(tipo)
    setMensagemProposta('')
    setLocalTroca('')
    setFotosOferta([])
    setErroProposta('')
    setPropostaEnviada(false)
  }

  function fecharModal() {
    setModalAberto(null)
    setMensagemProposta('')
    setLocalTroca('')
    setFotosOferta([])
    setErroProposta('')
    setPropostaEnviada(false)
  }

  function removerFotoOferta(idx) {
    setFotosOferta((prev) => prev.filter((_, i) => i !== idx))
  }

  async function handleFotosOferta(e) {
    const arquivos = Array.from(e.target.files)
    e.target.value = ''
    if (!arquivos.length) return

    const vagas = MAX_FOTOS_OFERTA - fotosOferta.length
    const selecionados = arquivos.slice(0, vagas)

    setProcessandoFotos(true)
    try {
      const urls = await Promise.all(selecionados.map((f) => uploadImagem(f, 'ofertas')))
      setFotosOferta((prev) => [...prev, ...urls])
    } catch {
      setErroProposta('Não foi possível enviar as fotos. Tente novamente.')
    } finally {
      setProcessandoFotos(false)
    }
  }

  async function enviarProposta() {
    setEnviandoProposta(true)
    setErroProposta('')
    try {
      await criarProposta({
        produto_id: produto.id,
        vendedor_id: produto.vendedor_id,
        solicitante_id: usuario.id,
        tipo: modalAberto,
        mensagem: mensagemProposta.trim(),
        local_troca: localTroca || null,
        fotos_oferta: modalAberto === 'troca' ? fotosOferta : [],
      })
      setPropostaEnviada(true)
      setTimeout(fecharModal, 2200)
    } catch {
      setErroProposta('Não foi possível enviar a proposta. Tente novamente.')
    } finally {
      setEnviandoProposta(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      {/* Voltar */}
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-orange-600
                   transition-colors mb-6 group"
      >
        <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
        Voltar aos produtos
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">

        {/* ── Galeria ── */}
        <div>
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200">
            <img
              src={produto.fotos[fotoAtiva]}
              alt={produto.nome}
              className="w-full h-full object-cover"
            />
          </div>
          {produto.fotos.length > 1 && (
            <div className="flex gap-3 mt-3">
              {produto.fotos.map((foto, i) => (
                <button
                  key={i}
                  onClick={() => setFotoAtiva(i)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-colors cursor-pointer
                              ${i === fotoAtiva
                                ? 'border-orange-500 shadow-sm shadow-orange-200'
                                : 'border-zinc-200 hover:border-orange-300'
                              }`}
                >
                  <img src={foto} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Informações ── */}
        <div className="flex flex-col gap-6">

          {/* Badges de categoria + modalidade + nome */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider
                               text-orange-500 bg-orange-50 rounded-full px-3 py-1 capitalize">
                {produto.categoria}
              </span>
              {modalidade === 'troca' && (
                <span className="text-xs font-semibold uppercase tracking-wider
                                 text-violet-600 bg-violet-50 border border-violet-100
                                 rounded-full px-3 py-1">
                  Troca
                </span>
              )}
              {modalidade === 'doacao' && (
                <span className="text-xs font-semibold uppercase tracking-wider
                                 text-emerald-600 bg-emerald-50 border border-emerald-100
                                 rounded-full px-3 py-1">
                  Doação
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 leading-tight">
              {produto.nome}
            </h1>
          </div>

          {/* Preço / Grátis */}
          <div>
            {modalidade === 'doacao' ? (
              <p className="text-3xl font-bold text-emerald-600">Grátis</p>
            ) : (
              <>
                <p className="text-3xl font-bold text-orange-600">
                  {brl.format(produto.preco ?? 0)}
                </p>
                {modalidade === 'venda' && (
                  <p className="text-sm text-zinc-400 mt-0.5">
                    ou 10× de {brl.format((produto.preco ?? 0) / 10)} sem juros
                  </p>
                )}
              </>
            )}
            <span className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold
                             text-emerald-700 bg-emerald-50 border border-emerald-200
                             rounded-full px-3 py-1">
              🌱 Economiza ~{co2} kg de CO₂
            </span>
          </div>

          {/* Local de entrega (venda e doação) */}
          {modalidade !== 'troca' && produto.local_entrega && (
            <p className="flex items-center gap-1.5 text-sm text-zinc-600 bg-zinc-50
                          border border-zinc-200 rounded-xl px-4 py-2.5">
              <MapPin size={14} className="text-zinc-400 shrink-0" />
              Entrega: {produto.local_entrega}
            </p>
          )}

          {/* Aceita troca por (só troca) */}
          {modalidade === 'troca' && produto.aceita_troca_por && (
            <div className="bg-violet-50 border border-violet-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-violet-600 uppercase tracking-wide mb-1">
                O vendedor aceita em troca:
              </p>
              <p className="text-sm text-violet-900 leading-relaxed">
                {produto.aceita_troca_por}
              </p>
            </div>
          )}

          {/* Descrição */}
          <p className="text-zinc-600 text-sm leading-relaxed">{produto.descricao}</p>

          {/* Estoque (só venda) */}
          {modalidade === 'venda' && (
            <div>
              {produto.estoque === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600
                                 bg-red-50 border border-red-100 rounded-lg px-3 py-1.5">
                  Produto esgotado
                </span>
              ) : estoqueBaixo ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700
                                 bg-amber-50 border border-amber-100 rounded-lg px-3 py-1.5">
                  Últimas {produto.estoque} unidades!
                </span>
              ) : (
                <span className="text-sm text-zinc-500">
                  {produto.estoque} unidades em estoque
                </span>
              )}
            </div>
          )}

          {/* ── Bloco de ação ── */}
          {modalidade === 'venda' && produto.estoque > 0 && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-zinc-700">Quantidade</span>
                <div className="flex items-center border border-zinc-300 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
                    disabled={quantidade <= 1}
                    className="w-10 h-10 flex items-center justify-center text-zinc-500
                               hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed
                               transition-colors cursor-pointer"
                  >
                    <Minus size={15} />
                  </button>
                  <span className="w-12 text-center font-semibold text-zinc-900 text-sm select-none">
                    {quantidade}
                  </span>
                  <button
                    onClick={() => setQuantidade((q) => Math.min(produto.estoque, q + 1))}
                    disabled={quantidade >= produto.estoque}
                    className="w-10 h-10 flex items-center justify-center text-zinc-500
                               hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed
                               transition-colors cursor-pointer"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>

              <button
                onClick={handleAdicionar}
                disabled={adicionando}
                className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl
                            font-semibold text-sm transition-all duration-200 cursor-pointer
                            disabled:opacity-60
                            ${adicionado
                              ? 'bg-green-500 text-white'
                              : 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-200'
                            }`}
              >
                {adicionado
                  ? <><CheckCircle size={18} /> Adicionado ao carrinho!</>
                  : <><ShoppingCart size={18} /> {adicionando ? 'Verificando estoque…' : 'Adicionar ao carrinho'}</>
                }
              </button>

              {erroCarrinho && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">
                  {erroCarrinho}
                </p>
              )}
            </div>
          )}

          {modalidade === 'troca' && (
            <div className="flex flex-col gap-3">
              <button
                onClick={() => abrirModal('troca')}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl
                           font-semibold text-sm bg-violet-600 hover:bg-violet-700
                           text-white shadow-lg shadow-violet-200 transition-colors cursor-pointer"
              >
                <ArrowLeftRight size={18} />
                Propor troca
              </button>
              {locaisDoVendedor.length > 0 && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3">
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1.5">
                    📍 Troca presencial em:
                  </p>
                  <ul className="space-y-0.5">
                    {locaisDoVendedor.map((local) => (
                      <li key={local} className="text-sm text-zinc-700">
                        {local}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {modalidade === 'doacao' && (
            <button
              onClick={() => abrirModal('doacao')}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl
                         font-semibold text-sm bg-emerald-600 hover:bg-emerald-700
                         text-white shadow-lg shadow-emerald-200 transition-colors cursor-pointer"
            >
              <Gift size={18} />
              Solicitar doação
            </button>
          )}

          {/* Card do vendedor */}
          {vendedor && (
            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-5">
              <p className="text-xs font-semibold text-orange-700 uppercase tracking-wide mb-3">
                Vendido por
              </p>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
                  <User size={22} className="text-orange-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <Link to={`/usuario/${vendedor.id}`} className="font-bold text-zinc-900 text-sm hover:text-orange-600 transition-colors">
                    {vendedor.nome}
                  </Link>
                  <p className="text-xs text-zinc-500 mb-2">{vendedor.campus}</p>
                  <Estrelas nota={mediaVendedor} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Modal de proposta ── */}
      {modalAberto && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={fecharModal}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header do modal */}
            <div className="flex items-start justify-between gap-4 mb-1">
              <div>
                <h3 className="font-bold text-zinc-900 text-lg">
                  {modalAberto === 'troca' ? 'Propor troca' : 'Solicitar doação'}
                </h3>
                <p className="text-sm text-zinc-500 mt-0.5">
                  {produto.nome}
                </p>
              </div>
              <button
                onClick={fecharModal}
                className="text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer mt-0.5"
              >
                <X size={20} />
              </button>
            </div>

            {propostaEnviada ? (
              <div className="flex flex-col items-center py-6 gap-3 text-center">
                <CheckCircle size={40} className={
                  modalAberto === 'troca' ? 'text-violet-500' : 'text-emerald-500'
                } />
                <p className="font-semibold text-zinc-900">Proposta enviada!</p>
                <p className="text-sm text-zinc-500">
                  {vendedor?.nome ?? 'O vendedor'} receberá a sua solicitação.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4 mt-4">
                {modalAberto === 'troca' && locaisDoVendedor.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                      Local de encontro <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={localTroca}
                      onChange={(e) => setLocalTroca(e.target.value)}
                      required
                      className="w-full rounded-xl border border-zinc-300 px-4 py-2.5 text-sm
                                 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent
                                 bg-white text-zinc-700 cursor-pointer"
                    >
                      <option value="">Selecione um local…</option>
                      {locaisDoVendedor.map((local) => (
                        <option key={local} value={local}>{local}</option>
                      ))}
                    </select>
                  </div>
                )}

                <textarea
                  value={mensagemProposta}
                  onChange={(e) => setMensagemProposta(e.target.value)}
                  placeholder={
                    modalAberto === 'troca'
                      ? 'O que você oferece em troca?'
                      : 'Por que você gostaria de receber este item? (opcional)'
                  }
                  rows={4}
                  autoFocus
                  className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm
                             focus:outline-none focus:ring-2 focus:border-transparent
                             placeholder:text-zinc-400 resize-none
                             focus:ring-violet-400"
                />

                {modalAberto === 'troca' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                      Fotos do que você oferece (opcional)
                    </label>

                    {fotosOferta.length > 0 && (
                      <div className="grid grid-cols-4 gap-2 mb-2">
                        {fotosOferta.map((src, idx) => (
                          <div
                            key={idx}
                            className="relative aspect-square rounded-lg overflow-hidden bg-zinc-100
                                       border border-zinc-200 group"
                          >
                            <img src={src} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removerFotoOferta(idx)}
                              className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60
                                         text-white flex items-center justify-center
                                         opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {fotosOferta.length < MAX_FOTOS_OFERTA && (
                      <label
                        className="flex items-center justify-center gap-2 border-2 border-dashed
                                   border-zinc-300 hover:border-violet-400 hover:bg-violet-50
                                   rounded-xl py-3 cursor-pointer transition-colors group"
                      >
                        {processandoFotos ? (
                          <>
                            <div className="w-4 h-4 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
                            <span className="text-xs text-zinc-500">Enviando…</span>
                          </>
                        ) : (
                          <>
                            <ImagePlus size={16} className="text-zinc-400 group-hover:text-violet-500 transition-colors" />
                            <span className="text-xs font-medium text-zinc-500 group-hover:text-violet-600 transition-colors">
                              Adicionar fotos
                            </span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFotosOferta}
                          disabled={processandoFotos}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                )}

                {erroProposta && (
                  <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                    {erroProposta}
                  </p>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={fecharModal}
                    className="flex-1 py-2.5 rounded-xl border border-zinc-300 text-sm
                               font-medium text-zinc-600 hover:border-zinc-400
                               transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={enviarProposta}
                    disabled={
                      enviandoProposta ||
                      processandoFotos ||
                      (modalAberto === 'troca' && !mensagemProposta.trim()) ||
                      (modalAberto === 'troca' && locaisDoVendedor.length > 0 && !localTroca)
                    }
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold text-white
                                disabled:opacity-50 transition-colors cursor-pointer
                                ${modalAberto === 'troca'
                                  ? 'bg-violet-600 hover:bg-violet-700'
                                  : 'bg-emerald-600 hover:bg-emerald-700'
                                }`}
                  >
                    {enviandoProposta ? 'Enviando…' : 'Enviar proposta'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
