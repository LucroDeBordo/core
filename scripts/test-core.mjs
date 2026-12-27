/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Regressão da saída de produção. Uso: node scripts/test-core.mjs [--native caminho-da-biblioteca].
 * Falha sem WASM válido. A opção nativa requer Python 3 para carregar a ABI C.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import * as js from '../.cache/core-web/lucrodebordo-core-es2024-web.mjs'

const raiz = new URL('../.cache/core-web/',import.meta.url)
const wasm = readFileSync(new URL('lucrodebordo-core-wasm32-web.wasm',raiz))
const motor = await js.iniciarWasm(wasm,true)
assert.equal(motor.motor,'wasm')
const falha = await js.iniciarWasm(new ArrayBuffer(0))
assert.equal(falha.motor,'js')
await assert.rejects(js.iniciarWasm(new ArrayBuffer(0),true))
const vetores = []
/** Serialização JSON elimina apenas propriedades sem valor, como no transporte da ABI. */
function resposta(api,nome,entrada) {
  try { return { dados: JSON.parse(JSON.stringify(api[nome](entrada))) } }
  catch (erro) { return { erro: erro.message } }
}
/** Compara valor ou diagnóstico exato, incluindo as ausências previstas. */
function conferir(operacao,entrada){
  const esperado=resposta(js,operacao,entrada)
  assert.deepEqual(resposta(motor,operacao,entrada),esperado,JSON.stringify({operacao,entrada}))
  vetores.push({operacao,entrada,esperado})
}
for(const month of ['1900-02','2000-02','2024-02','2026-12','2027-01','2026-13','-']) {
  for(const days of [[1,2,3,4,5],[6,7],[1],[2,1],[],[2,2]]){
    for(const loss of [0,2,31]){
      const semana={month,days,loss,basis:{count:3,km:'1,000001',revenue:'123456789012345678901234567890,123456'}}
      conferir('contarSemana',semana)
      conferir('escalarSemana',semana)
    }
  }
}
const turnos={dias:'20',duracoes:[4,6,8,10],registros:[
  {dias:'2',horas:'6',km:'411,2',repasse:'820,93842'},
  {dias:'4',horas:'6',km:'2,313',repasse:'1,76'},
  {horas:'77',km:'0',repasse:'80'}]}
for(const extrapolar of [false,true])for(const opcoes of [{},{duracoes:[3]},{dias:'0'},{registros:[]},{dias:'1,5'},{duracoes:[0.01,6.25,24]},{registros:[{horas:'3',km:'x'}]}]){
  conferir('compararTurnos',{...turnos,extrapolar,...opcoes})
}
const validos={km:'950,123',repasse:'1280',inicio:'12500',fim:'13500',kmViagem:'5',porViagem:'14,439',
  kmHora:'19',porHora:'20',porKm:'2,2',volume:'2',rendimento:'12',valor:'70',preco:'5,73',viagens:'20',previstas:'240',horas:'5',observados:'3',dias:'21'}
for(const base of ['dia','periodo','mes','lote'])
  for(const distancia of ['total','odometro','ritmo','media','litros','gasto'])
    for(const receita of ['total','ritmo','media','tarifa'])
      for(const valores of [validos,{}, {...validos,viagens:'0',dias:'32',preco:'0',fim:'4',horas:'900'},
        {...validos,viagens:'2,4',horas:'',preco:'x',km:'0',repasse:'0'}])
        conferir('estimar',{base,distancia,receita,valores})

const atributos={calculationId:'00000000-0000-4000-8000-000000000001',competence:'2026-12',exportedAt:'2026-12-01T00:00:00.000Z'}
const entrada={...js.createCalculationInputs(),grid:js.defaults()}
const salvo=js.writeCalculationFile(entrada,atributos)
assert.equal(salvo.status,'ready')
const lido=js.readCalculationFile(salvo.text)
assert.equal(lido.status,'preview')
assert.deepEqual(JSON.parse(js.writeCalculationFile(lido.inputs,atributos).text),JSON.parse(salvo.text))
assert.equal(js.readCalculationFile('{').status,'unavailable')
assert.equal(js.readCalculationFile(' '.repeat(js.maxCalculationFileBytes+1)).status,'unavailable')
if(process.argv.length>2){
  assert.equal(process.argv[2],'--native')
  const leitor=fileURLToPath(new URL('test-native.py',import.meta.url))
  const nativo=spawnSync(process.env.PYTHON||'python',['-B',leitor,process.argv[3]],{input:JSON.stringify(vetores),encoding:'utf8',timeout:60000})
  if(nativo.error)throw nativo.error
  assert.equal(nativo.status,0,nativo.stderr)
  console.log(nativo.stdout.trim())
}
console.log(vetores.length,'comparações JS/WASM, rejeição, fallback e intercâmbio validados.')
