// MPL-2.0 · LucroDeBordo/core · FT-084 e FT-085 · _RCF/distribuicao.md
// Uso local de ensaio: node scripts/pacote-core.cjs <revisão>. O hook só aceita o ZIP homologado.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {gzipSync,gunzipSync}=require('node:zlib')
const {execFileSync}=require('node:child_process')
const {createZipFromDirectory,extractZip}=require('../.ia.rules/core/runtime/scripts/archive.js')
const {assertRepositoryTarget,resolveRepositoryBoundary}=require('../.ia.rules/core/runtime/scripts/repository-boundary.js')
const {version:versao}=require('../package.json')
const raiz=path.resolve(__dirname,'..')
const fronteira=resolveRepositoryBoundary(raiz)
const caminho=(...n)=>assertRepositoryTarget(fronteira,path.join(...n))
const ler=(...n)=>fs.readFileSync(caminho(...n))
const sha=b=>createHash('sha256').update(b).digest('hex')
const json=o=>JSON.stringify(o,null,2)+'\n'
const nome='lucrodebordo-core-v'+versao+'.zip'
function gravar(f,b){
 const p=caminho(f)
 fs.mkdirSync(path.dirname(p),{recursive:true})
 if(fs.existsSync(p))assert.equal(sha(ler(f)),sha(b),f)
 else fs.writeFileSync(p,b,{flag:'wx'})
}
function conferirRevisao(revisao){
 assert.match(revisao,/^[0-9a-f]{40}$/)
 const git=(...args)=>execFileSync('git',args,{cwd:raiz,encoding:'utf8',windowsHide:true}).trim()
 git('merge-base','--is-ancestor',revisao,'HEAD')
 assert.equal(git('diff','--name-only',revisao,'--','src','testes','package-lock.json','scripts/build-core.mjs','scripts/build-rust.mjs','scripts/core-types.mjs','scripts/catalogo.mjs','scripts/test-core.mjs','scripts/prova-abi.mjs','scripts/referencia-dados.mjs','scripts/consolidar-provas.mjs'),'','Fontes diferentes das ensaiadas.')
}
/** Gera ensaio isolado. A autorização da release é externa a esta função. */
function preparar(revisao){
 conferirRevisao(revisao)
 const dir=path.join('.cache','candidata-015','verificada',revisao)
 const origem=(...p)=>ler(dir,...p)
 const mapa=JSON.parse(origem('matriz.json'))
 assert.equal(mapa.revisao,revisao)
 assert.equal(mapa.versao,versao)
 const base=fs.mkdtempSync(caminho('.cache','pacote-'))
 const pasta=path.relative(raiz,path.join(base,'produto'))
 const salvar=(n,b)=>gravar(path.join(pasta,n),b)
 const lista=JSON.parse(ler('.cache','core-web','integridade.json'))
 assert.equal(lista.versaoBase,versao)
 assert.equal(lista.abi,1)
 lista.itens=lista.itens.filter(i=>i.nome!=='.vite/license.md')
 for(const item of lista.itens){
  assert.match(item.nome,/^(?:types\/(?:[\w-]+\/)*[\w-]+\.d\.ts|lucrodebordo-core-(?:wasm-)?es2024-web\.(?:mjs|d\.mts)|lucrodebordo-core-wasm32-web\.wasm|api\.json|LICENCAS\.md)$/)
  const b=ler('.cache','core-web',item.nome)
  assert.equal(b.length,item.bytes)
  assert.equal(sha(b),item.sha256)
  salvar(path.join('web',item.nome),b)
 }
 salvar('web/integridade.json',json({...lista,versao:'v'+versao}))
 salvar('include/lucrodebordo.h',ler('src/core/rust/lucrodebordo.h'))
 salvar('matriz.json',origem('matriz.json'))
 salvar('provas/contrato.json',origem('contrato.json'))
 for(const f of ['suite','paridade'])salvar('provas/'+f+'.json.gz',gzipSync(origem(f+'.json'),{level:9}))
 for(const e of mapa.alvos){
  assert.match(e.alvo,/^[\w-]+$/)
  for(const a of e.artefatos){
   assert.match(a.nome,/^[\w-]+\.(dll|so|dylib|wasm|mjs)$/)
   const b=origem(e.alvo,a.nome)
   assert.equal(sha(b),a.sha256)
   if(/\.(wasm|mjs)$/.test(a.nome))assert.equal(sha(ler(pasta,'web',a.nome)),a.sha256)
   else salvar('nativo/'+a.nome,b)
  }
 }
 const itens=fs.readdirSync(caminho(pasta),{recursive:true,withFileTypes:true}).filter(i=>i.isFile()).map(i=>{
  const arquivo=path.relative(caminho(pasta),path.join(i.parentPath,i.name)).split(path.sep).join('/')
  const b=ler(pasta,arquivo)
  return {arquivo,bytes:b.length,sha256:sha(b)}
 }).sort((a,b)=>a.arquivo<b.arquivo?-1:1)
 salvar('manifesto.json',json({versao,revisao,abi:1,aliases:mapa.aliases,suite:mapa.suite,contrato:mapa.contrato,itens}))
 const zip=path.join(base,nome)
 createZipFromDirectory(caminho(pasta),zip)
 const bytes=fs.readFileSync(zip)
 const registro={revisao,contrato:mapa.contrato,suite:mapa.suite,sha256:sha(bytes)}
 conferirPacote(bytes,registro)
 gravar(path.join(dir,nome),bytes)
 console.log(json({versao,nome,bytes:bytes.length,itens:itens.length,...registro}))
}
/** Só extrai o conjunto íntegro de bytes aceito pelo supervisor. */
function conferirPacote(bytes,registro){
 assert.equal(sha(bytes),registro.sha256,'ZIP divergente')
 conferirRevisao(registro.revisao)
 fs.mkdirSync(caminho('.cache'),{recursive:true})
 const p=fs.mkdtempSync(caminho('.cache','conferencia-'))
 try{
  extractZip(bytes,p)
  const carregar=n=>ler(path.relative(raiz,p),n)
  const m=JSON.parse(carregar('manifesto.json'))
  assert.equal(m.versao,versao)
  assert.equal(m.revisao,registro.revisao)
  assert.equal(m.contrato,registro.contrato)
  assert.equal(m.suite,registro.suite)
  const itens=fs.readdirSync(p,{recursive:true,withFileTypes:true}).filter(i=>i.isFile()).map(i=>path.relative(p,path.join(i.parentPath,i.name)).split(path.sep).join('/'))
  assert.deepEqual(itens.sort(),['manifesto.json',...m.itens.map(i=>i.arquivo)].sort())
  for(const i of m.itens){
   const b=carregar(i.arquivo)
   assert.equal(b.length,i.bytes)
   assert.equal(sha(b),i.sha256)
  }
  assert.ok(carregar('include/lucrodebordo.h').equals(ler('src/core/rust/lucrodebordo.h')))
  const contrato=carregar('provas/contrato.json')
  assert.equal(sha(contrato),registro.contrato)
  const c=JSON.parse(contrato)
  assert.equal(c.versao,versao)
  assert.equal(c.revisao,registro.revisao)
  assert.equal(c.suite,registro.suite)
  const dados=f=>gunzipSync(carregar('provas/'+f+'.json.gz'),{maxOutputLength:128*1024*1024})
  assert.equal(sha(dados('suite')),c.suite)
  assert.equal(c.suite,ler('testes/suite.sha256').toString().trim())
  const prova=dados('paridade')
  assert.equal(sha(prova),c.prova)
  require('./paridade.cjs').conferir(JSON.parse(prova),c,(alvo,n)=>carregar((/\.(mjs|wasm)$/.test(n)?'web/':'nativo/')+n))
  const web=JSON.parse(carregar('web/integridade.json'))
  assert.equal(web.versao,'v'+versao)
  for(const i of web.itens)assert.equal(sha(carregar('web/'+i.nome)),i.sha256)
  return true
 }finally{
  assert.ok(p.startsWith(path.join(raiz,'.cache','conferencia-'))&&fs.realpathSync.native(p)===p)
  fs.rmSync(p,{recursive:true})
 }
}
module.exports={preparar,conferirPacote,nome}
if(require.main===module)preparar(process.argv[2])
