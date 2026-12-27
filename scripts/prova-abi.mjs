// MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
// Comprovantes de ensaio. A homologação exige conferir de novo os bytes antes da entrega.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync,realpathSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const sha=b=>createHash('sha256').update(b).digest('hex')
const raiz=fileURLToPath(new URL('../',import.meta.url))
const cache=path.resolve(raiz,'.cache')
const ler=f=>{
 const p=realpathSync.native(f)
 assert.ok(p.startsWith(cache+path.sep))
 return readFileSync(p)
}
function ordenar(x){
 if(Array.isArray(x))return x.map(ordenar)
 if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordenar(x[k])]))
 return x
}
const digest=x=>sha(JSON.stringify(ordenar(x)))
const ferramenta=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',windowsHide:true}).trim()
export function registrar(alvo,ambiente,arquivos,vetores,respostas){
 assert.match(alvo,/^[\w-]+$/)
 const revisao=ferramenta('git',['rev-parse','HEAD'])
 assert.equal(ferramenta('git',['status','--porcelain','--untracked-files=all','--','src/core','scripts','testes','package.json','package-lock.json','src/domain','src/ui','src/components']), '', 'Árvore de cálculo alterada')
 const suite=sha(JSON.stringify(vetores))
 assert.equal(suite,readFileSync('testes/suite.sha256','utf8').trim())
 const dir=path.join(cache,'provas',revisao)
 mkdirSync(dir,{recursive:true})
 assert.equal(realpathSync.native(dir),dir)
 const artefatos=arquivos.map(f=>{
  const b=ler(f)
  return {nome:path.basename(f),bytes:b.length,sha256:sha(b)}
 })
 const lista=typeof respostas==='string'?respostas.trimEnd().split(/\r?\n/).map(l=>JSON.parse(l)):respostas
 assert.equal(lista.length,vetores.length)
 const casos=vetores.map(({esperado},i)=>{
  const id=i+1
  assert.deepEqual(lista[i],esperado,alvo+' caso '+id)
  return {id,estado:'aprovado',esperado:digest(esperado),obtido:digest(lista[i])}
 })
 const versao=alvo==='ts-es2024'?process.version:ferramenta('rustc',['-V'])
 const dados={revisao,alvo,ambiente,artefatos,abi:1,suite,ferramenta:versao,casos}
 const bytes=gzipSync(JSON.stringify(dados))
 const saida=path.join(dir,alvo+'-'+sha(bytes)+'.json.gz')
 try{writeFileSync(saida,bytes,{flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e;assert.equal(sha(ler(saida)),sha(bytes))}
 console.log('Prova por caso',alvo,casos.length,suite,sha(bytes))
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [alvo,ambiente,lib,saida]=process.argv.slice(2)
 registrar(alvo,ambiente,[lib],JSON.parse(ler('.cache/corpus.json')),ler(saida).toString('utf8'))
}
