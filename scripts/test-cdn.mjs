/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-085 */
import { conferir } from './conferir-cdn.mjs'
import { preparar, referencia } from './ensaio-cdn.mjs'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { test } from 'node:test'

test('Histórico local recusa versão regravada, fontes adulteradas, HTML e acervo alterado',()=>{
  const cache=mkdtempSync(resolve('.cache/teste-cdn-'))
  const pasta=join(cache,'core-web')
  mkdirSync(join(pasta,'types/core'),{recursive:true})
  const montar=(valor,comAdaptador=true)=>{
    const itens=['lucrodebordo-core-wasm-es2024-web.mjs','lucrodebordo-core-wasm-es2024-web.d.mts','api.json','LICENCAS.md','lucrodebordo-core-es2024-web.mjs','lucrodebordo-core-es2024-web.d.mts','lucrodebordo-core-wasm32-web.wasm','types/core/index.d.ts'].filter(nome=>comAdaptador||!nome.includes('-wasm-es2024-')).map(nome=>{
      writeFileSync(join(pasta,nome),valor)
      return {nome,bytes:Buffer.byteLength(valor),sha256:createHash('sha256').update(valor).digest('hex')}
    })
    writeFileSync(join(pasta,'integridade.json'),JSON.stringify({abi:1,itens}))
  }
  montar('original',false)
  assert.throws(()=>preparar(cache,'v0.1.0'),/Inventário incompleto/)
  montar('original')
  assert.throws(()=>preparar(cache,'../v0.1.0'))
  const antigo=preparar(cache,'v0.1.0')
  assert.equal(preparar(cache,'v0.1.0'),antigo)
  montar('novo')
  assert.throws(()=>preparar(cache,'v0.1.0'),/imutável/)
  preparar(cache,'v0.1.1')
  assert.equal(readFileSync(join(antigo,'api.json'),'utf8'),'original')
  writeFileSync(join(pasta,'api.json'),'erro')
  assert.throws(()=>preparar(cache,'v0.1.2'))
  montar('novo')
  writeFileSync(join(antigo,'api.json'),'alterado')
  assert.throws(()=>preparar(cache,'v0.1.2'))
  writeFileSync(join(antigo,'api.json'),'original')
  writeFileSync(join(pasta,'index.html'),'<html>')
  assert.throws(()=>preparar(cache,'v0.1.2'))
  assert.deepEqual(readdirSync(join(cache,'ensaio-cdn')).sort(),['v0.1.0','v0.1.1'])
})

test('A referência rejeita caminhos fora do histórico',()=>assert.throws(()=>referencia('../v1.2.3'),{code:'ERR_ASSERTION',operator:'match'}))

test('Retirada exige ausência na raiz e no index, inclusive sob falha de rede',async()=>{
  const ausente=()=>new Response('Página de erro',{status:404})
  assert.deepEqual(await conferir(null,ausente),[])
  const redirecionar=host=>url=>url.startsWith('http:')?Response.redirect(url.replace('http:',host),301):ausente()
  assert.deepEqual(await conferir(null,redirecionar('https:')),[])
  assert.equal((await conferir(null,redirecionar('https://outra.invalid/'))).length,2)
  for(const status of [200,301,403,500]){
    const falhas=await conferir(null,url=>url.endsWith('index.html')?new Response('HTML',{status}):ausente())
    assert.equal(falhas.length,2)
    assert.match(falhas[0],/\/index\.html/)
  }
  assert.equal((await conferir(null,()=>{throw Error('TLS')})).length,4)
})

test('Distingue site antigo, CDN vazio, redirecionamento e divergência de conteúdo',async()=>{
  const itens=['puro.mjs','integracao.mjs','motor.wasm'].map(nome=>({nome,bytes:3,sha256:createHash('sha256').update('abc').digest('hex')}))
  const mapa={versao:'v1.2.3',itens,ausentes:[]}
  const resposta=(url,corpo='abc',cors='*',tipo=url.endsWith('.wasm')?'application/wasm':'text/javascript; charset=utf-8')=>
    new Response(corpo,{headers:{'content-type':tipo,'access-control-allow-origin':cors}})
  const testar=alterar=>conferir(mapa,(url,opcoes)=>{
    assert.equal(opcoes.redirect,'manual')
    if(url.endsWith('/')||url.endsWith('index.html'))return new Response(null,{status:404})
    return url.endsWith('motor.wasm')?alterar(url):resposta(url)
  })
  assert.deepEqual(await testar(url=>resposta(url,'abc','https://lucrodebordo.jcem.pro')),[])
  const parcial={...mapa,itens:itens.slice(1),ausentes:['puro.mjs']}
  const falhas=await conferir(parcial,url=>url.endsWith('/')||url.endsWith('index.html')?new Response(null,{status:404}):resposta(url))
  assert.deepEqual(falhas,['Referência local incompleta — puro.mjs'])
  for(const alterar of [
    ()=>new Response(null,{status:302}),url=>resposta(url,'abc','*','text/html'),
    url=>resposta(url,'abc','https://outra.invalid'),url=>resposta(url,'abd'),
    url=>resposta(url,'ab'),url=>resposta(url,'abcd')
  ]){
    const falhas=await testar(alterar)
    assert.equal(falhas.length,1)
    assert.match(falhas[0],/\/v1\.2\.3\/motor\.wasm/)
  }
  assert.equal((await conferir(mapa,()=>new Response(null,{status:404}))).length,3)
  assert.equal((await conferir(mapa,()=>new Response('<html>'))).length,11)
})
