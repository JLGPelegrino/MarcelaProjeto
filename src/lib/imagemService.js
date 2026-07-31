import { supabase } from './supabaseClient'

export async function comprimirImagem(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const MAX = 800
        let { width, height } = img
        if (width > MAX) {
          height = Math.round((height * MAX) / width)
          width = MAX
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        canvas.getContext('2d').drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.7))
      }
      img.src = e.target.result
    }
    reader.readAsDataURL(file)
  })
}

function base64ParaBlob(base64) {
  const [cabecalho, dados] = base64.split(',')
  const mime = cabecalho.match(/:(.*?);/)[1]
  const binario = atob(dados)
  const bytes = new Uint8Array(binario.length)
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

export async function uploadImagem(file, pasta) {
  const base64 = await comprimirImagem(file)
  const blob = base64ParaBlob(base64)
  const nomeArquivo = `${pasta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`

  const { error } = await supabase.storage.from('produtos').upload(nomeArquivo, blob, {
    contentType: 'image/jpeg',
  })
  if (error) throw error

  const { data } = supabase.storage.from('produtos').getPublicUrl(nomeArquivo)
  return data.publicUrl
}
