// MPL-2.0 · LucroDeBordo/core · FT-085 · _RCF/distribuicao.md
// Seleção positiva. Apenas arquivos web de versões aprovadas no catálogo.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {extractZip}=require('../.ia.rules/core/runtime/scripts/archive')
const {assertRepositoryTarget:seguro}=require('../.ia.rules/core/runtime/scripts/repository-boundary')
const {exigir}=require('./paridade.cjs')
const sha=b=>createHash('sha256').update(b).digest('hex')
function montar(){
 const raiz=path.resolve(__dirname,'..')
 const cache=seguro(raiz,'.cache')
 fs.mkdirSync(cache,{recursive:true})
 const destino=fs.mkdtempSync(path.join(cache,'cdn-'))
 const versoes=[]
 const atual=exigir()
 for(const [v,registro] of Object.entries(require('./homologacoes.json'))){
  assert.match(v,/^\d+\.\d+\.\d+$/)
  const arquivo='lucrodebordo-core-v'+v+'.zip'
  const pacote=fs.readFileSync(seguro(raiz,'dist/releases/v'+v+'/'+arquivo))
  assert.equal(sha(pacote),registro.sha256)
  const tmp=fs.mkdtempSync(path.join(cache,'web-'))
  try{
   extractZip(pacote,tmp)
   const pasta=path.join(destino,'v'+v)
   fs.mkdirSync(pasta)
   const ler=n=>fs.readFileSync(seguro(raiz,path.join(tmp,'web',n)))
   const mapa=JSON.parse(ler('integridade.json'))
   assert.equal(mapa.versao,'v'+v)
   const nomes=new Set()
   for(const {nome,bytes,sha256} of mapa.itens){
    assert.match(nome,/^(?:types\/(?:[\w-]+\/)*[\w-]+\.d\.ts|lucrodebordo-core-(?:wasm-)?es2024-web\.(?:mjs|d\.mts)|lucrodebordo-core-wasm32-web\.wasm|api\.json|LICENCAS\.md)$/)
    assert.ok(!nomes.has(nome))
    nomes.add(nome)
    const b=ler(nome)
    assert.equal(b.length,bytes)
    assert.equal(sha(b),sha256)
    const saida=path.join(pasta,nome)
    fs.mkdirSync(path.dirname(saida),{recursive:true})
    fs.writeFileSync(saida,b,{flag:'wx'})
   }
   for(const nome of ['lucrodebordo-core-es2024-web.mjs','lucrodebordo-core-wasm-es2024-web.mjs','lucrodebordo-core-wasm32-web.wasm','LICENCAS.md','api.json'])assert.ok(nomes.has(nome))
   const indice=JSON.stringify({...mapa,publicado:true,revisao:registro.revisao},null,2)+'\n'
   fs.writeFileSync(path.join(pasta,'integridade.json'),indice,{flag:'wx'})
   versoes.push({versao:'v'+v,revisao:registro.revisao,sha256:sha(indice)})
  }finally{
   assert.ok(tmp.startsWith(cache+path.sep+'web-')&&fs.realpathSync.native(tmp)===tmp)
   fs.rmSync(tmp,{recursive:true})
  }
 }
 assert.ok(versoes.some(v=>v.versao==='v'+atual.versao))
 fs.writeFileSync(path.join(destino,'catalogo.json'),JSON.stringify({versoes})+'\n',{flag:'wx'})
 return destino
}
if(require.main===module)console.log(montar())
module.exports={montar}
