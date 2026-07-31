import { useNavigate, Navigate } from 'react-router-dom'
import { Store, MapPin } from 'lucide-react'
import { CAMPI } from '../lib/constantes'
import { getItem, setItem } from '../lib/storage'

export default function SelecionarCampus() {
  const navigate = useNavigate()

  if (getItem('campusSelecionado')) return <Navigate to="/" replace />

  function escolherCampus(campus) {
    setItem('campusSelecionado', campus)
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">

        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-10">
          <Store size={28} className="text-orange-500" />
          <span className="font-bold text-zinc-900 text-2xl tracking-tight">
            Mercat<span className="text-orange-500">u</span>
          </span>
        </div>

        {/* Título */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-zinc-900">Escolha seu campus</h1>
          <p className="text-zinc-500 text-sm mt-2 max-w-xs mx-auto leading-relaxed">
            Marketplace exclusivo para a comunidade UFSCar. Selecione seu campus para começar.
          </p>
        </div>

        {/* Grid 2×2 */}
        <div className="grid grid-cols-2 gap-3">
          {CAMPI.map((campus) => (
            <button
              key={campus}
              onClick={() => escolherCampus(campus)}
              className="group flex flex-col items-center justify-center gap-3
                         bg-white border-2 border-zinc-200 rounded-2xl p-6
                         hover:border-orange-400 hover:bg-orange-50
                         active:scale-[0.98] transition-all duration-150
                         cursor-pointer text-center min-h-[120px]"
            >
              <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center
                              group-hover:bg-orange-500 transition-colors duration-150">
                <MapPin size={20} className="text-orange-600 group-hover:text-white transition-colors duration-150" />
              </div>
              <span className="font-semibold text-zinc-900 text-sm leading-snug">
                UFSCar — {campus}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
