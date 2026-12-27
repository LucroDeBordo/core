/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Regressão da saída de produção. Uso: node scripts/test-core.mjs [--native caminho-da-biblioteca].
 * Falha sem WASM válido. A opção nativa requer Python 3 para carregar a ABI C.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import * as js from '../.cache/core-web/lucrodebordo-core-es2024-web.mjs'

const raiz = new URL('../.cache/core-web/',import.meta.url)
const wasm = readFileSync(new URL('lucrodebordo-core-wasm32-web.wasm',raiz))
const hash = createHash('sha256').update(wasm).digest('hex')
const motor = await js.iniciarWasm(wasm,true,hash)
await assert.rejects(js.iniciarWasm(wasm,true,'0'.repeat(64)),/Integridade/)
assert.equal((await js.iniciarWasm(wasm,false,'0'.repeat(64))).motor,'js')
assert.equal(motor.motor,'wasm')
const falha = await js.iniciarWasm(new ArrayBuffer(0))
assert.equal(falha.motor,'js')
await assert.rejects(js.iniciarWasm(new ArrayBuffer(0),true))
const vetores = []
/** Serialização JSON elimina apenas propriedades sem valor, como no transporte da ABI. */
function resposta(api,nome,entrada) {
  try { return { dados: JSON.parse(JSON.stringify(api[nome](...Array.isArray(entrada)?entrada:[entrada]))) } }
  catch (erro) { return { erro: erro.message } }
}
/** Compara valor ou diagnóstico exato, incluindo as ausências previstas. */
function conferir(operacao,entrada){
  const esperado=resposta(js,operacao,entrada)
  assert.deepEqual(resposta(motor,operacao,entrada),esperado,JSON.stringify({operacao,entrada}))
  const referencias=operacao==='projectMonth'?js.referenciasMensais(entrada[0]):undefined
  vetores.push({operacao,entrada,referencias,esperado})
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

// Conferir a API inteira sem substituir o algoritmo Rust pelo JS nas provas de paridade.
for(const nome of Object.keys(js).filter(n=>n!=='iniciarWasm')){
  assert.equal(typeof motor[nome],typeof js[nome])
  assert.equal(typeof falha[nome],typeof js[nome])
}
const valor=n=>({status:'ready',value:{numerator:String(n),denominator:'1'}})
const indisponivel={status:'unavailable',reason:'Pendente'}
const limites={maxInputLength:128,maxDigits:256}
const custos={fixedCosts:valor(500).value,usageCosts:valor(400).value,extraordinaryCosts:valor(0).value,fixedTaxes:valor(0).value}
const inicial=js.catalogo(), id=inicial.contextos[0].id
assert.ok(id)
inicial.contextos.pop()
assert.equal(js.catalogo().contextos.length,inicial.contextos.length+1)
for(const fixedCosts of [valor(0).value,valor(-1).value,valor(500).value]){
  for(const orcamento of [limites,{...limites,maxDigits:0}]){
    conferir('calculateOperatingCost',[{...custos,fixedCosts},orcamento])
    for(const n of [0,1000])conferir('calculateFinancialProjection',[{...custos,fixedCosts,contextId:id,period:'month',kind:'projection',
      creditedRevenue:valor(n).value,titheRate:{numerator:'1',denominator:'10'},revenueTaxRate:valor(0).value},orcamento])
  }
}
for(const n of [valor(0),valor(50000),valor(-355),indisponivel,{status:'ready',value:{numerator:'-1',denominator:'200'}}])conferir('exibir',n)
for(const mode of ['percent','amount'])for(const value of ['1','10,5','100','101','0','0,009','x'])
  for(const base of ['1000,05','0',undefined])conferir('previaPacto',[base,{mode,value}])
for(const byDistance of [true,false])for(const unit of ['km','day'])
  conferir('porDistancia',[{unit,byDistance,valuesByUnit:{km:{quantity:'5',price:'10'}}},'1200'])
for(const fixed of [true,false])conferir('budgetGroupAmount',[{excludedGroups:{fixed}},'fixed',indisponivel])
const d={...js.catalogo().projecao,revenue:'1000',assumption:'Teste',extraordinary:'0',fixedTaxes:'0',totalDistanceKm:'1000',taxMode:'off'}
const item={enabled:true,amount:'20',basis:'Oficina',covered:'5'}
const periodo='2026-12'
const args=[valor(500),valor(400),valor(0)]
for(const objetivo of [id,js.catalogo().contextos.at(-1).id,'inexistente']){
  for(const ajustes of [{},{revenue:'0'},{revenue:''},{revenue:'x'},{assumption:''},{taxMode:''},{fixedTaxes:''},
    {taxMode:'on',taxPercent:'101'},{taxMode:'on',taxPercent:'90'},{titheEnabled:false},{totalDistanceKm:'0'},
    {pledge:{mode:'percent',value:'0'}},{pledge:{mode:'amount',value:'29,34'}},{pledge:{mode:'amount',value:'20,00'}},{pledge:{mode:'percent',value:'25,99'}},
    {excludedGroups:{extraordinary:true,fixedTaxes:true},extraordinary:'',fixedTaxes:''},
    ...['', '5','21'].map(covered=>({extraordinaryByMonth:{[periodo]:{occurrences:{...item,covered}}}}))]){
    const rascunho={...d,...ajustes}
    const parametros=[objetivo,periodo,rascunho,...args]
    conferir('projectMonth',parametros)
    const p=js.projectMonth(...parametros)
    const distancia=[periodo,rascunho,...args,p]
    conferir('projectedKilometerCosts',distancia)
    if(p.status==='ready'){
      const km=js.projectedKilometerCosts(...distancia)
      for(const fora of ['20','100','0','0,012345'])
        conferir('precificar',[km,args[0],p,valor(100),fora])
      conferir('precificar',[km,args[0],p,valor(0)])
    }
  }
}
const mes=js.projectMonth(id,periodo,d,...args)
const km=js.projectedKilometerCosts(periodo,d,...args,mes)
const referencia=[km,args[0],{...mes,goal:valor(450)},valor(100),'20']
conferir('precificar',referencia)
assert.deepEqual(resposta(motor,'precificar',[km,args[0],mes,undefined,undefined]),resposta(js,'precificar',[km,args[0],mes,undefined,undefined]))
assert.equal(motor.precificar(...referencia).precos.semaforo.verde,'1,88')
const grade=js.defaults()
grade.salary.amount='2000.00'
grade.goals[0].value=25
js.activate(grade)
conferir('projectMonth',[id,periodo,d,...args])
assert.deepEqual(motor.projectMonth(id,periodo,d,...args).goal,valor(500))
js.activate(js.defaults())
assert.deepEqual(motor.projectMonth(id,periodo,d,...args),mes)
const longo={...d,revenue:'12345678901234567890'}
assert.throws(()=>motor.projectMonth(id,periodo,longo,...args),/orçamento nativo/)
assert.deepEqual((await js.iniciarWasm(wasm)).projectMonth(id,periodo,longo,...args),js.projectMonth(id,periodo,longo,...args))

const atributos={calculationId:'00000000-0000-4000-8000-000000000001',competence:'2026-12',exportedAt:'2026-12-01T00:00:00.000Z'}
const entrada={...js.createCalculationInputs(),grid:js.defaults()}
const salvo=js.writeCalculationFile(entrada,atributos)
assert.equal(salvo.status,'ready')
const lido=js.readCalculationFile(salvo.text)
assert.equal(lido.status,'preview')
assert.deepEqual(JSON.parse(js.writeCalculationFile(lido.inputs,atributos).text),JSON.parse(salvo.text))
assert.equal(js.readCalculationFile('{').status,'unavailable')
assert.equal(js.readCalculationFile(' '.repeat(js.maxCalculationFileBytes+1)).status,'unavailable')
if(process.argv[2]==='--wsl'){
  const resultado=spawnSync('wsl.exe',['-d','Ubuntu','--exec','python3','-B','scripts/test-native.py','.cache/core-native/lucrodebordo-core-x64-linux.so'],
    {input:JSON.stringify(vetores),encoding:'utf8',timeout:90000,windowsHide:true})
  if(resultado.error)throw resultado.error
  assert.equal(resultado.status,0,resultado.stderr)
  console.log('Ubuntu',resultado.stdout.trim())
}else if(process.argv[2]==='--msvc'){
  for(const t of ['i686','x86_64']){
    const teste=fileURLToPath(new URL('../.cache/core-rust/'+t+'-pc-windows-msvc/release/test-abi.exe',import.meta.url))
    const linhas=vetores.map(({operacao,entrada,referencias})=>JSON.stringify({operacao,entrada,referencias}))
    const resultado=spawnSync(teste,[],{input:linhas.join('\n')+'\n',encoding:'utf8',timeout:60000,maxBuffer:16*1024*1024,windowsHide:true})
    if(resultado.error)throw resultado.error
    assert.equal(resultado.status,0,resultado.stderr)
    const respostas=resultado.stdout.trim().split(/\r?\n/).map(s=>JSON.parse(s))
    assert.deepEqual(respostas,vetores.map(v=>v.esperado))
    console.log(t,respostas.length,'comparações JS/C MSVC validadas.')
  }
}else if(process.argv.length>2){
  assert.equal(process.argv[2],'--native')
  const leitor=fileURLToPath(new URL('test-native.py',import.meta.url))
  const nativo=spawnSync(process.env.PYTHON||'python',['-B',leitor,process.argv[3]],{input:JSON.stringify(vetores),encoding:'utf8',timeout:60000})
  if(nativo.error)throw nativo.error
  assert.equal(nativo.status,0,nativo.stderr)
  console.log(nativo.stdout.trim())
}
console.log(vetores.length,'comparações JS/WASM, rejeição, fallback e intercâmbio validados.')
