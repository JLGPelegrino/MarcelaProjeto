import { useState, useMemo, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, Pencil, Eye, EyeOff, Trash2, ChevronRight,
  Star, Package, ShoppingBag, MapPin, AlertTriangle,
  ArrowLeftRight, Gift, Calendar, CheckCircle2, X, User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { listarProdutosPorVendedor, atualizarProduto, removerProduto } from '../lib/produtoService'
import { getPedidosPorVendedor, atualizarStatusPedido } from '../lib/pedidoService'
import { getMediaAvaliacaoUsuario, criarAvaliacao, getAvaliacaoPorPedido } from '../lib/avaliacaoService'
import {
  getPropostasPorVendedor, atualizarStatusProposta,
  aceitarProposta, agendarEncontro, confirmarConclusao,
} from '../lib/propostaService'
import { Carregando, ErroCarregar } from '../components/EstadoAssincrono'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const CONFIG_STATUS_PEDIDO = {
  pendente:   { label: 'Pendente',   cor: 'bg-amber-100 text-amber-700',   proximo: 'preparando', acao: 'Confirmar pedido' },
  preparando: { label: 'Preparando', cor: 'bg-blue-100 text-blue-700',     proximo: 'enviado',    acao: 'Marcar como enviado' },
  enviado:    { label: 'Enviado',    cor: 'bg-indigo-100 text-indigo-700', proximo: 'entregue',   acao: 'Confirmar entrega' },
  entregue:   { label: 'Entregue',   cor: 'bg-green-100 text-green-700',   proximo: null,         acao: null },
}

const CONFIG_TIPO_PROPOSTA = {
  troca:  { label: 'Troca',  cor: 'bg-violet-100 text-violet-700',  Icone: ArrowLeftRight },
  doacao: { label: 'Doação', cor: 'bg-emerald-100 text-emerald-700', Icone: Gift },
}

const CONFIG_STATUS_PROPOSTA = {
  pendente:  { label: 'Pendente',   cor: 'bg-amber-100 text-amber-700' },
  agendando: { label: 'Aceita — combine o encontro', cor: 'bg-blue-100 text-blue-700' },
  agendada:  { label: 'Encontro agendado', cor: 'bg-indigo-100 text-indigo-700' },
  concluida: { label: 'Concluída', cor: 'bg-green-100 text-green-700' },
  recusada:  { label: 'Recusada', cor: 'bg-zinc-100 text-zinc-500' },
}

function NotaAoLado({ userId }) {
  const [media, setMedia] = useState(null)

  useEffect(() => {
    let ativo = true
    getMediaAvaliacaoUsuario(userId).then((m) => { if (ativo) setMedia(m) }).catch(() => {})
    return () => { ativo = false }
  }, [userId])

  if (media == null) return <span className="text-xs text-zinc-400">Sem avaliações</span>
  return (
    <span className="flex items-center gap-0.5 text-xs font-medium text-zinc-600">
      <Star size={11} className="fill-amber-400 text-amber-400" />
      {media.toFixed(1)}
    </span>
  )
}

function SeletorEstrelasMini({ valor, onChange }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => {
        const ativo = i <= (hover || valor)
        return (
          <button
            key={i}
            type="button"
            onClick={() => onChange(i)}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(0)}
            className="cursor-pointer transition-transform active:scale-90"
          >
            <Star
              size={22}
              className={ativo
                ? 'fill-amber-400 text-amber-400'
                : 'fill-zinc-200 text-zinc-200 hover:fill-amber-200 hover:text-amber-200'}
            />
          </button>
        )
      })}
    </div>
  )
}

function StatCard({ label, valor, corValor, icone }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 flex items-start justify-between">
      <div>
        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">{label}</p>
        <p className={`text-3xl font-bold ${corValor}`}>{valor}</p>
      </div>
      <div className="w-10 h-10 bg-zinc-50 rounded-xl flex items-center justify-center shrink-0">
        {icone}
      </div>
    </div>
  )
}

function EstoqueBadge({ estoque }) {
  if (estoque === 0)
    return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-600">Esgotado</span>
  if (estoque <= 5)
    return (
      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700">
        <AlertTriangle size={10} />{estoque} un.
      </span>
    )
  return <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 text-zinc-600">{estoque} un.</span>
}

function EmptyState({ children }) {
  return (
    <div className="bg-zinc-50 border border-dashed border-zinc-300 rounded-2xl py-12 text-center">
      <p className="text-zinc-400 text-sm">{children}</p>
    </div>
  )
}

export default function VendedorPainel() {
  const { usuario } = useAuth()

  const [produtos, setProdutos] = useState([])
  const [pedidos, setPedidos] = useState([])
  const [propostas, setPropostas] = useState([])
  const [mediaVendedor, setMediaVendedor] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const [avaliacoesCompradorPorPedido, setAvaliacoesCompradorPorPedido] = useState({})
  const [formAvaliacaoAberto, setFormAvaliacaoAberto] = useState(null)
  const [ratingComprador, setRatingComprador] = useState({ estrelas: 0, comentario: '' })
  const [enviandoAvaliacao, setEnviandoAvaliacao] = useState(false)

  const [dataHoraPorProposta, setDataHoraPorProposta] = useState({})
  const [fotoAmpliada, setFotoAmpliada] = useState(null)

  const carregarDados = useCallback(async () => {
    setCarregando(true)
    setErro('')
    try {
      const [listaProdutos, listaPedidos, listaPropostas, media] = await Promise.all([
        listarProdutosPorVendedor(usuario.id),
        getPedidosPorVendedor(usuario.id),
        getPropostasPorVendedor(usuario.id),
        getMediaAvaliacaoUsuario(usuario.id),
      ])
      setProdutos(listaProdutos)
      setPedidos(listaPedidos)
      setPropostas(listaPropostas)
      setMediaVendedor(media)

      const avaliacoes = await Promise.all(
        listaPedidos.map((p) => getAvaliacaoPorPedido(p.id, 'vendedor_para_comprador'))
      )
      const mapa = {}
      listaPedidos.forEach((p, i) => { if (avaliacoes[i]) mapa[p.id] = avaliacoes[i] })
      setAvaliacoesCompradorPorPedido(mapa)
    } catch {
      setErro('Não foi possível carregar os dados do painel.')
    } finally {
      setCarregando(false)
    }
  }, [usuario.id])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  const produtosAtivos = useMemo(() => produtos.filter((p) => p.status === 'ativo').length, [produtos])
  const pedidosPendentes = useMemo(() => pedidos.filter((p) => p.status === 'pendente').length, [pedidos])
  const pedidosOrdenados = useMemo(
    () => [...pedidos].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [pedidos],
  )
  const propostasOrdenadas = useMemo(
    () => [...propostas].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [propostas],
  )

  async function toggleStatusProduto(produto) {
    const novoStatus = produto.status === 'ativo' ? 'pausado' : 'ativo'
    const atualizado = await atualizarProduto(produto.id, { status: novoStatus })
    setProdutos((prev) => prev.map((p) => (p.id === produto.id ? atualizado : p)))
  }

  async function handleExcluir(produtoId) {
    if (!window.confirm('Excluir este produto permanentemente?')) return
    await removerProduto(produtoId)
    setProdutos((prev) => prev.filter((p) => p.id !== produtoId))
  }

  async function handleAvancarStatus(pedido) {
    const proximo = CONFIG_STATUS_PEDIDO[pedido.status]?.proximo
    if (!proximo) return
    const atualizado = await atualizarStatusPedido(pedido.id, proximo)
    setPedidos((prev) => prev.map((p) => (p.id === pedido.id ? atualizado : p)))
  }

  async function handleAceitarProposta(id) {
    const atualizada = await aceitarProposta(id)
    setPropostas((prev) => prev.map((p) => (p.id === id ? atualizada : p)))
  }

  async function handleRecusarProposta(id) {
    const atualizada = await atualizarStatusProposta(id, 'recusada')
    setPropostas((prev) => prev.map((p) => (p.id === id ? atualizada : p)))
  }

  async function handleAgendar(id) {
    const dataHora = dataHoraPorProposta[id]
    if (!dataHora) return
    const atualizada = await agendarEncontro(id, dataHora)
    setPropostas((prev) => prev.map((p) => (p.id === id ? atualizada : p)))
  }

  async function handleConfirmarConclusaoVendedor(id) {
    const atualizada = await confirmarConclusao(id, 'vendedor')
    setPropostas((prev) => prev.map((p) => (p.id === id ? atualizada : p)))
  }

  function abrirFormAvaliacaoComprador(pedidoId) {
    setFormAvaliacaoAberto(pedidoId)
    setRatingComprador({ estrelas: 0, comentario: '' })
  }

  function fecharFormAvaliacaoComprador() {
    setFormAvaliacaoAberto(null)
    setRatingComprador({ estrelas: 0, comentario: '' })
  }

  async function enviarAvaliacaoComprador(pedido) {
    if (ratingComprador.estrelas === 0) return
    setEnviandoAvaliacao(true)
    try {
      const aval = await criarAvaliacao({
        pedido_id: pedido.id,
        avaliador_id: usuario.id,
        avaliado_id: pedido.consumidor_id,
        direcao: 'vendedor_para_comprador',
        estrelas: ratingComprador.estrelas,
        comentario: ratingComprador.comentario.trim(),
      })
      setAvaliacoesCompradorPorPedido((prev) => ({ ...prev, [pedido.id]: aval }))
      setFormAvaliacaoAberto(null)
    } finally {
      setEnviandoAvaliacao(false)
    }
  }

  if (carregando) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <Carregando texto="Carregando seu painel…" />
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      {/* Cabeçalho do vendedor */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900">{usuario.nome}</h1>
        <p className="text-sm text-zinc-500 flex items-center gap-1.5 mt-0.5">
          <MapPin size={13} className="shrink-0" />
          {usuario.campus}
        </p>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <StatCard
          label="Produtos ativos"
          valor={produtosAtivos}
          corValor="text-orange-600"
          icone={<Package size={20} className="text-orange-400" />}
        />
        <StatCard
          label="Pedidos pendentes"
          valor={pedidosPendentes}
          corValor="text-amber-600"
          icone={<ShoppingBag size={20} className="text-amber-400" />}
        />
        <StatCard
          label="Avaliação média"
          valor={mediaVendedor != null ? `${mediaVendedor.toFixed(1)} ★` : 'Sem avaliações'}
          corValor="text-blue-600"
          icone={<Star size={20} className="text-blue-400 fill-blue-400" />}
        />
      </div>

      {/* ── Produtos ── */}
      <section className="mb-12">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-bold text-zinc-900 text-lg">
            Meus Produtos
            <span className="ml-2 text-zinc-400 font-normal text-sm">({produtos.length})</span>
          </h2>
          <Link
            to="/vendedor/novo-produto"
            className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600
                       text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
          >
            <Plus size={15} />
            Novo produto
          </Link>
        </div>

        {produtos.length === 0 ? (
          <EmptyState>
            Você ainda não tem produtos cadastrados.{' '}
            <Link to="/vendedor/novo-produto" className="text-orange-500 hover:underline font-medium">
              Adicione o primeiro!
            </Link>
          </EmptyState>
        ) : (
          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
            <div className="hidden sm:grid grid-cols-[56px_1fr_120px_100px_90px_130px] gap-4
                            px-4 py-2.5 bg-zinc-50 border-b border-zinc-200
                            text-[11px] font-semibold text-zinc-400 uppercase tracking-wide">
              <span />
              <span>Produto</span>
              <span>Preço</span>
              <span>Estoque</span>
              <span>Status</span>
              <span className="text-right">Ações</span>
            </div>

            {produtos.map((produto, i) => (
              <div
                key={produto.id}
                className={`flex flex-col sm:grid sm:grid-cols-[56px_1fr_120px_100px_90px_130px]
                            sm:items-center gap-3 sm:gap-4 px-4 py-4
                            ${i !== produtos.length - 1 ? 'border-b border-zinc-100' : ''}`}
              >
                <div className="hidden sm:block w-14 h-14 rounded-xl overflow-hidden bg-zinc-100 shrink-0">
                  <img src={produto.fotos[0]} alt={produto.nome} className="w-full h-full object-cover" />
                </div>

                <div className="flex items-center gap-3 sm:contents">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-zinc-100 shrink-0 sm:hidden">
                    <img src={produto.fotos[0]} alt={produto.nome} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 sm:flex-none min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 line-clamp-1">{produto.nome}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="text-xs text-zinc-400 capitalize">{produto.categoria}</p>
                      {produto.modalidade === 'troca' && (
                        <span className="text-[10px] font-semibold text-violet-600 bg-violet-50 rounded-full px-1.5 py-0.5">Troca</span>
                      )}
                      {produto.modalidade === 'doacao' && (
                        <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 rounded-full px-1.5 py-0.5">Doação</span>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-sm font-bold text-orange-600 sm:block hidden">
                  {produto.preco != null ? brl.format(produto.preco) : 'Grátis'}
                </p>

                <div className="sm:block hidden">
                  <EstoqueBadge estoque={produto.estoque} />
                </div>

                <div className="sm:block hidden">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize
                    ${produto.status === 'ativo' ? 'bg-green-100 text-green-700' : 'bg-zinc-100 text-zinc-500'}`}>
                    {produto.status}
                  </span>
                </div>

                <div className="flex items-center justify-between sm:hidden gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-orange-600">
                      {produto.preco != null ? brl.format(produto.preco) : 'Grátis'}
                    </span>
                    <EstoqueBadge estoque={produto.estoque} />
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize
                      ${produto.status === 'ativo' ? 'bg-green-100 text-green-700' : 'bg-zinc-100 text-zinc-500'}`}>
                      {produto.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <AcoesProduto produto={produto} onToggle={toggleStatusProduto} onExcluir={handleExcluir} />
                  </div>
                </div>

                <div className="hidden sm:flex items-center justify-end gap-1">
                  <AcoesProduto produto={produto} onToggle={toggleStatusProduto} onExcluir={handleExcluir} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Propostas ── */}
      <section className="mb-12">
        <h2 className="font-bold text-zinc-900 text-lg mb-4">
          Propostas Recebidas
          <span className="ml-2 text-zinc-400 font-normal text-sm">({propostas.length})</span>
        </h2>

        {propostasOrdenadas.length === 0 ? (
          <EmptyState>Nenhuma proposta de troca ou doação recebida ainda.</EmptyState>
        ) : (
          <div className="flex flex-col gap-3">
            {propostasOrdenadas.map((proposta) => {
              const tipoCfg = CONFIG_TIPO_PROPOSTA[proposta.tipo]
              const statusCfg = CONFIG_STATUS_PROPOSTA[proposta.status] ?? CONFIG_STATUS_PROPOSTA.pendente
              const { Icone } = tipoCfg
              const data = new Date(proposta.created_at).toLocaleDateString('pt-BR', {
                day: '2-digit', month: 'short', year: 'numeric',
              })
              return (
                <div key={proposta.id} className="bg-white border border-zinc-200 rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${tipoCfg.cor}`}>
                        <Icone size={11} />
                        {tipoCfg.label}
                      </span>
                      <span className="font-semibold text-sm text-zinc-900 line-clamp-1">
                        {proposta.produto?.nome}
                      </span>
                    </div>
                    <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusCfg.cor}`}>
                      {statusCfg.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-xs text-zinc-400">
                      de{' '}
                      <Link to={`/usuario/${proposta.solicitante_id}`} className="font-medium text-zinc-600 hover:text-orange-600 transition-colors">
                        {proposta.solicitante?.nome}
                      </Link>
                      {' · '}{data}
                    </p>
                    <NotaAoLado userId={proposta.solicitante_id} />
                  </div>

                  {proposta.mensagem ? (
                    <p className="text-sm text-zinc-700 bg-zinc-50 rounded-xl px-3 py-2.5 leading-relaxed mb-3">
                      "{proposta.mensagem}"
                    </p>
                  ) : (
                    <p className="text-sm text-zinc-400 italic mb-3">Sem mensagem adicional.</p>
                  )}

                  {proposta.fotos_oferta?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {proposta.fotos_oferta.map((foto, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setFotoAmpliada(foto)}
                          className="w-16 h-16 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 cursor-pointer"
                        >
                          <img src={foto} alt="Oferta" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}

                  {proposta.status === 'pendente' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRecusarProposta(proposta.id)}
                        className="flex-1 py-2 rounded-xl border border-zinc-300 text-sm font-medium
                                   text-zinc-600 hover:border-zinc-400 hover:bg-zinc-50
                                   transition-colors cursor-pointer"
                      >
                        Recusar
                      </button>
                      <button
                        onClick={() => handleAceitarProposta(proposta.id)}
                        className={`flex-1 py-2 rounded-xl text-sm font-semibold text-white
                                    transition-colors cursor-pointer
                                    ${proposta.tipo === 'troca'
                                      ? 'bg-violet-600 hover:bg-violet-700'
                                      : 'bg-emerald-600 hover:bg-emerald-700'
                                    }`}
                      >
                        Aceitar
                      </button>
                    </div>
                  )}

                  {proposta.status === 'agendando' && (
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3.5">
                      {proposta.local_troca && (
                        <p className="text-xs text-blue-700 mb-2">
                          📍 Local combinado: <span className="font-medium">{proposta.local_troca}</span>
                        </p>
                      )}
                      <label className="block text-xs font-semibold text-blue-700 mb-1.5">
                        Sugira uma data e horário para o encontro
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="datetime-local"
                          value={dataHoraPorProposta[proposta.id] ?? ''}
                          onChange={(e) => setDataHoraPorProposta((prev) => ({ ...prev, [proposta.id]: e.target.value }))}
                          className="flex-1 rounded-lg border border-blue-200 px-3 py-2 text-sm bg-white
                                     focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        <button
                          onClick={() => handleAgendar(proposta.id)}
                          disabled={!dataHoraPorProposta[proposta.id]}
                          className="flex items-center justify-center gap-1.5 text-sm font-semibold text-white
                                     bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 rounded-lg
                                     transition-colors cursor-pointer shrink-0"
                        >
                          <Calendar size={14} />
                          Confirmar horário
                        </button>
                      </div>
                    </div>
                  )}

                  {(proposta.status === 'agendada' || proposta.status === 'concluida') && (
                    <div className={`rounded-xl p-3.5 ${proposta.status === 'concluida' ? 'bg-green-50 border border-green-100' : 'bg-indigo-50 border border-indigo-100'}`}>
                      {proposta.local_troca && (
                        <p className="text-xs text-zinc-600 mb-1">
                          📍 <span className="font-medium">{proposta.local_troca}</span>
                        </p>
                      )}
                      {proposta.data_encontro && (
                        <p className="flex items-center gap-1.5 text-xs text-zinc-600 mb-2">
                          <Calendar size={12} />
                          {new Date(proposta.data_encontro).toLocaleString('pt-BR', {
                            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
                          })}
                        </p>
                      )}
                      {proposta.status === 'concluida' ? (
                        <span className="flex items-center gap-1.5 text-sm font-medium text-green-700">
                          <CheckCircle2 size={15} /> Encontro concluído
                        </span>
                      ) : proposta.confirmacao_vendedor ? (
                        <span className="text-xs text-indigo-600 font-medium">
                          Aguardando confirmação de {proposta.solicitante?.nome}…
                        </span>
                      ) : (
                        <button
                          onClick={() => handleConfirmarConclusaoVendedor(proposta.id)}
                          className="flex items-center gap-1.5 text-sm font-semibold text-white
                                     bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg
                                     transition-colors cursor-pointer"
                        >
                          <CheckCircle2 size={15} />
                          Confirmar que recebi
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {fotoAmpliada && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          onClick={() => setFotoAmpliada(null)}
        >
          <button
            onClick={() => setFotoAmpliada(null)}
            className="absolute top-5 right-5 text-white/80 hover:text-white cursor-pointer"
          >
            <X size={28} />
          </button>
          <img
            src={fotoAmpliada}
            alt="Oferta ampliada"
            className="max-w-full max-h-full rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* ── Pedidos ── */}
      <section>
        <h2 className="font-bold text-zinc-900 text-lg mb-4">
          Pedidos Recebidos
          <span className="ml-2 text-zinc-400 font-normal text-sm">({pedidos.length})</span>
        </h2>

        {pedidosOrdenados.length === 0 ? (
          <EmptyState>Nenhum pedido recebido ainda.</EmptyState>
        ) : (
          <div className="flex flex-col gap-3">
            {pedidosOrdenados.map((pedido) => {
              const cfg = CONFIG_STATUS_PEDIDO[pedido.status] ?? CONFIG_STATUS_PEDIDO.pendente
              const jaAvaliouComprador = !!avaliacoesCompradorPorPedido[pedido.id]
              const podeAvaliarComprador = pedido.status === 'entregue' && !jaAvaliouComprador
              const formAvaliacaoAtivo = formAvaliacaoAberto === pedido.id
              const dataFormatada = new Date(pedido.created_at).toLocaleString('pt-BR', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit',
              })
              return (
                <div key={pedido.id} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                  <div className="flex items-center justify-between gap-4 px-5 py-3.5
                                  bg-zinc-50 border-b border-zinc-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <code className="text-[11px] font-mono text-zinc-500 truncate">
                        {pedido.id}
                      </code>
                      <span className="text-zinc-300 hidden sm:block">·</span>
                      <span className="text-xs text-zinc-400 hidden sm:block shrink-0">{dataFormatada}</span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${cfg.cor}`}>
                      {cfg.label}
                    </span>
                  </div>

                  <div className="px-5 pt-3 flex items-center gap-2">
                    <User size={13} className="text-zinc-400 shrink-0" />
                    <Link to={`/usuario/${pedido.consumidor_id}`} className="text-xs font-medium text-zinc-600 hover:text-orange-600 transition-colors">
                      {pedido.consumidor?.nome ?? 'Comprador desconhecido'}
                    </Link>
                    <NotaAoLado userId={pedido.consumidor_id} />
                  </div>

                  <div className="px-5 py-3 divide-y divide-zinc-100">
                    {pedido.itens.map((item) => (
                      <div key={item.produto_id} className="flex items-center justify-between py-2 gap-4">
                        <div className="flex items-center gap-2 min-w-0">
                          <Package size={13} className="text-zinc-300 shrink-0" />
                          <span className="text-sm text-zinc-700 line-clamp-1">{item.nome}</span>
                          <span className="text-xs text-zinc-400 shrink-0">× {item.quantidade}</span>
                        </div>
                        <span className="text-sm font-semibold text-zinc-900 shrink-0">
                          {brl.format(item.preco * item.quantidade)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="px-5 py-3.5 border-t border-zinc-100 flex flex-col sm:flex-row
                                  sm:items-center gap-3 justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-zinc-400 mt-0.5 sm:hidden">{dataFormatada}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 flex-wrap justify-end">
                      <div className="text-right">
                        <p className="text-[10px] text-zinc-400 uppercase tracking-wide">Total</p>
                        <p className="font-bold text-zinc-900">{brl.format(pedido.total)}</p>
                      </div>
                      {cfg.proximo && (
                        <button
                          onClick={() => handleAvancarStatus(pedido)}
                          className="flex items-center gap-1.5 text-sm font-medium
                                     text-orange-600 border border-orange-300 hover:bg-orange-50
                                     px-3 py-2 rounded-xl transition-colors cursor-pointer shrink-0"
                        >
                          {cfg.acao}
                          <ChevronRight size={14} />
                        </button>
                      )}
                      {!cfg.proximo && jaAvaliouComprador && (
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600
                                         bg-emerald-50 border border-emerald-100 rounded-full px-2.5 py-1">
                          <CheckCircle2 size={12} />
                          Comprador avaliado
                        </span>
                      )}
                      {podeAvaliarComprador && !formAvaliacaoAtivo && (
                        <button
                          onClick={() => abrirFormAvaliacaoComprador(pedido.id)}
                          className="text-xs font-medium text-orange-600 border border-orange-300
                                     hover:bg-orange-50 px-3 py-1.5 rounded-xl
                                     transition-colors cursor-pointer shrink-0"
                        >
                          Avaliar comprador
                        </button>
                      )}
                      {formAvaliacaoAtivo && (
                        <button
                          onClick={fecharFormAvaliacaoComprador}
                          className="text-xs text-zinc-400 hover:text-zinc-600 transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>
                      )}
                      {!cfg.proximo && !jaAvaliouComprador && !podeAvaliarComprador && (
                        <span className="text-sm text-green-600 font-medium">✓ Concluído</span>
                      )}
                    </div>
                  </div>

                  {formAvaliacaoAtivo && (
                    <div className="border-t border-zinc-100 px-5 py-5 bg-orange-50/40">
                      <p className="text-sm font-semibold text-zinc-800 mb-3">
                        Como foi comprar para {pedido.consumidor?.nome ?? 'este comprador'}? (ex: "Chegou no horário", "Não apareceu")
                      </p>
                      <div className="flex flex-col gap-3">
                        <SeletorEstrelasMini
                          valor={ratingComprador.estrelas}
                          onChange={(e) => setRatingComprador((r) => ({ ...r, estrelas: e }))}
                        />
                        {ratingComprador.estrelas > 0 && (
                          <>
                            <textarea
                              value={ratingComprador.comentario}
                              onChange={(e) => setRatingComprador((r) => ({ ...r, comentario: e.target.value }))}
                              placeholder="Deixe um comentário (opcional)…"
                              rows={2}
                              className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm
                                         focus:outline-none focus:ring-2 focus:ring-orange-400
                                         focus:border-transparent placeholder:text-zinc-400
                                         resize-none bg-white"
                            />
                            <div className="flex justify-end">
                              <button
                                onClick={() => enviarAvaliacaoComprador(pedido)}
                                disabled={enviandoAvaliacao}
                                className="text-sm font-semibold text-white bg-orange-500
                                           hover:bg-orange-600 disabled:opacity-60 px-5 py-2 rounded-xl
                                           transition-colors cursor-pointer"
                              >
                                {enviandoAvaliacao ? 'Enviando…' : 'Enviar avaliação'}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

function AcoesProduto({ produto, onToggle, onExcluir }) {
  return (
    <>
      <Link
        to={`/vendedor/novo-produto?id=${produto.id}`}
        title="Editar"
        className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-400
                   hover:text-orange-600 hover:bg-orange-50 transition-colors"
      >
        <Pencil size={14} />
      </Link>
      <button
        onClick={() => onToggle(produto)}
        title={produto.status === 'ativo' ? 'Pausar' : 'Ativar'}
        className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-400
                   hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
      >
        {produto.status === 'ativo' ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
      <button
        onClick={() => onExcluir(produto.id)}
        title="Excluir"
        className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-400
                   hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
      >
        <Trash2 size={14} />
      </button>
    </>
  )
}
