export function Carregando({ texto = 'Carregando…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <div className="w-8 h-8 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-zinc-400">{texto}</p>
    </div>
  )
}

export function ErroCarregar({ mensagem = 'Não foi possível carregar os dados. Tente novamente.', onTentar }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
      <p className="text-4xl">⚠️</p>
      <p className="text-sm text-zinc-600 font-medium">{mensagem}</p>
      {onTentar && (
        <button
          onClick={onTentar}
          className="text-sm text-orange-500 hover:text-orange-600 font-medium cursor-pointer"
        >
          Tentar novamente
        </button>
      )}
    </div>
  )
}
