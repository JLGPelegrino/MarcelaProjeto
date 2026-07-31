import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { User, MapPin, Calendar, Star, ArrowLeft, CheckCircle2 } from 'lucide-react'
import { buscarProfile } from '../lib/profileService'
import { listarProdutosPorVendedor } from '../lib/produtoService'
import { getMediaAvaliacaoUsuario, getAvaliacoesPorUsuario } from '../lib/avaliacaoService'
import { getPedidosPorUsuario, getPedidosPorVendedor } from '../lib/pedidoService'
import { getPropostasPorSolicitante, getPropostasPorVendedor } from '../lib/propostaService'
import ProductCard from '../components/ProductCard'
import { Carregando, ErroCarregar } from '../components/EstadoAssincrono'

function Estrelas({ nota }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={14}
          className={
            nota != null && i <= Math.round(nota)
              ? 'fill-amber-400 text-amber-400'
              : 'fill-zinc-200 text-zinc-200'
          }
        />
      ))}
    </div>
  )
}

export default function PerfilUsuario() {
  const { id } = useParams()

  const [pessoa, setPessoa] = useState(null)
  const [media, setMedia] = useState(null)
  const [avaliacoesRecebidas, setAvaliacoesRecebidas] = useState([])
  const [produtosAtivos, setProdutosAtivos] = useState([])
  const [transacoesConcluidas, setTransacoesConcluidas] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const carregarDados = useCallback(async () => {
    setCarregando(true)
    setErro('')
    try {
      const perfil = await buscarProfile(id)
      setPessoa(perfil)
      if (!perfil) return

      const ehVendedor = perfil.papel === 'vendedor'

      const [mediaUsuario, avaliacoes, produtos, pedidosComo, pedidosPor, propostasSolicitadas, propostasRecebidas] = await Promise.all([
        getMediaAvaliacaoUsuario(id),
        getAvaliacoesPorUsuario(id),
        ehVendedor ? listarProdutosPorVendedor(id) : Promise.resolve([]),
        getPedidosPorUsuario(id),
        getPedidosPorVendedor(id),
        getPropostasPorSolicitante(id),
        getPropostasPorVendedor(id),
      ])

      setMedia(mediaUsuario)
      setAvaliacoesRecebidas(avaliacoes)
      setProdutosAtivos(produtos.filter((p) => p.status === 'ativo'))

      const transacoes =
        pedidosComo.filter((p) => p.status === 'entregue').length +
        pedidosPor.filter((p) => p.status === 'entregue').length +
        propostasSolicitadas.filter((p) => p.status === 'concluida').length +
        propostasRecebidas.filter((p) => p.status === 'concluida').length
      setTransacoesConcluidas(transacoes)
    } catch {
      setErro('Não foi possível carregar este perfil.')
    } finally {
      setCarregando(false)
    }
  }, [id])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  if (carregando) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24">
        <Carregando texto="Carregando perfil…" />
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

  if (!pessoa) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="text-5xl mb-4">🙈</p>
        <h2 className="text-xl font-bold text-zinc-900 mb-2">Usuário não encontrado</h2>
        <p className="text-zinc-500 text-sm mb-6">Este perfil não existe ou foi removido.</p>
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

  const ehVendedor = pessoa.papel === 'vendedor'
  const membroDesde = pessoa.created_at
    ? new Date(pessoa.created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    : null

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">

      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-orange-600
                   transition-colors mb-6 group"
      >
        <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
        Voltar aos produtos
      </Link>

      {/* Cabeçalho do perfil */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 mb-8
                      flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center
                        justify-center shrink-0">
          <User size={36} className="text-orange-500" />
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1.5">
            <h1 className="text-xl font-bold text-zinc-900 leading-tight">{pessoa.nome}</h1>
            {ehVendedor && (
              <span className="self-center sm:self-auto inline-flex items-center px-2.5 py-0.5
                                rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                Vendedor
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 mt-1.5">
            {pessoa.campus && (
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <MapPin size={12} className="shrink-0" />
                {pessoa.campus}
              </p>
            )}
            {membroDesde && (
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Calendar size={12} className="shrink-0" />
                Membro desde {membroDesde}
              </p>
            )}
          </div>

          <div className="flex items-center justify-center sm:justify-start gap-2 mt-3">
            <Estrelas nota={media} />
            <span className="text-sm font-medium text-zinc-700">
              {media != null ? media.toFixed(1) : 'Sem avaliações'}
            </span>
            {avaliacoesRecebidas.length > 0 && (
              <span className="text-xs text-zinc-400">({avaliacoesRecebidas.length})</span>
            )}
          </div>
        </div>
      </div>

      {/* Estatística de transações */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 mb-8 flex items-center gap-4">
        <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center shrink-0">
          <CheckCircle2 size={20} className="text-emerald-500" />
        </div>
        <div>
          <p className="text-2xl font-bold text-zinc-900">{transacoesConcluidas}</p>
          <p className="text-xs text-zinc-500">transações concluídas (vendas, trocas e doações)</p>
        </div>
      </div>

      {/* Produtos ativos (se vendedor) */}
      {ehVendedor && produtosAtivos.length > 0 && (
        <section className="mb-12">
          <h2 className="font-bold text-zinc-900 text-lg mb-4">
            Produtos ativos
            <span className="ml-2 text-zinc-400 font-normal text-sm">({produtosAtivos.length})</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {produtosAtivos.map((p) => (
              <ProductCard key={p.id} produto={p} vendedor={pessoa} />
            ))}
          </div>
        </section>
      )}

      {/* Avaliações recebidas */}
      <section>
        <h2 className="font-bold text-zinc-900 text-lg mb-4">
          Avaliações recebidas
          {avaliacoesRecebidas.length > 0 && (
            <span className="ml-2 text-zinc-400 font-normal text-sm">({avaliacoesRecebidas.length})</span>
          )}
        </h2>

        {avaliacoesRecebidas.length === 0 ? (
          <div className="bg-zinc-50 border border-dashed border-zinc-300 rounded-2xl
                          py-12 text-center">
            <p className="text-zinc-400 text-sm">Ainda não há avaliações para este usuário.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {avaliacoesRecebidas.map((aval) => {
              const data = new Date(aval.created_at).toLocaleDateString('pt-BR', {
                day: '2-digit', month: 'short', year: 'numeric',
              })
              return (
                <div key={aval.id} className="bg-white border border-zinc-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <Link
                      to={`/usuario/${aval.avaliador_id}`}
                      className="flex items-center gap-2 min-w-0 text-sm font-semibold text-zinc-900
                                 hover:text-orange-600 transition-colors"
                    >
                      <User size={13} className="text-zinc-300 shrink-0" />
                      {aval.avaliador?.nome ?? 'Usuário'}
                    </Link>
                    <span className="text-xs text-zinc-400 shrink-0">{data}</span>
                  </div>
                  <Estrelas nota={aval.estrelas} />
                  {aval.comentario && (
                    <p className="text-sm text-zinc-600 mt-2 leading-relaxed">{aval.comentario}</p>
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
