import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { ShoppingCart, LogOut, Store, Search, User, MapPin, ChevronDown, Check } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCarrinho } from '../context/CarrinhoContext'
import { getItem, setItem } from '../lib/storage'
import { CAMPI } from '../lib/constantes'

export default function Header() {
  const { usuario, logout } = useAuth()
  const { itens } = useCarrinho()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [busca, setBusca] = useState(searchParams.get('q') ?? '')
  const [campus, setCampus] = useState(() => getItem('campusSelecionado'))
  const [dropdownAberto, setDropdownAberto] = useState(false)
  const campusRef = useRef(null)

  const totalItens = itens.reduce((acc, i) => acc + i.quantidade, 0)

  useEffect(() => {
    if (location.pathname !== '/') setBusca('')
  }, [location.pathname])

  useEffect(() => {
    if (!dropdownAberto) return
    function onClickFora(e) {
      if (!campusRef.current?.contains(e.target)) setDropdownAberto(false)
    }
    document.addEventListener('mousedown', onClickFora)
    return () => document.removeEventListener('mousedown', onClickFora)
  }, [dropdownAberto])

  function handleBusca(e) {
    const val = e.target.value
    setBusca(val)
    navigate(val ? `/?q=${encodeURIComponent(val)}` : '/', { replace: true })
  }

  function trocarCampus(novoCampus) {
    setItem('campusSelecionado', novoCampus)
    setCampus(novoCampus)
    setDropdownAberto(false)
    window.dispatchEvent(new CustomEvent('campus-mudou', { detail: { campus: novoCampus } }))
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-zinc-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3 sm:gap-4">

        {/* Logo */}
        <Link
          to="/"
          onClick={() => setBusca('')}
          className="flex items-center gap-2 shrink-0 group"
        >
          <Store size={22} className="text-orange-500" />
          <span className="hidden sm:flex flex-col leading-none">
            <span className="font-bold text-zinc-900 text-[17px] tracking-tight">
              Mercat<span className="text-orange-500">u</span>
            </span>
            <span className="text-[9px] font-medium text-zinc-400 tracking-wide">
              Marketplace UFSCar
            </span>
          </span>
        </Link>

        {/* Campus — botão com dropdown */}
        {campus && (
          <div ref={campusRef} className="relative hidden sm:block shrink-0">
            <button
              onClick={() => setDropdownAberto((v) => !v)}
              className={`flex items-center gap-1 text-xs font-medium rounded-full
                          px-2.5 py-1 max-w-[156px] transition-colors cursor-pointer
                          border ${dropdownAberto
                            ? 'border-orange-400 text-orange-600 bg-orange-50'
                            : 'border-zinc-200 text-zinc-500 bg-zinc-100 hover:border-orange-300 hover:text-orange-500 hover:bg-orange-50'
                          }`}
            >
              <MapPin size={11} className="shrink-0 text-orange-400" />
              <span className="truncate">{campus}</span>
              <ChevronDown
                size={11}
                className={`shrink-0 ml-0.5 transition-transform duration-150 ${dropdownAberto ? 'rotate-180' : ''}`}
              />
            </button>

            {dropdownAberto && (
              <div className="absolute top-full left-0 mt-1.5 w-52 bg-white border border-zinc-200
                              rounded-xl shadow-lg shadow-zinc-200/60 py-1 z-50">
                <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide px-3 py-1.5">
                  Trocar campus
                </p>
                {CAMPI.map((c) => (
                  <button
                    key={c}
                    onClick={() => trocarCampus(c)}
                    className={`w-full text-left px-3 py-2.5 text-sm flex items-center gap-2.5
                                transition-colors cursor-pointer
                                ${c === campus
                                  ? 'text-orange-600 bg-orange-50/70 font-medium'
                                  : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
                                }`}
                  >
                    <MapPin size={13} className={c === campus ? 'text-orange-400 shrink-0' : 'text-zinc-300 shrink-0'} />
                    <span className="flex-1 leading-snug">{c}</span>
                    {c === campus && <Check size={13} className="text-orange-500 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Search */}
        <div className="flex-1 relative">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
          />
          <input
            type="search"
            value={busca}
            onChange={handleBusca}
            placeholder="Buscar produtos…"
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-zinc-300 bg-zinc-50
                       text-sm focus:outline-none focus:ring-2 focus:ring-orange-400
                       focus:border-transparent focus:bg-white placeholder:text-zinc-400
                       transition-colors"
          />
        </div>

        {/* Cart */}
        <Link
          to="/carrinho"
          className="relative p-2 rounded-xl hover:bg-orange-50 transition-colors group"
          aria-label="Carrinho"
        >
          <ShoppingCart size={22} className="text-zinc-600 group-hover:text-orange-500 transition-colors" />
          {totalItens > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-orange-500 text-white
                             text-[10px] font-bold rounded-full min-w-[18px] h-[18px]
                             flex items-center justify-center px-1 leading-none">
              {totalItens > 99 ? '99+' : totalItens}
            </span>
          )}
        </Link>

        {/* User area */}
        {usuario ? (
          <div className="flex items-center gap-1 shrink-0">
            {/* Avatar + nome → /minha-conta */}
            <Link
              to="/minha-conta"
              className="flex items-center gap-2 px-2 py-1.5 rounded-xl
                         hover:bg-orange-50 transition-colors group"
            >
              <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center shrink-0
                              group-hover:bg-orange-200 transition-colors">
                <User size={14} className="text-orange-600" />
              </div>
              <span className="hidden md:block text-sm font-medium text-zinc-700
                               group-hover:text-orange-600 max-w-24 truncate transition-colors">
                {usuario.nome.split(' ')[0]}
              </span>
            </Link>

            {/* Sair */}
            <button
              onClick={logout}
              title="Sair"
              className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-orange-600
                         p-2 rounded-xl hover:bg-orange-50 transition-colors cursor-pointer"
            >
              <LogOut size={17} />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="shrink-0 flex items-center gap-1.5 text-sm font-semibold text-white
                       bg-orange-500 hover:bg-orange-600 px-3 py-2 rounded-xl transition-colors"
          >
            <User size={16} />
            <span className="hidden sm:block">Entrar</span>
          </Link>
        )}
      </div>
    </header>
  )
}
