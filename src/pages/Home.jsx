import { useState, useMemo, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PackageSearch, ShieldCheck, BadgeCheck, Package, Leaf } from 'lucide-react'
import { listarProdutos } from '../lib/produtoService'
import { listarVendedores } from '../lib/profileService'
import { CATEGORIAS } from '../lib/constantes'
import { calcularCO2TotalComunidade } from '../lib/co2Service'
import { getItem } from '../lib/storage'
import ProductCard from '../components/ProductCard'
import { Carregando, ErroCarregar } from '../components/EstadoAssincrono'

const SELOS = [
  {
    Icon: ShieldCheck,
    titulo: 'Compra com respaldo',
    descricao: 'Se o item não combinar com o descrito, a gente resolve.',
  },
  {
    Icon: BadgeCheck,
    titulo: 'Lojas com reputação',
    descricao: 'Vendedores avaliados por compradores verificados na plataforma.',
  },
  {
    Icon: Package,
    titulo: 'Combinação direta',
    descricao: 'Frete e prazo alinhados com o vendedor antes de qualquer cobrança.',
  },
  {
    Icon: Leaf,
    titulo: 'Ciclo consciente',
    descricao: 'Cada item com história evita a produção de um produto novo.',
  },
]

function formatarCO2(kg) {
  if (kg === 0) return '0'
  if (kg < 10) return kg.toFixed(1)
  return Math.round(kg).toLocaleString('pt-BR')
}

function SecaoProdutos({ titulo, produtos, vendedoresMap, destaque }) {
  if (produtos.length === 0) return null
  return (
    <section>
      <div className="flex items-center gap-3 mb-4">
        {destaque?.barra && (
          <div className={`w-1 h-6 rounded-full shrink-0 ${destaque.barra}`} />
        )}
        <h2 className={`font-bold text-lg ${destaque?.titulo ?? 'text-zinc-900'}`}>
          {titulo}
        </h2>
        <span className="text-sm text-zinc-400">
          {produtos.length} produto{produtos.length !== 1 ? 's' : ''}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {produtos.map((p) => (
          <ProductCard key={p.id} produto={p} vendedor={vendedoresMap[p.vendedor_id]} />
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const [searchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const [categoria, setCategoria] = useState('todas')

  const [produtos, setProdutos] = useState([])
  const [vendedoresMap, setVendedoresMap] = useState({})
  const [co2Total, setCo2Total] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const [campusSelecionado, setCampusSelecionado] = useState(() => getItem('campusSelecionado'))

  const carregarDados = useCallback(async () => {
    setCarregando(true)
    setErro('')
    try {
      const [listaProdutos, listaVendedores, co2] = await Promise.all([
        listarProdutos(),
        listarVendedores(),
        calcularCO2TotalComunidade(),
      ])
      const mapa = {}
      listaVendedores.forEach((v) => { mapa[v.id] = v })
      setProdutos(listaProdutos)
      setVendedoresMap(mapa)
      setCo2Total(co2)
    } catch {
      setErro('Não foi possível carregar os produtos.')
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  useEffect(() => {
    function onCampusMudou(e) { setCampusSelecionado(e.detail.campus) }
    window.addEventListener('campus-mudou', onCampusMudou)
    return () => window.removeEventListener('campus-mudou', onCampusMudou)
  }, [])

  const chips = ['todas', ...CATEGORIAS]
  const mostraHomeSections = !q && categoria === 'todas'

  const produtosBase = useMemo(() => {
    const termo = q.toLowerCase().trim()
    return produtos.filter((p) => {
      const matchBusca = !termo || p.nome.toLowerCase().includes(termo)
      const matchCat = categoria === 'todas' || p.categoria === categoria
      const matchCampus = vendedoresMap[p.vendedor_id]?.campus === campusSelecionado
      return matchBusca && matchCat && matchCampus
    })
  }, [produtos, q, categoria, vendedoresMap, campusSelecionado])

  const produtosVenda  = useMemo(() => produtosBase.filter((p) => !p.modalidade || p.modalidade === 'venda'), [produtosBase])
  const produtosTroca  = useMemo(() => produtosBase.filter((p) => p.modalidade === 'troca'), [produtosBase])
  const produtosDoacao = useMemo(() => produtosBase.filter((p) => p.modalidade === 'doacao'), [produtosBase])

  if (carregando) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <Carregando texto="Carregando produtos…" />
      </div>
    )
  }

  if (erro) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <ErroCarregar mensagem={erro} onTentar={carregarDados} />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      {mostraHomeSections && (
        <>
          {/* ── Banner CO2 ── */}
          <div className="relative rounded-3xl overflow-hidden mb-8
                          bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700
                          p-8 sm:p-10">
            <svg
              className="absolute inset-0 w-full h-full opacity-[0.08] pointer-events-none"
              viewBox="0 0 600 240"
              preserveAspectRatio="xMidYMid slice"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M80 120 Q80 20 180 20 Q180 120 80 120Z" fill="white" />
              <path d="M220 200 Q220 100 320 100 Q320 200 220 200Z" fill="white" />
              <path d="M430 80 Q430 -20 530 -20 Q530 80 430 80Z" fill="white" />
              <path d="M-30 220 Q-30 130 70 130 Q70 220 -30 220Z" fill="white" />
              <path d="M340 240 Q340 160 440 160 Q440 240 340 240Z" fill="white" />
              <circle cx="560" cy="190" r="55" fill="none" stroke="white" strokeWidth="2" />
              <circle cx="150" cy="15" r="35" fill="none" stroke="white" strokeWidth="1.5" />
            </svg>

            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-10">
              <div className="text-center sm:text-left shrink-0">
                {co2Total > 0 ? (
                  <>
                    <p className="text-6xl sm:text-7xl font-black text-white tabular-nums leading-none">
                      {formatarCO2(co2Total)}
                    </p>
                    <p className="text-emerald-200 text-lg font-semibold mt-2">kg de CO₂</p>
                  </>
                ) : (
                  <p className="text-4xl sm:text-5xl font-black text-white leading-tight max-w-[14ch]">
                    Seja o primeiro a economizar!
                  </p>
                )}
              </div>
              <div className="hidden sm:block w-px self-stretch bg-white/20 shrink-0" />
              <div className="text-center sm:text-left">
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-2 leading-snug">
                  {co2Total > 0 ? 'economizados pela comunidade Mercatu' : 'Comprar usado é o novo sustentável'}
                </h2>
                <p className="text-emerald-100 text-sm leading-relaxed max-w-md">
                  Cada compra, troca ou doação no Mercatu evita a fabricação de um produto novo.
                  Ao dar uma segunda vida a itens usados, reduzimos juntos a emissão de gases
                  de efeito estufa — um pedido de cada vez.
                </p>
              </div>
            </div>
          </div>

          {/* ── Faixa de selos ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
            {SELOS.map(({ Icon, titulo, descricao }) => (
              <div
                key={titulo}
                className="bg-white border border-zinc-200 rounded-2xl p-4 flex gap-3 items-start"
              >
                <div className="w-9 h-9 bg-orange-50 rounded-xl flex items-center justify-center shrink-0">
                  <Icon size={17} className="text-orange-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-900 leading-tight">{titulo}</p>
                  <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{descricao}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Chips de categoria ── */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-8">
        {chips.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoria(cat)}
            className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium capitalize
                        transition-colors cursor-pointer
                        ${categoria === cat
                          ? 'bg-orange-500 text-white shadow-sm shadow-orange-200'
                          : 'bg-white border border-zinc-300 text-zinc-600 hover:border-orange-400 hover:text-orange-600'
                        }`}
          >
            {cat === 'todas' ? 'Todas' : cat}
          </button>
        ))}
      </div>

      {/* ── Seções de produtos ── */}
      {produtosBase.length > 0 ? (
        <div className="flex flex-col gap-12">
          <SecaoProdutos
            titulo="Para comprar"
            produtos={produtosVenda}
            vendedoresMap={vendedoresMap}
          />
          <SecaoProdutos
            titulo="Para trocar"
            produtos={produtosTroca}
            vendedoresMap={vendedoresMap}
            destaque={{ titulo: 'text-violet-700', barra: 'bg-violet-500' }}
          />
          <SecaoProdutos
            titulo="Pra doar, com carinho"
            produtos={produtosDoacao}
            vendedoresMap={vendedoresMap}
            destaque={{ titulo: 'text-emerald-700', barra: 'bg-emerald-500' }}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <PackageSearch size={48} className="text-zinc-300 mb-4" />
          <p className="text-zinc-700 font-semibold">Nenhum produto encontrado</p>
          <p className="text-zinc-400 text-sm mt-1">Tente outra busca ou selecione outra categoria</p>
          <button
            onClick={() => setCategoria('todas')}
            className="mt-5 text-sm text-orange-500 hover:text-orange-600 font-medium cursor-pointer"
          >
            Ver todos os produtos
          </button>
        </div>
      )}
    </div>
  )
}
