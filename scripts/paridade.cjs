// MPL-2.0 · LucroDeBordo/core · FT-084/085 · _RCF/distribuicao.md
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const raiz=path.resolve(__dirname,'..')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const alvos=['ts-es2024','wasm32-unknown-unknown',
  'i686-pc-windows-msvc','x86_64-pc-windows-msvc','aarch64-pc-windows-msvc',
  'i686-unknown-linux-gnu','x86_64-unknown-linux-gnu','aarch64-unknown-linux-gnu','armv7-unknown-linux-gnueabihf',
  'x86_64-apple-darwin','aarch64-apple-darwin',
  'armv7-linux-androideabi','aarch64-linux-android','i686-linux-android','x86_64-linux-android']

/** A matriz exige o mesmo conjunto de IDs e os bytes que serão distribuídos. */
function conferir(prova,contrato,ler){
  assert.equal(prova.revisao,contrato.revisao)
  assert.equal(prova.versao,contrato.versao)
  assert.equal(prova.suite,contrato.suite)
  assert.match(prova.suite,/^[0-9a-f]{64}$/)
  assert.deepEqual(prova.execucoes.map(e=>e.alvo).sort(),[...alvos].sort())
  assert.ok(contrato.ids.length>0&&new Set(contrato.ids).size===contrato.ids.length)
  for(const e of prova.execucoes){
    assert.equal(e.abi,1)
    assert.equal(e.suite,contrato.suite)
    assert.equal(e.delegacao,false)
    assert.match(e.ambiente,/\S/)
    assert.match(e.ferramenta,/\S/)
    assert.deepEqual(e.casos.map(c=>c.id).sort(),[...contrato.ids].sort(),e.alvo)
    assert.ok(e.casos.every(c=>c.estado==='aprovado'&&c.esperado===contrato.respostas[c.id]&&c.obtido===c.esperado&&/^[a-f0-9]{64}$/.test(c.obtido)))
    const arquivos=contrato.arquivos[e.alvo]
    // A integração distribuída com o módulo WASM também precisa de prova de integridade.
    const exigidas=e.alvo==='ts-es2024'?['.mjs']:e.alvo.startsWith('wasm')?['.mjs','.wasm']:
      e.alvo.includes('windows')?['.dll']:e.alvo.includes('apple')?['.dylib']:['.so']
    assert.equal(new Set(arquivos).size,arquivos.length)
    for(const ext of exigidas)assert.ok(arquivos.some(n=>n.endsWith(ext)),e.alvo+' sem '+ext)
    assert.deepEqual(e.artefatos.map(a=>a.nome).sort(),[...arquivos].sort())
    for(const a of e.artefatos){
      assert.match(a.nome,/^[\w-]+\.(?:mjs|dll|so|dylib|wasm)$/)
      const b=ler(e.alvo,a.nome)
      assert.ok(b.length>0)
      assert.equal(a.sha256,sha(b))
    }
  }
}

/** A lista só recebe o ZIP efetivamente inspecionado e a sua referência de casos. */
function exigir(contexto={}){
  const {nome,conferirPacote}=require('./pacote-core.cjs')
  const {assertRepositoryTarget,resolveRepositoryBoundary}=require('../.ia.rules/core/runtime/scripts/repository-boundary.js')
  const limite=resolveRepositoryBoundary(raiz)
  const seguro=f=>assertRepositoryTarget(limite,f)
  const versao=require('../package.json').version
  const registro=require('./homologacoes.json')[versao]
  assert.ok(registro,'Release bloqueada. Não há homologação dos 15 destinos para '+versao)
  const {event,payload={}}=contexto
  if(payload.version)assert.equal(payload.version,versao)
  const local=seguro(path.join('.cache','candidata-015','verificada',registro.revisao,nome))
  const arquivo=seguro(path.join('dist','releases','v'+versao,nome))
  const pacote=event==='assemble'||event==='prepare'?local:event==='verify'||event==='published'?arquivo:
    fs.existsSync(arquivo)?arquivo:local
  assert.ok(fs.existsSync(pacote),'Release bloqueada. Pacote homologado ausente.')
  const bytes=fs.readFileSync(pacote)
  conferirPacote(bytes,registro)
  if(event==='assemble'){
    assert.match(payload.commit,/^[a-f0-9]{40}$/)
    const saida='.ia.rules/cache/assembly/'+payload.commit+'/'+nome
    assert.deepEqual(payload.plan.files.map(a=>a.source),[saida])
    const destino=seguro(saida)
    fs.mkdirSync(path.dirname(destino),{recursive:true})
    if(!fs.existsSync(destino))fs.writeFileSync(destino,bytes,{flag:'wx'})
    assert.equal(sha(fs.readFileSync(seguro(saida))),registro.sha256)
  }
  return {versao,revisao:registro.revisao,sha256:registro.sha256,alvos:alvos.length}
}
module.exports={alvos,conferir,exigir}
if(require.main===module)console.log(exigir())
