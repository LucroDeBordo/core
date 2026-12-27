// MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {alvos,conferir,exigir}=require('./paridade.cjs')
const bytes=Buffer.from('amostra de teste')
const hash=require('node:crypto').createHash('sha256').update(bytes).digest('hex')
const contrato={revisao:'revisao',versao:'0.0.1',suite:hash,ids:['erro','ausente'],respostas:{erro:hash,ausente:hash},arquivos:{}}
const prova={...contrato,execucoes:alvos.map(alvo=>{
  const nome=alvo==='ts-es2024'?'amostra.mjs':alvo.startsWith('wasm')?'amostra.wasm':alvo.includes('windows')?'amostra.dll':alvo.includes('apple')?'amostra.dylib':'amostra.so'
  contrato.arquivos[alvo]=alvo.startsWith('wasm')?[nome,'ponte.mjs']:[nome]
  return {alvo,suite:hash,abi:1,delegacao:false,ambiente:'simulado',ferramenta:'teste',
    artefatos:contrato.arquivos[alvo].map(nome=>({nome,sha256:hash})),casos:contrato.ids.map(id=>({id,estado:'aprovado',esperado:hash,obtido:hash}))}
})}
test('A validação de formato não concede homologação',()=>{
  conferir(prova,contrato,()=>bytes)
  assert.throws(()=>exigir({payload:{version:contrato.versao}}))
  const registro=require('./homologacoes.json')['0.1.15']
  assert.throws(()=>require('./pacote-core.cjs').conferirPacote(bytes,registro),/ZIP divergente/)
  assert.throws(()=>conferir(prova,contrato,()=>Buffer.from('outro binário')))
})
for(const [nome,alterar] of Object.entries({
  'alvo ausente':p=>p.pop(),
  'alvo repetido':p=>p[0]=p[1],
  'erro ignorado':p=>p[0].casos[0].estado='ignorado',
  'omissão não coberta':p=>p[1].casos.pop(),
  'duplicação':p=>p[2].casos[0]=p[2].casos[1],
  'outra suíte':p=>p[3].suite='outra',
  'fallback':p=>p[4].delegacao=true,
  'valor diferente':p=>p[5].casos[1].obtido='outro'
}))test(nome,()=>{
  const copia=structuredClone(prova)
  alterar(copia.execucoes)
  assert.throws(()=>conferir(copia,contrato,()=>bytes))
})
for(const [alvo,nomes] of [[1,['amostra.wasm']],[1,['ponte.mjs']],[0,['amostra.dll']],[2,['amostra.so']]]){
  test('Rejeita contrato incompleto para '+alvos[alvo]+' com '+nomes.join(', '),()=>{
    const revisao=structuredClone(contrato)
    const copia=structuredClone(prova)
    revisao.arquivos[alvos[alvo]]=nomes
    copia.execucoes[alvo].artefatos=nomes.map(nome=>({nome,sha256:hash}))
    assert.throws(()=>conferir(copia,revisao,()=>bytes))
  })
}
