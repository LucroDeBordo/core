/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-085 · _RCF/distribuicao.md
 * Ensaio de histórico local. Não aciona release ou Pages.
 */
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const raiz=fileURLToPath(new URL('../',import.meta.url))
const versao=/^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/
const soma=b=>createHash('sha256').update(b).digest('hex')
const web=['lucrodebordo-core-wasm-es2024-web.mjs','lucrodebordo-core-wasm-es2024-web.d.mts','api.json','LICENCAS.md','lucrodebordo-core-es2024-web.mjs','lucrodebordo-core-es2024-web.d.mts','lucrodebordo-core-wasm32-web.wasm']
function conferirCaminho(p){
  assert.equal(realpathSync.native(p),p)
  const st=lstatSync(p)
  assert.ok(st.isDirectory()||st.isFile()&&st.nlink===1,p)
}
function lerInventario(dir,origem=false){
  conferirCaminho(dir)
  const lista=new Map()
  function visitar(p,prefixo){
    for(const item of readdirSync(p,{withFileTypes:true})){
      const abs=join(p,item.name)
      conferirCaminho(abs)
      const nome=prefixo+item.name
      if(item.isDirectory()){
        assert.ok(/^types(?:\/[\w-]+)*$/.test(nome)||origem&&nome==='.vite',nome)
        visitar(abs,nome+'/')
      }else{
        assert.ok(item.isFile(),nome)
        lista.set(nome,readFileSync(abs))
      }
    }
  }
  visitar(dir,'')
  const mapa=JSON.parse(lista.get('integridade.json'))
  assert.equal(mapa.abi,1)
  const vistos=new Set(['integridade.json'])
  for(const {nome,bytes,sha256} of mapa.itens){
    assert.ok(web.includes(nome)||/^types\/(?:[\w-]+\/)*[\w-]+\.d\.ts$/.test(nome)||origem&&nome==='.vite/license.md',nome)
    assert.ok(!vistos.has(nome),nome)
    vistos.add(nome)
    const b=lista.get(nome)
    assert.equal(b?.length,bytes,nome)
    assert.equal(soma(b),sha256,nome)
  }
  assert.equal(vistos.size,lista.size)
  if(!origem){
    assert.ok(versao.test(mapa.versao))
    assert.equal(mapa.publicado,false)
  }
  const ausentes=[...web,'types/core/index.d.ts'].filter(nome=>!lista.has(nome))
  return {lista,mapa,ausentes}
}

function inventario(dir,origem=false){
  const dados=lerInventario(dir,origem)
  assert.equal(dados.ausentes.length,0,'Inventário incompleto: '+dados.ausentes.join(', '))
  return dados
}

/** Lê o inventário local sem criar, substituir ou promover versões. */
export function referencia(v){
  assert.match(v,versao)
  const cache=resolve(raiz,'.cache')
  conferirCaminho(cache)
  const historico=join(cache,'ensaio-cdn')
  conferirCaminho(historico)
  const {mapa,ausentes}=lerInventario(join(historico,v))
  assert.equal(mapa.versao,v)
  return {...mapa,ausentes}
}

/** Publica apenas no espelho de ensaio, depois de verificar também o histórico. */
export function preparar(cache,v){
  assert.match(v,versao)
  conferirCaminho(cache)
  const {lista,mapa}=inventario(join(cache,'core-web'),true)
  const historico=join(cache,'ensaio-cdn')
  if(!existsSync(historico))mkdirSync(historico)
  conferirCaminho(historico)
  for(const nome of readdirSync(historico)){
    assert.match(nome,versao)
    assert.equal(inventario(join(historico,nome)).mapa.versao,nome)
  }
  // LICENCAS.md já agrega o aviso gerado pelo Vite. Não expor pastas de ferramenta.
  mapa.itens=mapa.itens.filter(i=>i.nome!=='.vite/license.md')
  const registro=Buffer.from(JSON.stringify({...mapa,versao:v,publicado:false},null,2)+'\n')
  const destino=join(historico,v)
  if(existsSync(destino)){
    assert.deepEqual(readFileSync(join(destino,'integridade.json')),registro,'Versão imutável')
    return destino
  }
  const tmp=mkdtempSync(join(cache,'preparo-cdn-'))
  for(const {nome} of mapa.itens){
    const p=join(tmp,nome)
    mkdirSync(dirname(p),{recursive:true})
    writeFileSync(p,lista.get(nome),{flag:'wx'})
  }
  writeFileSync(join(tmp,'integridade.json'),registro,{flag:'wx'})
  inventario(tmp)
  renameSync(tmp,destino)
  return destino
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  assert.equal(process.argv.length,3,'Uso: node scripts/ensaio-cdn.mjs vX.Y.Z')
  console.log(preparar(resolve(raiz,'.cache'),process.argv[2]))
}
