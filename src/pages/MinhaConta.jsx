import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  User, Package, Star, ShoppingBag,
  CheckCircle, MapPin, ChevronRight, Store, Sparkles,
  ArrowLeftRight, Gift, Calendar, CheckCircle2, X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getPedidosPorUsuario } from '../lib/pedidoService'
import { criarAvaliacao, getAvaliacaoPorPedido } from '../lib/avaliacaoService'
import { getPropostasPorSolicitante, confirmarConclusao } from '../lib/propostaService'
import { getItem } from '../lib/storage'
import { Carregando, ErroCarregar } from '../components/EstadoAssincrono'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const CONFIG_STATUS = {
  pendente:   { label: 'Pendente',   cor: 'bg-amber-100 text-amber-700' },
  preparando: { label: 'Preparando', cor: 'bg-blue-100 text-blue-700' },
  enviado:    { label: 'Enviado',    cor: 'bg-indigo-100 text-indigo-700' },
  entregue:   { label: 'Entregue',   cor: 'bg-emerald-100 text-emerald-700' },
}

const CONFIG_TIPO_PROPOSTA = {
  troca:  { label: 'Troca',  cor: 'bg-violet-100 text-violet-700',  Icone: ArrowLeftRight },
  doacao: { label: 'Doação', cor: 'bg-emerald-100 text-emerald-700', Icone: Gift },
}

const CONFIG_STATUS_PROPOSTA = {
  pendente:  { label: 'Pendente',   cor: 'bg-amber-100 text-amber-700' },
  agendando: { label: 'Aguardando data', cor: 'bg-blue-100 text-blue-700' },
  agendada:  { label: 'Encontro agendado', cor: 'bg-indigo-100 text-indigo-700' },
  concluida: { label: 'Concluída', cor: 'bg-green-100 text-green-700' },
  recusada:  { label: 'Recusada', cor: 'bg-zinc-100 text-zinc-500' },
}

const FORM_VENDEDOR_INICIAL = { ra: '', curso: '', ano_ingresso: '', vinculo: 'aluno', ano_formatura: '' }

function SeletorEstrelas({ valor, onChange }) {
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
              size={26}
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

const inputClass =
  'w-full rounded-xl border border-zinc-300 px-4 py-2.5 text-sm bg-white ' +
  'focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent ' +
  'placeholder:text-zinc-400 transition-colors'

export default function MinhaConta() {
  const { usuario, virarVendedor } = useAuth()
  const campus = getItem('campusSelecionado')

  const [pedidos, setPedidos] = useState([])
  const [propostas, setPropostas] = useState([])
  const [avaliacoesPorPedido, setAvaliacoesPorPedido] = useState({})
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const [formularioAberto, setFormularioAberto] = useState(null)
  const [rating, setRating] = useState({ estrelas: 0, comentario: '' })
  const [enviandoAvaliacao, setEnviandoAvaliacao] = useState(false)

  const [modalVendedorAberto, setModalVendedorAberto] = useState(false)
  const [formVendedor, setFormVendedor] = useState(FORM_VENDEDOR_INICIAL)
  const [errosVendedor, setErrosVendedor] = useState({})
  const [enviandoVendedor, setEnviandoVendedor] = useState(false)

  const carregarDados = useCallback(async () => {
    setCarregando(true)
    setErro('')
    try {
      const [listaPedidos, listaPropostas] = await Promise.all([
        getPedidosPorUsuario(usuario.id),
        getPropostasPorSolicitante(usuario.id),
      ])
      const pedidosOrdenados = [...listaPedidos].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      const propostasOrdenadas = [...listaPropostas].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      setPedidos(pedidosOrdenados)
      setPropostas(propostasOrdenadas)

      const avaliacoes = await Promise.all(
        pedidosOrdenados.map((p) => getAvaliacaoPorPedido(p.id, 'comprador_para_vendedor'))
      )
      const mapa = {}
      pedidosOrdenados.forEach((p, i) => { if (avaliacoes[i]) mapa[p.id] = avaliacoes[i] })
      setAvaliacoesPorPedido(mapa)
    } catch {
      setErro('Não foi possível carregar sua conta.')
    } finally {
      setCarregando(false)
    }
  }, [usuario.id])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  function abrirFormulario(pedidoId) {
    setFormularioAberto(pedidoId)
    setRating({ estrelas: 0, comentario: '' })
  }

  function fecharFormulario() {
    setFormularioAberto(null)
    setRating({ estrelas: 0, comentario: '' })
  }

  async function enviarAvaliacao(pedido) {
    if (rating.estrelas === 0) return
    setEnviandoAvaliacao(true)
    try {
      const aval = await criarAvaliacao({
        pedido_id: pedido.id,
        avaliador_id: usuario.id,
        avaliado_id: pedido.vendedor_id,
        direcao: 'comprador_para_vendedor',
        estrelas: rating.estrelas,
        comentario: rating.comentario.trim(),
      })
      setAvaliacoesPorPedido((prev) => ({ ...prev, [pedido.id]: aval }))
      setFormularioAberto(null)
    } finally {
      setEnviandoAvaliacao(false)
    }
  }

  async function handleConfirmarRecebimento(id) {
    const atualizada = await confirmarConclusao(id, 'solicitante')
    setPropostas((prev) => prev.map((p) => (p.id === id ? atualizada : p)))
  }

  function abrirModalVendedor() {
    setFormVendedor(FORM_VENDEDOR_INICIAL)
    setErrosVendedor({})
    setModalVendedorAberto(true)
  }

  function fecharModalVendedor() {
    setModalVendedorAberto(false)
  }

  function setCampoVendedor(campo, valor) {
    setFormVendedor((prev) => ({ ...prev, [campo]: valor }))
    if (errosVendedor[campo]) setErrosVendedor((prev) => ({ ...prev, [campo]: '' }))
  }

  function validarFormVendedor() {
    const e = {}
    if (!formVendedor.ra.trim()) e.ra = 'RA é obrigatório.'
    if (!formVendedor.curso.trim()) e.curso = 'Curso é obrigatório.'
    if (!formVendedor.ano_ingresso) e.ano_ingresso = 'Ano de ingresso é obrigatório.'
    if (formVendedor.vinculo === 'ex-aluno') {
      if (!formVendedor.ano_formatura) {
        e.ano_formatura = 'Ano de formatura é obrigatório.'
      } else {
        const anoAtual = new Date().getFullYear()
        if (anoAtual - Number(formVendedor.ano_formatura) > 1) {
          e.ano_formatura = 'Ex-alunos podem vender por até 1 ano após a formatura.'
        }
      }
    }
    return e
  }

  async function handleConfirmarVendedor(e) {
    e.preventDefault()
    const novosErros = validarFormVendedor()
    if (Object.keys(novosErros).length > 0) {
      setErrosVendedor(novosErros)
      return
    }

    setEnviandoVendedor(true)
    try {
      await virarVendedor({
        ra: formVendedor.ra.trim(),
        curso: formVendedor.curso.trim(),
        ano_ingresso: Number(formVendedor.ano_ingresso),
        vinculo: formVendedor.vinculo,
        ano_formatura: formVendedor.vinculo === 'ex-aluno' ? Number(formVendedor.ano_formatura) : null,
      })
      setModalVendedorAberto(false)
    } catch {
      setErrosVendedor({ geral: 'Não foi possível concluir o cadastro de vendedor. Tente novamente.' })
    } finally {
      setEnviandoVendedor(false)
    }
  }

  if (carregando) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24">
        <Carregando texto="Carregando sua conta…" />
      </div>
    )
  }

  if (erro) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24">
        <ErroCarregar mensagem={erro} onTentar={carregarDados} />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">

      {/* ── Cabeçalho do perfil ── */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 mb-8
                      flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center
                        justify-center shrink-0">
          <User size={36} className="text-orange-500" />
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1.5">
            <h1 className="text-xl font-bold text-zinc-900 leading-tight">{usuario.nome}</h1>
            <span className={`self-center sm:self-auto inline-flex items-center px-2.5 py-0.5
                              rounded-full text-xs font-semibold
                              ${usuario.papel === 'vendedor'
                                ? 'bg-orange-100 text-orange-700'
                                : 'bg-zinc-100 text-zinc-600'
                              }`}>
              {usuario.papel === 'vendedor' ? 'Vendedor' : 'Consumidor'}
            </span>
          </div>
          <p className="text-sm text-zinc-500">{usuario.email}</p>
          {campus && (
            <p className="flex items-center justify-center sm:justify-start gap-1.5
                          text-xs text-zinc-400 mt-1.5">
              <MapPin size={12} className="shrink-0" />
              {campus}
            </p>
          )}
        </div>
      </div>

      {/* ── Link rápido do vendedor ── */}
      {usuario.papel === 'vendedor' ? (
        <Link
          to="/vendedor/painel"
          className="flex items-center gap-4 bg-orange-500 hover:bg-orange-600
                     text-white rounded-2xl px-6 py-4 mb-8 transition-colors group"
        >
          <Store size={22} className="shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-base">Ir para meu painel</p>
            <p className="text-orange-100 text-sm">Gerenciar produtos e pedidos recebidos</p>
          </div>
          <ChevronRight
            size={20}
            className="shrink-0 group-hover:translate-x-0.5 transition-transform"
          />
        </Link>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white border-2
                        border-dashed border-orange-300 rounded-2xl px-6 py-5 mb-8">
          <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
            <Sparkles size={22} className="text-orange-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-base text-zinc-900">Quero vender na Mercatu</p>
            <p className="text-zinc-500 text-sm">
              Anuncie produtos para venda, troca ou doação para a comunidade UFSCar. Sem aprovação, é imediato.
            </p>
          </div>
          <button
            onClick={abrirModalVendedor}
            className="shrink-0 bg-orange-500 hover:bg-orange-600 text-white font-semibold
                       text-sm px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            Tornar-se vendedor
          </button>
        </div>
      )}

      {/* ── Meus Pedidos ── */}
      <section>
        <h2 className="font-bold text-zinc-900 text-lg mb-4">
          Meus Pedidos
          {pedidos.length > 0 && (
            <span className="ml-2 font-normal text-sm text-zinc-400">({pedidos.length})</span>
          )}
        </h2>

        {pedidos.length === 0 ? (
          <div className="bg-zinc-50 border border-dashed border-zinc-300 rounded-2xl
                          py-16 flex flex-col items-center text-center">
            <ShoppingBag size={40} className="text-zinc-300 mb-3" />
            <p className="text-zinc-600 font-semibold">Nenhum pedido ainda</p>
            <p className="text-zinc-400 text-sm mt-1">
              Seus pedidos aparecem aqui após a compra
            </p>
            <Link
              to="/"
              className="mt-5 text-sm text-orange-500 hover:text-orange-600 font-medium"
            >
              Explorar produtos →
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {pedidos.map((pedido) => {
              const cfg = CONFIG_STATUS[pedido.status] ?? CONFIG_STATUS.pendente
              const jaAvaliado = !!avaliacoesPorPedido[pedido.id]
              const podeAvaliar = pedido.status === 'entregue' && !jaAvaliado
              const formAberto = formularioAberto === pedido.id
              const data = new Date(pedido.created_at).toLocaleDateString('pt-BR', {
                day: '2-digit', month: 'short', year: 'numeric',
              })

              return (
                <div
                  key={pedido.id}
                  className="bg-white border border-zinc-200 rounded-2xl overflow-hidden"
                >
                  {/* Cabeçalho do pedido */}
                  <div className="flex items-center justify-between gap-4 px-5 py-3
                                  bg-zinc-50 border-b border-zinc-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <code className="text-[11px] font-mono text-zinc-500 truncate">
                        {pedido.id}
                      </code>
                      <span className="text-zinc-300 hidden sm:block">·</span>
                      <span className="text-xs text-zinc-400 hidden sm:block shrink-0">
                        {data}
                      </span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${cfg.cor}`}>
                      {cfg.label}
                    </span>
                  </div>

                  {/* Itens */}
                  <div className="px-5 py-2 divide-y divide-zinc-100">
                    {pedido.itens.map((item) => (
                      <div
                        key={item.produto_id}
                        className="flex items-center justify-between py-2.5 gap-4"
                      >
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

                  {/* Rodapé */}
                  <div className="px-5 py-3.5 border-t border-zinc-100
                                  flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <User size={13} className="text-zinc-400 shrink-0" />
                      <Link
                        to={`/usuario/${pedido.vendedor_id}`}
                        className="text-xs font-medium text-zinc-600 hover:text-orange-600 truncate transition-colors"
                      >
                        {pedido.vendedor?.nome ?? 'Vendedor desconhecido'}
                      </Link>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] text-zinc-400 uppercase tracking-wide">Total</p>
                        <p className="font-bold text-zinc-900">{brl.format(pedido.total)}</p>
                      </div>

                      {jaAvaliado && (
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600
                                         bg-emerald-50 border border-emerald-100 rounded-full px-2.5 py-1">
                          <CheckCircle size={12} />
                          Avaliado
                        </span>
                      )}

                      {podeAvaliar && !formAberto && (
                        <button
                          onClick={() => abrirFormulario(pedido.id)}
                          className="text-xs font-medium text-orange-600 border border-orange-300
                                     hover:bg-orange-50 px-3 py-1.5 rounded-xl
                                     transition-colors cursor-pointer shrink-0"
                        >
                          Avaliar vendedor
                        </button>
                      )}

                      {formAberto && (
                        <button
                          onClick={fecharFormulario}
                          className="text-xs text-zinc-400 hover:text-zinc-600
                                     transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Formulário de avaliação inline */}
                  {formAberto && (
                    <div className="border-t border-zinc-100 px-5 py-5 bg-orange-50/40">
                      <p className="text-sm font-semibold text-zinc-800 mb-3">
                        Como foi sua experiência com {pedido.vendedor?.nome ?? 'o vendedor'}?
                      </p>
                      <div className="flex flex-col gap-3">
                        <SeletorEstrelas
                          valor={rating.estrelas}
                          onChange={(e) => setRating((r) => ({ ...r, estrelas: e }))}
                        />

                        {rating.estrelas > 0 && (
                          <>
                            <textarea
                              value={rating.comentario}
                              onChange={(e) => setRating((r) => ({ ...r, comentario: e.target.value }))}
                              placeholder="Deixe um comentário (opcional)…"
                              rows={2}
                              className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm
                                         focus:outline-none focus:ring-2 focus:ring-orange-400
                                         focus:border-transparent placeholder:text-zinc-400
                                         resize-none bg-white"
                            />
                            <div className="flex justify-end">
                              <button
                                onClick={() => enviarAvaliacao(pedido)}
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

      {/* ── Minhas propostas (trocas e doações) ── */}
      <section className="mt-12">
        <h2 className="font-bold text-zinc-900 text-lg mb-4">
          Minhas propostas
          {propostas.length > 0 && (
            <span className="ml-2 font-normal text-sm text-zinc-400">({propostas.length})</span>
          )}
        </h2>

        {propostas.length === 0 ? (
          <div className="bg-zinc-50 border border-dashed border-zinc-300 rounded-2xl
                          py-16 flex flex-col items-center text-center">
            <ArrowLeftRight size={40} className="text-zinc-300 mb-3" />
            <p className="text-zinc-600 font-semibold">Nenhuma proposta ainda</p>
            <p className="text-zinc-400 text-sm mt-1">
              Propostas de troca ou doação que você enviar aparecem aqui
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {propostas.map((proposta) => {
              const tipoCfg = CONFIG_TIPO_PROPOSTA[proposta.tipo] ?? CONFIG_TIPO_PROPOSTA.troca
              const statusCfg = CONFIG_STATUS_PROPOSTA[proposta.status] ?? CONFIG_STATUS_PROPOSTA.pendente
              const { Icone } = tipoCfg
              const podeConfirmar = proposta.status === 'agendada' && !proposta.confirmacao_solicitante

              return (
                <div key={proposta.id} className="bg-white border border-zinc-200 rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-4 mb-2">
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

                  <p className="text-xs text-zinc-400 mb-3">
                    com{' '}
                    <Link to={`/usuario/${proposta.vendedor_id}`} className="font-medium text-zinc-600 hover:text-orange-600 transition-colors">
                      {proposta.vendedor?.nome ?? 'Vendedor'}
                    </Link>
                  </p>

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
                      ) : podeConfirmar ? (
                        <button
                          onClick={() => handleConfirmarRecebimento(proposta.id)}
                          className="flex items-center gap-1.5 text-sm font-semibold text-white
                                     bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg
                                     transition-colors cursor-pointer"
                        >
                          <CheckCircle2 size={15} />
                          Confirmar que recebi
                        </button>
                      ) : (
                        <span className="text-xs text-indigo-600 font-medium">
                          Aguardando confirmação do vendedor…
                        </span>
                      )}
                    </div>
                  )}

                  {proposta.status === 'agendando' && (
                    <p className="text-xs text-blue-600 font-medium">
                      Proposta aceita — aguardando o vendedor sugerir data e horário do encontro.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* ── Modal: tornar-se vendedor ── */}
      {modalVendedorAberto && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={fecharModalVendedor}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-1">
              <div>
                <h3 className="font-bold text-zinc-900 text-lg">Tornar-se vendedor</h3>
                <p className="text-sm text-zinc-500 mt-0.5">Conte um pouco sobre seu vínculo com a UFSCar</p>
              </div>
              <button
                onClick={fecharModalVendedor}
                className="text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer mt-0.5"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmarVendedor} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">RA</label>
                <input
                  type="text"
                  value={formVendedor.ra}
                  onChange={(e) => setCampoVendedor('ra', e.target.value)}
                  placeholder="Seu número de RA"
                  className={inputClass}
                />
                {errosVendedor.ra && <p className="text-xs text-red-600 mt-1.5">{errosVendedor.ra}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Curso</label>
                <input
                  type="text"
                  value={formVendedor.curso}
                  onChange={(e) => setCampoVendedor('curso', e.target.value)}
                  placeholder="Ex: Ciência da Computação"
                  className={inputClass}
                />
                {errosVendedor.curso && <p className="text-xs text-red-600 mt-1.5">{errosVendedor.curso}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Ano de ingresso</label>
                <input
                  type="number"
                  value={formVendedor.ano_ingresso}
                  onChange={(e) => setCampoVendedor('ano_ingresso', e.target.value)}
                  placeholder="Ex: 2022"
                  className={inputClass}
                />
                {errosVendedor.ano_ingresso && <p className="text-xs text-red-600 mt-1.5">{errosVendedor.ano_ingresso}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Vínculo</label>
                <div className="flex gap-3">
                  <label className="flex-1 flex items-center gap-2 border border-zinc-300 rounded-xl px-4 py-2.5 text-sm cursor-pointer has-[:checked]:border-orange-400 has-[:checked]:bg-orange-50">
                    <input
                      type="radio"
                      name="vinculo"
                      checked={formVendedor.vinculo === 'aluno'}
                      onChange={() => setCampoVendedor('vinculo', 'aluno')}
                    />
                    Aluno ativo
                  </label>
                  <label className="flex-1 flex items-center gap-2 border border-zinc-300 rounded-xl px-4 py-2.5 text-sm cursor-pointer has-[:checked]:border-orange-400 has-[:checked]:bg-orange-50">
                    <input
                      type="radio"
                      name="vinculo"
                      checked={formVendedor.vinculo === 'ex-aluno'}
                      onChange={() => setCampoVendedor('vinculo', 'ex-aluno')}
                    />
                    Ex-aluno
                  </label>
                </div>
              </div>

              {formVendedor.vinculo === 'ex-aluno' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Ano de formatura</label>
                  <input
                    type="number"
                    value={formVendedor.ano_formatura}
                    onChange={(e) => setCampoVendedor('ano_formatura', e.target.value)}
                    placeholder="Ex: 2025"
                    className={inputClass}
                  />
                  {errosVendedor.ano_formatura && <p className="text-xs text-red-600 mt-1.5">{errosVendedor.ano_formatura}</p>}
                </div>
              )}

              {errosVendedor.geral && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  {errosVendedor.geral}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={fecharModalVendedor}
                  className="flex-1 py-2.5 rounded-xl border border-zinc-300 text-sm
                             font-medium text-zinc-600 hover:border-zinc-400
                             transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviandoVendedor}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white
                             bg-orange-500 hover:bg-orange-600 disabled:opacity-60
                             transition-colors cursor-pointer"
                >
                  {enviandoVendedor ? 'Confirmando…' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
