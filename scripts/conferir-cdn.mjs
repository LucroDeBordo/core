/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · FT-085 · _RCF/distribuicao.md
 * Leituras públicas sem execução dos bytes recebidos. Não habilita entrega.
 */
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { referencia } from './ensaio-cdn.mjs'

const cdn='https://cdn.lucrodebordo.jcem.pro'
const site='https://lucrodebordo.jcem.pro'
const js=['text/javascript','application/javascript']

/** A ausência da interface e a disponibilidade dos módulos são provas separadas. */
export async function conferir(mapa,ler=fetch){
  const falhas=[]
  async function verificar(caminho,item,origem=cdn){
    let resposta
    try{
      resposta=await ler(origem+caminho,{redirect:'manual',headers:{Origin:site,'Cache-Control':'no-cache'},signal:AbortSignal.timeout(10000)})
      const tipo=resposta.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
      const estado='HTTP '+resposta.status+' '+(tipo||'sem tipo')
      if(!item){
        // O mesmo caminho HTTPS é conferido separadamente, sem seguir redirecionamentos.
        if(origem!==cdn&&[301,302,307,308].includes(resposta.status)&&resposta.headers.get('location')===cdn+caminho)return
        if(![404,410].includes(resposta.status))throw Error('esperada ausência da aplicação, recebido '+estado)
        return
      }
      if(resposta.status!==200)throw Error(estado)
      const permitidos=item.nome.endsWith('.wasm')?['application/wasm']:js
      if(!permitidos.includes(tipo))throw Error('MIME incompatível, '+estado)
      if(!['*',site].includes(resposta.headers.get('access-control-allow-origin')))throw Error('CORS incompatível')
      const hash=createHash('sha256')
      let total=0
      for await(const parte of resposta.body){
        total+=parte.length
        if(total>item.bytes)throw Error('tamanho excedido')
        hash.update(parte)
      }
      if(total!==item.bytes||hash.digest('hex')!==item.sha256)throw Error('tamanho ou SHA-256 divergente')
    }catch(e){
      falhas.push(origem+caminho+' — '+e.message)
    }finally{
      if(resposta?.body&&!resposta.bodyUsed)await resposta.body.cancel().catch(()=>{})
    }
  }
  const alvos=['/','/index.html']
  if(mapa)alvos.push('/'+mapa.versao+'/','/'+mapa.versao+'/index.html')
  await Promise.all(alvos.flatMap(p=>[verificar(p),verificar(p,null,cdn.replace('https:', 'http:'))]))
  if(mapa){
    const itens=mapa.itens.filter(i=>/\.(mjs|wasm)$/.test(i.nome))
    if(mapa.ausentes.length)falhas.push('Referência local incompleta — '+mapa.ausentes.join(', '))
    if(itens.length!==3&&!mapa.ausentes.length)throw Error('Referência incompleta')
    await Promise.all(itens.map(i=>verificar('/'+mapa.versao+'/'+i.nome,i)))
  }
  return falhas.sort()
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const arg=process.argv[2]
  if(process.argv.length!==3)throw Error('Uso: node scripts/conferir-cdn.mjs --retirada ou vX.Y.Z')
  const retirada=arg==='--retirada'
  const falhas=await conferir(retirada?null:referencia(arg))
  if(falhas.length){
    console.error(falhas.join('\n'))
    process.exitCode=1
  }else console.log(retirada?'Aplicação ausente em / e /index.html.':'Módulos compatíveis com o ensaio '+arg+'.')
}
