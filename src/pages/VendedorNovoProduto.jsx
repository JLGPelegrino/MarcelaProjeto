import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { X, ArrowLeft, Save, ImagePlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { buscarProduto, criarProduto, atualizarProduto } from '../lib/produtoService'
import { uploadImagem } from '../lib/imagemService'
import { CATEGORIAS, LOCAIS_TROCA } from '../lib/constantes'
import { Carregando, ErroCarregar } from '../components/EstadoAssincrono'

const FORM_INICIAL = { nome: '', descricao: '', categoria: '', preco: '', estoque: '', peso_kg: '' }
const MAX_FOTOS = 5

function Campo({ label, erro, ajuda, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-zinc-600 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      {children}
      {ajuda && !erro && <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{ajuda}</p>}
      {erro && <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">{erro}</p>}
    </div>
  )
}

const inputClass =
  'w-full rounded-xl border border-zinc-300 px-4 py-2.5 text-sm bg-white ' +
  'focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent ' +
  'placeholder:text-zinc-400 transition-colors'

const inputErroClass = inputClass.replace('border-zinc-300', 'border-red-400 bg-red-50')

export default function VendedorNovoProduto() {
  const { usuario } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const produtoId = searchParams.get('id')
  const modoEdicao = !!produtoId

  const [form, setForm] = useState(FORM_INICIAL)
  const [fotos, setFotos] = useState([])
  const [statusProduto, setStatusProduto] = useState('ativo')
  const [modalidade, setModalidade] = useState('venda')
  const [tipoEntrega, setTipoEntrega] = useState('departamento')
  const [localDepartamento, setLocalDepartamento] = useState('')
  const [erros, setErros] = useState({})
  const [salvando, setSalvando] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [carregandoProduto, setCarregandoProduto] = useState(modoEdicao)
  const [erroCarregamento, setErroCarregamento] = useState('')

  useEffect(() => {
    if (!produtoId) return
    let ativo = true
    async function carregar() {
      setCarregandoProduto(true)
      setErroCarregamento('')
      try {
        const produto = await buscarProduto(produtoId)
        if (!ativo || !produto) return
        setForm({
          nome: produto.nome,
          descricao: produto.descricao,
          categoria: produto.categoria,
          preco: produto.preco?.toString() ?? '',
          estoque: produto.estoque.toString(),
          peso_kg: produto.peso_kg?.toString() ?? '',
        })
        setFotos(produto.fotos ?? [])
        setStatusProduto(produto.status)
        setModalidade(produto.modalidade ?? 'venda')
        if (produto.local_entrega) {
          if (produto.local_entrega.startsWith('Secretaria do campus')) {
            setTipoEntrega('secretaria')
          } else {
            setTipoEntrega('departamento')
            setLocalDepartamento(produto.local_entrega)
          }
        }
      } catch {
        if (ativo) setErroCarregamento('Não foi possível carregar este produto.')
      } finally {
        if (ativo) setCarregandoProduto(false)
      }
    }
    carregar()
    return () => { ativo = false }
  }, [produtoId])

  function set(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }))
    if (erros[campo]) setErros((prev) => ({ ...prev, [campo]: '' }))
  }

  function removeFoto(idx) {
    setFotos((prev) => prev.filter((_, i) => i !== idx))
    if (erros.fotos) setErros((prev) => ({ ...prev, fotos: '' }))
  }

  async function handleFiles(e) {
    const arquivos = Array.from(e.target.files)
    e.target.value = ''
    if (!arquivos.length) return

    const vagas = MAX_FOTOS - fotos.length
    const selecionados = arquivos.slice(0, vagas)
    const ignorados = arquivos.length - selecionados.length

    if (ignorados > 0) {
      setErros((prev) => ({
        ...prev,
        fotos: `Limite de ${MAX_FOTOS} imagens. ${ignorados} arquivo${ignorados > 1 ? 's' : ''} ignorado${ignorados > 1 ? 's' : ''}.`,
      }))
    } else if (erros.fotos) {
      setErros((prev) => ({ ...prev, fotos: '' }))
    }

    setProcessando(true)
    try {
      const urls = await Promise.all(selecionados.map((f) => uploadImagem(f, 'produtos')))
      setFotos((prev) => [...prev, ...urls])
    } catch {
      setErros((prev) => ({ ...prev, fotos: 'Não foi possível enviar as imagens. Tente novamente.' }))
    } finally {
      setProcessando(false)
    }
  }

  const precisaLocalEntrega = modalidade === 'venda' || modalidade === 'doacao'

  function validar() {
    const e = {}
    if (!form.nome.trim()) e.nome = 'Nome é obrigatório.'
    if (!form.descricao.trim()) e.descricao = 'Descrição é obrigatória.'
    if (!form.categoria) e.categoria = 'Selecione uma categoria.'
    if (modalidade !== 'doacao' && (!form.preco || Number(form.preco) <= 0)) e.preco = 'Preço deve ser maior que zero.'
    if (form.estoque === '' || Number(form.estoque) < 0) e.estoque = 'Estoque não pode ser negativo.'
    if (fotos.length === 0) e.fotos = 'Adicione pelo menos uma imagem.'
    if (precisaLocalEntrega && tipoEntrega === 'departamento' && !localDepartamento) {
      e.local_entrega = 'Selecione o local de entrega.'
    }
    return e
  }

  async function handleSalvar(e) {
    e.preventDefault()
    const novosErros = validar()
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros)
      document.querySelector('[data-erro="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setSalvando(true)

    const localEntrega = !precisaLocalEntrega
      ? null
      : tipoEntrega === 'secretaria'
        ? `Secretaria do campus ${usuario.campus}`
        : localDepartamento

    const dados = {
      nome: form.nome.trim(),
      descricao: form.descricao.trim(),
      categoria: form.categoria,
      preco: modalidade === 'doacao' ? null : Number(form.preco),
      estoque: Number(form.estoque),
      fotos,
      status: statusProduto,
      modalidade,
      local_entrega: localEntrega,
      peso_kg: form.peso_kg && Number(form.peso_kg) > 0 ? Number(form.peso_kg) : null,
    }

    try {
      if (modoEdicao) {
        await atualizarProduto(produtoId, dados)
      } else {
        await criarProduto({ ...dados, vendedor_id: usuario.id })
      }
      navigate('/vendedor/painel')
    } catch {
      setErros({ geral: 'Não foi possível salvar o produto. Tente novamente.' })
      setSalvando(false)
    }
  }

  if (carregandoProduto) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24">
        <Carregando texto="Carregando produto…" />
      </div>
    )
  }

  if (erroCarregamento) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24">
        <ErroCarregar mensagem={erroCarregamento} />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">

      {/* Voltar */}
      <Link
        to="/vendedor/painel"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-orange-600
                   transition-colors mb-6 group"
      >
        <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
        Voltar ao painel
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900">
          {modoEdicao ? 'Editar produto' : 'Novo produto'}
        </h1>
        <p className="text-zinc-500 text-sm mt-0.5">
          {modoEdicao
            ? 'Altere os campos desejados e salve.'
            : 'Preencha os dados do produto que você quer anunciar.'}
        </p>
      </div>

      <form onSubmit={handleSalvar} noValidate className="flex flex-col gap-5">

        {/* ── Informações básicas ── */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col gap-5">
          <h2 className="font-semibold text-zinc-900 text-sm uppercase tracking-wide text-orange-500">
            Informações básicas
          </h2>

          <Campo label="Nome do produto" erro={erros.nome}>
            <input
              data-erro={!!erros.nome}
              type="text"
              value={form.nome}
              onChange={(e) => set('nome', e.target.value)}
              placeholder="Ex: Smartphone 5G Ultra 256GB"
              className={erros.nome ? inputErroClass : inputClass}
            />
          </Campo>

          <Campo label="Descrição" erro={erros.descricao}>
            <textarea
              data-erro={!!erros.descricao}
              value={form.descricao}
              onChange={(e) => set('descricao', e.target.value)}
              placeholder="Descreva as características, materiais, dimensões…"
              rows={4}
              className={`${erros.descricao ? inputErroClass : inputClass} resize-none`}
            />
          </Campo>
        </div>

        {/* ── Detalhes de venda ── */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col gap-5">
          <h2 className="font-semibold text-zinc-900 text-sm uppercase tracking-wide text-orange-500">
            Detalhes de venda
          </h2>

          {!modoEdicao && (
            <Campo label="Modalidade">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setModalidade('venda')}
                  className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer
                              ${modalidade === 'venda'
                                ? 'border-orange-400 bg-orange-50 text-orange-700'
                                : 'border-zinc-300 text-zinc-600 hover:border-orange-300'
                              }`}
                >
                  Venda
                </button>
                <button
                  type="button"
                  onClick={() => setModalidade('doacao')}
                  className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer
                              ${modalidade === 'doacao'
                                ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                                : 'border-zinc-300 text-zinc-600 hover:border-emerald-300'
                              }`}
                >
                  Doação
                </button>
              </div>
            </Campo>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Campo label="Categoria" erro={erros.categoria}>
              <select
                data-erro={!!erros.categoria}
                value={form.categoria}
                onChange={(e) => set('categoria', e.target.value)}
                className={`${erros.categoria ? inputErroClass : inputClass} cursor-pointer`}
              >
                <option value="">Selecione…</option>
                {CATEGORIAS.map((cat) => (
                  <option key={cat} value={cat} className="capitalize">{cat}</option>
                ))}
              </select>
            </Campo>

            {modalidade !== 'doacao' && (
              <Campo label="Preço (R$)" erro={erros.preco}>
                <input
                  data-erro={!!erros.preco}
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.preco}
                  onChange={(e) => set('preco', e.target.value)}
                  placeholder="0,00"
                  className={erros.preco ? inputErroClass : inputClass}
                />
              </Campo>
            )}

            <Campo label="Estoque (unidades)" erro={erros.estoque}>
              <input
                data-erro={!!erros.estoque}
                type="number"
                min="0"
                step="1"
                value={form.estoque}
                onChange={(e) => set('estoque', e.target.value)}
                placeholder="0"
                className={erros.estoque ? inputErroClass : inputClass}
              />
            </Campo>

            <Campo
              label="Peso aproximado (kg) — opcional"
              ajuda="Se não informado, usamos a média da categoria para estimar o CO₂ economizado."
            >
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.peso_kg}
                onChange={(e) => set('peso_kg', e.target.value)}
                placeholder="Ex: 1.5"
                className={inputClass}
              />
            </Campo>
          </div>
        </div>

        {/* ── Entrega (venda e doação) ── */}
        {precisaLocalEntrega && (
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-semibold text-zinc-900 text-sm uppercase tracking-wide text-orange-500">
              Entrega
            </h2>

            <div className="flex flex-col gap-3">
              <label
                className={`flex items-start gap-3 border rounded-xl px-4 py-3 text-sm cursor-pointer transition-colors
                            ${tipoEntrega === 'departamento' ? 'border-orange-400 bg-orange-50' : 'border-zinc-300'}`}
              >
                <input
                  type="radio"
                  name="tipoEntrega"
                  className="mt-0.5"
                  checked={tipoEntrega === 'departamento'}
                  onChange={() => setTipoEntrega('departamento')}
                />
                <span className="text-zinc-700">Entrega pessoalmente em departamento</span>
              </label>

              {tipoEntrega === 'departamento' && (
                <select
                  data-erro={!!erros.local_entrega}
                  value={localDepartamento}
                  onChange={(e) => {
                    setLocalDepartamento(e.target.value)
                    if (erros.local_entrega) setErros((prev) => ({ ...prev, local_entrega: '' }))
                  }}
                  className={`${erros.local_entrega ? inputErroClass : inputClass} cursor-pointer ml-7 w-[calc(100%-1.75rem)]`}
                >
                  <option value="">Selecione um local…</option>
                  {(LOCAIS_TROCA[usuario.campus] ?? []).map((local) => (
                    <option key={local} value={local}>{local}</option>
                  ))}
                </select>
              )}

              <label
                className={`flex items-start gap-3 border rounded-xl px-4 py-3 text-sm cursor-pointer transition-colors
                            ${tipoEntrega === 'secretaria' ? 'border-orange-400 bg-orange-50' : 'border-zinc-300'}`}
              >
                <input
                  type="radio"
                  name="tipoEntrega"
                  className="mt-0.5"
                  checked={tipoEntrega === 'secretaria'}
                  onChange={() => setTipoEntrega('secretaria')}
                />
                <span className="text-zinc-700">
                  Deixarei na secretaria do campus para retirada ({usuario.campus})
                </span>
              </label>
            </div>

            {erros.local_entrega && (
              <p className="text-xs text-red-600">{erros.local_entrega}</p>
            )}
          </div>
        )}

        {/* ── Fotos ── */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col gap-4">
          <div>
            <h2 className="font-semibold text-zinc-900 text-sm uppercase tracking-wide text-orange-500">
              Fotos do produto
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Até {MAX_FOTOS} imagens — enviadas para o Storage automaticamente
            </p>
          </div>

          {/* Grid de previews */}
          {fotos.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {fotos.map((src, idx) => (
                <div
                  key={idx}
                  className="relative aspect-square rounded-xl overflow-hidden bg-zinc-100
                             border border-zinc-200 group"
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeFoto(idx)}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white
                               flex items-center justify-center opacity-0 group-hover:opacity-100
                               transition-opacity cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                  {idx === 0 && (
                    <span className="absolute bottom-1 left-1 text-[10px] font-semibold
                                     bg-black/60 text-white rounded px-1.5 py-0.5 leading-none">
                      Principal
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Zona de upload */}
          {fotos.length < MAX_FOTOS ? (
            <label
              className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed
                          rounded-xl py-8 cursor-pointer transition-colors group
                          ${erros.fotos
                            ? 'border-red-300 bg-red-50'
                            : 'border-zinc-300 hover:border-orange-400 hover:bg-orange-50'
                          }`}
            >
              {processando ? (
                <>
                  <div className="w-6 h-6 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm text-zinc-500">Enviando…</span>
                </>
              ) : (
                <>
                  <ImagePlus
                    size={24}
                    className={`transition-colors ${erros.fotos ? 'text-red-400' : 'text-zinc-400 group-hover:text-orange-500'}`}
                  />
                  <span className={`text-sm font-medium transition-colors ${erros.fotos ? 'text-red-500' : 'text-zinc-500 group-hover:text-orange-600'}`}>
                    {fotos.length === 0 ? 'Selecionar imagens' : `Adicionar mais (${fotos.length}/${MAX_FOTOS})`}
                  </span>
                  <span className="text-xs text-zinc-400">PNG, JPG, WEBP — múltiplos permitidos</span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFiles}
                disabled={processando}
                className="sr-only"
              />
            </label>
          ) : (
            <p className="text-xs text-zinc-400 text-center py-2">
              Limite de {MAX_FOTOS} imagens atingido.{' '}
              <button
                type="button"
                onClick={() => removeFoto(fotos.length - 1)}
                className="text-orange-500 hover:underline"
              >
                Remover a última para substituir
              </button>
            </p>
          )}

          {erros.fotos && (
            <p className="text-xs text-red-600">{erros.fotos}</p>
          )}
        </div>

        {erros.geral && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
            {erros.geral}
          </p>
        )}

        {/* ── Botões ── */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2 pb-8">
          <Link
            to="/vendedor/painel"
            className="flex-1 flex items-center justify-center py-3 rounded-2xl
                       border border-zinc-300 text-zinc-600 hover:border-zinc-400
                       text-sm font-medium transition-colors"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={salvando || processando}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl
                       bg-orange-500 hover:bg-orange-600 disabled:opacity-60
                       text-white text-sm font-semibold transition-colors
                       shadow-lg shadow-orange-200 cursor-pointer"
          >
            <Save size={16} />
            {salvando ? 'Salvando…' : modoEdicao ? 'Salvar alterações' : 'Publicar produto'}
          </button>
        </div>
      </form>
    </div>
  )
}
