import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Star } from 'lucide-react'
import { getMediaAvaliacaoUsuario } from '../lib/avaliacaoService'

function abreviarNome(nome) {
  const partes = (nome ?? '').trim().split(/\s+/)
  if (partes.length === 1) return partes[0]
  return `${partes[0]} ${partes[partes.length - 1][0]}.`
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

const BADGE_MODALIDADE = {
  troca:  { label: 'Troca',  classe: 'text-violet-600 bg-violet-50' },
  doacao: { label: 'Doação', classe: 'text-emerald-600 bg-emerald-50' },
}

export default function ProductCard({ produto, vendedor }) {
  const badgeModal = BADGE_MODALIDADE[produto.modalidade]
  const navigate = useNavigate()
  const [media, setMedia] = useState(null)

  useEffect(() => {
    if (!vendedor) return
    let ativo = true
    getMediaAvaliacaoUsuario(vendedor.id)
      .then((m) => { if (ativo) setMedia(m) })
      .catch(() => {})
    return () => { ativo = false }
  }, [vendedor])

  function irParaPerfil(e) {
    e.preventDefault()
    e.stopPropagation()
    navigate(`/usuario/${vendedor.id}`)
  }

  return (
    <Link
      to={`/produto/${produto.id}`}
      className="group block bg-white rounded-2xl border border-zinc-200 overflow-hidden
                 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
    >
      {/* Imagem */}
      <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
        <img
          src={produto.fotos[0]}
          alt={produto.nome}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      </div>

      {/* Conteúdo */}
      <div className="p-4">
        {/* Badges: categoria + modalidade */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider
                           text-orange-500 bg-orange-50 rounded-full px-2 py-0.5 capitalize">
            {produto.categoria}
          </span>
          {badgeModal && (
            <span className={`text-[10px] font-semibold uppercase tracking-wider
                              rounded-full px-2 py-0.5 ${badgeModal.classe}`}>
              {badgeModal.label}
            </span>
          )}
        </div>

        <h3 className="text-sm font-semibold text-zinc-900 line-clamp-2 leading-snug mb-2 min-h-[2.5rem]">
          {produto.nome}
        </h3>

        {/* Preço */}
        {produto.modalidade === 'doacao' ? (
          <p className="text-emerald-600 font-bold text-lg mb-3">Grátis</p>
        ) : (
          <p className="text-orange-600 font-bold text-lg mb-3">
            {brl.format(produto.preco ?? 0)}
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          <span
            onClick={vendedor ? irParaPerfil : undefined}
            className="text-xs text-zinc-500 truncate hover:text-orange-600 hover:underline transition-colors"
          >
            {vendedor ? abreviarNome(vendedor.nome) : '—'}
          </span>
          {vendedor && media != null && (
            <span className="flex items-center gap-0.5 shrink-0 text-xs text-zinc-600">
              <Star size={11} className="fill-amber-400 text-amber-400" />
              {media.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
