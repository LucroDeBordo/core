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

/** Contrato revisado por versão. A suíte parcial da FT-084 não é apta para homologação. */
function exigir(){
  const revisoes=new Map() // SHA-256 somente após revisão integral das evidências finais.
  const versao=require('../package.json').version
  const digest=revisoes.get(versao)
  assert.ok(digest,'Release bloqueada. Não há suíte integral de retrocompatibilidade e prova dos 15 destinos para '+versao)
  const pasta=path.join(raiz,'.cache','entrega',versao)
  const carregar=f=>{
    const p=path.join(pasta,f)
    assert.equal(fs.realpathSync.native(p),p)
    return fs.readFileSync(p)
  }
  const contrato=carregar('contrato.json')
  assert.equal(sha(contrato),digest)
  const aprovado=JSON.parse(contrato)
  assert.equal(aprovado.versao,versao)
  assert.equal(sha(carregar('suite.json')),aprovado.suite)
  const prova=carregar('paridade.json')
  assert.equal(sha(prova),aprovado.prova)
  conferir(JSON.parse(prova),aprovado,(alvo,nome)=>carregar(path.join(alvo,nome)))
}
module.exports={alvos,conferir,exigir}
if(require.main===module)exigir()
