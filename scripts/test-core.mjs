/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Regressão da saída de produção. Uso: node scripts/test-core.mjs [--native caminho-da-biblioteca].
 * Falha sem WASM válido. A opção nativa requer Python 3 para carregar a ABI C.
 */
import {executarDados} from './referencia-dados.mjs'
import {registrar} from './prova-abi.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { iniciarWasm } from '../.cache/core-web/lucrodebordo-core-wasm-es2024-web.mjs'
import * as js from '../.cache/core-web/lucrodebordo-core-es2024-web.mjs'

const raiz = new URL('../.cache/core-web/',import.meta.url)
const wasm = readFileSync(new URL('lucrodebordo-core-wasm32-web.wasm',raiz))
const hash = createHash('sha256').update(wasm).digest('hex')
const motor = await iniciarWasm(wasm,true,hash)
assert.ok(motor.modulos)
assert.equal(typeof motor.readCalculationFile,'function')
assert.equal(WebAssembly.Module.imports(await WebAssembly.compile(wasm)).length,0)
const bytesBase=readFileSync(new URL('../testes/paridade-v1.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesBase).digest('hex'),'ecd9630c58ee8bdc321fbf832d769cdbc6babd4543114063b7d94e19dd86a1dd')
const {casos}=JSON.parse(gunzipSync(bytesBase))
assert.equal(casos.length,987)
await assert.rejects(js.iniciarWasm(wasm,true,'0'.repeat(64)),/Integridade/)
await assert.rejects(js.iniciarWasm(wasm,false,'0'.repeat(64)),/Integridade/)
assert.equal(motor.motor,'wasm')
await assert.rejects(js.iniciarWasm(new ArrayBuffer(0)))
await assert.rejects(js.iniciarWasm(new ArrayBuffer(0),true))
const vetores = []
const observados=[]
function observar(api,resultado){
 if(api===js&&process.argv[2]==='--integral')observados[vetores.length]=JSON.parse(JSON.stringify(resultado))
 return resultado
}
/** Serialização JSON elimina apenas propriedades sem valor, como no transporte da ABI. */
function resposta(api,nome,entrada) {
  try { return { dados: JSON.parse(JSON.stringify(api[nome](...Array.isArray(entrada)?entrada:[entrada]))) } }
  catch (erro) { return { erro: erro.message } }
}
/** Compara valor ou diagnóstico exato, incluindo as ausências previstas. */
function conferir(operacao,entrada){
  const esperado=observar(js,resposta(js,operacao,entrada))
  assert.deepEqual(resposta(motor,operacao,entrada),esperado,JSON.stringify({operacao,entrada}))
  const caso=casos[vetores.length]
  const dados=JSON.parse(JSON.stringify({operacao,entrada,esperado}))
  if(caso){
    const {id,grade,...referencia}=caso
    assert.equal(id,vetores.length+1)
    assert.deepEqual(dados,referencia,'Divergência da referência congelada no caso '+id)
    vetores.push({...dados,grade})
  }else vetores.push(dados)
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
const ausentes=Object.keys(js).filter(n=>n!=='iniciarWasm'&&typeof motor[n]!==typeof js[n])
const faltam=[]
// Objetos com métodos são operações explícitas na ABI por dados.
const porDados=new Set(['core_modelo.regrasCarro','ui_veiculo.regrasCarro','domain_planner_file_header.fileDateFields'])
const cobertos=new Set()
const constantes={}
let quantidade=0
for(const [grupo,ref] of Object.entries(js.modulos)){
 for(const [k,v] of Object.entries(ref)){
  const recebido=motor.modulos[grupo]?.[k]
  if(porDados.has(grupo+'.'+k)){
   assert.equal(typeof v,'object')
   assert.equal(typeof recebido,'function')
   quantidade++
   continue
  }
  if(!Object.hasOwn(motor.modulos[grupo]??{},k)||typeof recebido!==typeof v){faltam.push(grupo+'.'+k);continue}
  quantidade++
  if(typeof v!=='function'){
   assert.deepEqual(recebido,v,grupo+'.'+k)
   if(k!=='maxCalculationFileBytes'&&!(grupo==='ui_catalogo'&&['INITIAL_EVALUATION_CONTEXTS','INITIAL_WORK_SCHEDULES','INITIAL_FINANCIAL_OBJECTIVES','INITIAL_TIME_PARAMETERS','INITIAL_FINANCIAL_PARAMETERS','offerContexts'].includes(k))&&!(k==='contextos'&&['core_modelo','components_plan_snapshot'].includes(grupo)))(constantes[grupo]??={})[k]=v
  }else if(v===js[k])assert.equal(recebido,motor[k],grupo+'.'+k)
 }
}
console.log(quantidade,'membros de módulos transportados.',faltam.length,'pendentes.')
if(faltam.length)ausentes.push(...faltam)
if(ausentes.length)console.warn('Entrega bloqueada. API ainda sem paridade:',ausentes.length,'membros. Primeiros nomes:',ausentes.slice(0,4).join(', '))
if(process.argv[2]==='--integral')assert.deepEqual(ausentes,[],'API Rust incompleta')
for(const nome of Object.keys(motor).filter(n=>n!=='motor'))assert.equal(typeof motor[nome],typeof js[nome])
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
motor.activate(grade)
conferir('projectMonth',[id,periodo,d,...args])
assert.deepEqual(motor.projectMonth(id,periodo,d,...args).goal,valor(500))
js.activate(js.defaults())
motor.activate(motor.defaults())
assert.deepEqual(motor.projectMonth(id,periodo,d,...args),mes)
const longo={...d,revenue:'12345678901234567890'}
assert.equal(vetores.length,casos.length)
conferir('projectMonth',[id,periodo,longo,...args])
assert.deepEqual(js.defaults(),motor.defaults())
for(const chave of [id,'inexistente',js.catalogo().contextos.at(-1).id])conferir('referenciasMensais',chave)
const textos=new Set()
function coletar(v){
  if(v&&typeof v==='object')for(const [k,item] of Object.entries(v)){
    if((k==='reason'||k==='erro')&&typeof item==='string')textos.add(item)
    else coletar(item)
  }
}
for(const caso of casos)coletar(caso.esperado)
for(const mensagem of textos){
  assert.notEqual(js.diagnostico(mensagem,'en').codigo,'original')
  for(const idioma of ['pt-BR','en-US','xx'])conferir('diagnostico',[mensagem,idioma])
}
conferir('diagnostico',['Outro diagnóstico','en'])
assert.equal(motor.diagnostico('Informe de 0 a 20 folgas extras.','en').mensagem,'Enter between 0 and 20 extra days off.')
// Operações adicionais confrontadas com a execução soberana do TS.
const dado=x=>({status:'provided',value:String(x)})
const omitido={status:'not-provided',reason:'Sem valor'}
for(const custo of [dado(1),dado(0),omitido,{status:'assumed-zero',value:'0'}]){
 for(const ganho of [dado(0),dado('2.30'),omitido])conferir('calculateGreenMargin',[ganho,custo,limites])
 for(const n of [0,1,5]){
  const oferta={driverPayout:dado(n*5),pickupKm:dado(n),tripKm:dado(3*n),pickupMinutes:dado(4*n),tripMinutes:dado(7*n),rotaProCostPerKm:custo}
  conferir('calculateOfferCard',[oferta,limites])
  const {distanceKm,durationMinutes}=js.calculateOfferCard(oferta,limites)
  for(const policy of [{},{timeRatePerHour:dado(30)},{minimumCost:dado(5),maximumCost:dado(2)},{minimumCost:dado(2),maximumCost:dado(4),alreadyCountedCost:dado(1)},{alreadyCountedCost:omitido}]){
   const trecho={distanceKm:dado(n),durationMinutes:dado(n*3),variableCostPerKm:custo,policy}
   conferir('calculateReturnLeg',[trecho,limites])
   conferir('calculateOfferReturn',[{distanceKm,durationMinutes},trecho,limites])
  }
 }
}
for(const quantidade of ['','0','1,5','12','x']){
 for(const custo of [valor(10),indisponivel])conferir('monthlyReturnExpense',[custo,quantidade,limites])
 for(const basis of ['time','km'])conferir('monthlyDraftReturnExpense',[{distanceKm:'4',durationMinutes:'15',variableCostPerKm:'2',timeRatePerHour:'40',minimumCost:'',maximumCost:'',alreadyCountedCost:'2',basis,monthlyEquivalentReturns:quantidade},limites])
}
const seguro={id:'seguro',name:'Seguro',amount:'1200',enabled:true,period:'year'}
for(const periodo of ['day','week','month','year','inválido']){
 for(const linhas of [[],[seguro,seguro],[{...seguro,id:''}],[{...seguro,period:periodo}],[{...seguro,period:periodo,percentage:{enabled:true,baseName:'FIPE',baseAmount:'1000',rate:'5'}}]]){
  for(const cal of ['calendar-budget','outro'])conferir('monthlyFixedExpenseSubtotal',[linhas,cal,limites])
 }
}
for(const tipo of ['eletrico','plugin','combustao','hibrido']){
 const carro={tipo,fonte:'gasolina',preco:'5,5',rendimento:'10',tarifaKwh:'0,90',autonomia:'6',parcela:'50',fipe:'50000',depreciacao:'12',reserva:'sim',seguro:'1200',pneus:'2100',pneusKm:'40000',pneusBase:'ciclo'}
 for(const mudanca of [{},{reserva:'nao'},{depreciacao:''},{origemDep:'historico',fipeAnterior:'65000'},{origemDep:'historico',fipeAnterior:'25000'}])conferir('reservaMensal',{...carro,...mudanca})
 for(const km of ['','0','1250','1,5']){
  for(const troca of [{},{parcela:'100'},{autonomia:'0'},{preco:''}])conferir('previaEnergia',[{...carro,...troca},km])
  for(const seguroPeriodo of ['month','year','na'])conferir('custoEssencial',[{...carro,seguroPeriodo},'seguro',km,'calendar-budget'])
  conferir('custoEssencial',[carro,'pneus',km,'calendar-budget'])
 }
}

for(const unit of ['km','hour','trip','working-day','passage','event','outra']){
 const linha={id:'taxa',name:'Taxa',enabled:true,unit,valuesByUnit:{[unit]:{rate:'2,5',quantity:'7'}}}
 for(const linhas of [[],[linha],[linha,linha],[{...linha,id:''}],[{...linha,enabled:false}],[{...linha,valuesByUnit:{}}],[{...linha,valuesByUnit:{[unit]:{quantity:'1',rate:'x'}}}]]){
  conferir('monthlyUsageExpenseSubtotal',[linhas,'cenario',null,limites])
 }
}
for(const extra of [{},{opcional:null},{opcional:false},{opcional:0}]){
 const linha={unit:'km',byDistance:false,...extra}
 conferir('porDistancia',[linha,'3'])
 for(const api of [js,motor])assert.equal(Object.hasOwn(api.porDistancia(linha,'3'),'opcional'),Object.hasOwn(extra,'opcional'))
}
for(const op of ['createCalculationInputs','catalogo','defaults'])conferir(op,[])
assert.equal(motor.maxCalculationFileBytes,js.maxCalculationFileBytes)
observar(js,{dados:js.maxCalculationFileBytes})
vetores.push({operacao:'maxCalculationFileBytes',entrada:[],esperado:{dados:js.maxCalculationFileBytes}})
const personalizada=js.defaults()
personalizada.hours=[{id:'turno-b',value:8},{id:'turno-a',value:4}]
personalizada.goals=[{id:'alvo',value:30}]
js.activate(personalizada)
motor.activate(personalizada)
conferir('catalogo',[])
vetores.at(-1).grade=personalizada
js.activate(js.defaults())
motor.activate(motor.defaults())
// Cada diagnóstico das operações adicionais também deve ser localizável.
const anteriores=new Set(textos)
for(const caso of vetores)coletar(caso.esperado)
// O rascunho recém-criado contém reason vazio. Não inventar texto para esse campo.
assert.ok(textos.delete(''))
assert.deepEqual(js.diagnostico('','en'),{codigo:'original',idioma:'pt-BR',mensagem:'',parametros:{}})
conferir('diagnostico',['','en'])
for(const mensagem of textos){
 if(anteriores.has(mensagem))continue
 assert.notEqual(js.diagnostico(mensagem,'en').codigo,'original',mensagem)
 for(const idioma of ['pt-BR','en-GB','fr'])conferir('diagnostico',[mensagem,idioma])
}
const campo='Frota $& 🚖'
const taxa=campo+' — Taxa do custo indisponível; consulte o parâmetro original.'
conferir('diagnostico',[taxa,'EN-us'])
assert.equal(motor.diagnostico(taxa,'en').mensagem,campo+' — Cost rate unavailable. Check the original parameter.')
console.log(textos.size,'diagnósticos distintos da suíte verificados.')
// Saídas produzidas pelo ESM histórico. O teste não atualiza as referências.
const complemento=readFileSync(new URL('../testes/legado-adicional-v1.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(complemento).digest('hex'),'7ff47a4ae1f41ee6b2c31e6ec237694dca6151eaa4f12affab4ffe07bcf7a8e1')
const {extras,sha256:origem}=JSON.parse(gunzipSync(complemento))
assert.equal(origem,'692c9ae873a1b8e05ec5db122932aa84eeb060f78cc1700ea80ea7b02dde7130')
assert.equal(extras.length,424)
const adicionais=vetores.map((v,i)=>({id:i+1,...v})).slice(casos.length).filter(v=>v.operacao!=='diagnostico')
assert.deepEqual(adicionais,extras,'Divergência da referência histórica adicional')
console.log(casos.length+extras.length,'casos de retrocompatibilidade com a955a66.')
// Casos congelados incluem entradas inválidas e campos não aplicáveis que devem sumir.
const bytesVeiculos=readFileSync(new URL('../testes/veiculos-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesVeiculos).digest('hex'),'1243c9c40c0d4c9ba88e4cbda9192a553b40056d5b64c811b9f67bf938d88386')
const {veiculos,sha256:fonteVeiculos}=JSON.parse(gunzipSync(bytesVeiculos))
assert.equal(fonteVeiculos,origem)
assert.equal(veiculos.length,448)
assert.equal(veiculos.filter(v=>v.esperado.dados!==null).length,202)
for(const caso of veiculos){
  const {operacao,entrada,esperado}=caso
  const copia=structuredClone(entrada)
  assert.deepEqual(observar(js,{dados:js.configurarCarro(...entrada)}).dados,esperado.dados)
  assert.deepEqual(motor.configurarCarro(...entrada),esperado.dados,JSON.stringify(entrada))
  assert.deepEqual(entrada,copia)
  vetores.push({operacao,entrada,esperado})
}
console.log(veiculos.length,'configurações de veículo validadas com a955a66.')
// Ausência de chave e omissão do segundo argumento são observáveis na API legada.
const bytesAusencias=readFileSync(new URL('../testes/omissoes-veiculo-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesAusencias).digest('hex'),'6d7b5154164d97f05c03a1012c1deb1c2ae8db1a4d9bc37603cc9cf0e0408b4e')
const {casos:omissoes,despesas}=JSON.parse(gunzipSync(bytesAusencias))
assert.equal(omissoes.length,9566)
assert.equal(omissoes.filter(o=>o.esperado.dados!==null).length,2365)
assert.equal(new Set(omissoes.map(o=>o.campo)).size,40)
for(const [i,{campo,entrada,esperado}] of omissoes.entries()){
  if(campo==='sem competência')assert.equal(entrada.length,1)
  else assert.equal(Object.hasOwn(entrada[0],campo),false)
  const antes=structuredClone(entrada)
  for(const api of [js,motor]){
    assert.deepEqual(observar(api,{dados:api.configurarCarro(...entrada)}).dados,esperado.dados,'Omissão '+campo+' '+i)
    assert.deepEqual(entrada,antes)
  }
  vetores.push({operacao:'configurarCarro',entrada:entrada.length===1?entrada[0]:entrada,esperado})
}
assert.equal(despesas.length,618)
for(const [i,{operacao,entrada,esperado}] of despesas.entries()){
  for(const api of [js,motor]){
    const args=Array.isArray(entrada)?entrada:[entrada]
    assert.deepEqual(observar(api,{dados:api.modulos.ui_despesas[operacao](...args)}).dados,esperado.dados,operacao+' '+i)
    if(operacao!=='erroOpcionais')assert.deepEqual(api.modulos.core_modelo[operacao](...args),esperado.dados,operacao+' '+i)
  }
  vetores.push({operacao,entrada,esperado})
}
console.log(omissoes.length,'omissões e',despesas.length,'casos de despesas conferidos com a955a66.')
const cenariosLegados=readFileSync(new URL('../testes/projecoes-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(cenariosLegados).digest('hex'),'1aa2f8bb78edb9d7216f2065f3d0414426f23994b87dbdbc43775e82274c4aee')
const projecoes=JSON.parse(gunzipSync(cenariosLegados))
assert.equal(projecoes.sha256,origem)
assert.equal(projecoes.lista.length,393)
for(const [i,caso] of projecoes.lista.entries()){
 const {operacao,entrada,esperado}=caso
 for(const api of [js,motor])assert.deepEqual(observar(api,resposta(api,operacao,entrada)),esperado,'Projeção '+i)
 vetores.push(caso)
}
console.log(projecoes.lista.length,'projeções por jornada validadas com a955a66.')
const bytesArquivos=readFileSync(new URL('../testes/arquivos-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesArquivos).digest('hex'),'32aaf629a0e092b0daf82d818f7ebb7458bb973df51e3dba023e46c972b23969')
const arquivos=JSON.parse(gunzipSync(bytesArquivos))
assert.equal(arquivos.sha256,origem)
assert.equal(arquivos.casos.length,300)
for(const [i,caso] of arquivos.casos.entries()){
 const {operacao,entrada,esperado}=caso
 for(const api of [js,motor])assert.deepEqual(observar(api,resposta(api,operacao,entrada)),esperado,'Arquivo '+i)
 vetores.push({...caso,agora:Date.UTC(2026,11,26)})
}
console.log(arquivos.casos.length,'casos de arquivo conferidos, inclusive v1 a v16.')
const bytesMigracoes=readFileSync(new URL('../testes/migracoes-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesMigracoes).digest('hex'),'3f674d63f33421a95eef0996870f0f399382f11784ba85dd4472e4d911bf4b7a')
const migracoes=JSON.parse(gunzipSync(bytesMigracoes))
assert.equal(migracoes.length,2656)
assert.equal(migracoes.filter(t=>t.esperado.dados?.status==='unavailable').length,2516)
let parciais=0
for(const [i,{grupo,operacao,entrada,esperado,rotulo,alvo}] of migracoes.entries()){
 const chave=operacao+' '+i+' '+rotulo
 const args=operacao==='readCalculationFile'?[entrada]:entrada
 if(operacao==='restaurar'&&!esperado.dados.resultado&&esperado.dados.alteracoes.length)parciais++
 for(const api of [js,motor]){
  const copia=structuredClone(args)
  const alteracoes=[]
  if(api===js&&operacao==='restaurar'&&process.argv[2]==='--integral'){
   const vigiar=(obj,id,indice)=>new Proxy(obj,{set(t,k,v){
    alteracoes.push(indice===undefined?[k,id]:[k,id,indice])
    return Reflect.set(t,k,v)
   }})
   for(const [id,d] of Object.entries(copia[0].projectionsByContext))copia[0].projectionsByContext[id]=vigiar(d,id)
   for(const [id,itens] of Object.entries(copia[0].usageExpensesByScenario))itens.forEach((item,i)=>{itens[i]=vigiar(item,id,i)})
  }
  const dados=api.modulos[grupo][operacao](...copia)
  observar(api,{dados:operacao==='restaurar'?{resultado:dados,alteracoes}:dados})
  if(operacao==='restaurar'){
   assert.equal(dados,esperado.dados.resultado,chave)
   assert.deepEqual(copia[0],alvo,chave)
   assert.deepEqual(copia.slice(1),args.slice(1),chave)
   for(const [campo,id] of esperado.dados.alteracoes)if(campo!=='byDistance'){
    assert.equal(copia[0].projectionsByContext[id][campo],copia[1][campo==='week'?'weeks':'pledges'][id],chave)
   }
  }else{
   if(operacao==='separar'&&dados)assert.ok(Object.hasOwn(dados,'extras'),chave)
   if(dados?.status==='compatible-header')assert.ok(Object.isFrozen(dados.header),chave)
   assert.deepEqual(JSON.parse(JSON.stringify({dados})),esperado,chave)
   assert.deepEqual(copia,args,chave)
  }
 }
 vetores.push({operacao,entrada:args.length===1?args[0]:args,esperado,agora:Date.UTC(2026,11,26)})
}
assert.equal(parciais,7)
console.log(migracoes.length,'casos de migração, cabeçalhos e vínculos conferidos.')
const novosTextos=new Set(textos)
for(const caso of [...projecoes.lista,...arquivos.casos])coletar(caso.esperado)
for(const {esperado} of despesas)if(typeof esperado.dados==='string')textos.add(esperado.dados)
textos.delete('')
for(const mensagem of textos){
 if(novosTextos.has(mensagem))continue
 assert.notEqual(js.diagnostico(mensagem,'en').codigo,'original',mensagem)
 for(const idioma of ['pt-BR','en','fr'])conferir('diagnostico',[mensagem,idioma])
}
console.log(textos.size,'diagnósticos distintos com projeções, arquivos e despesas.')
observar(js,{dados:constantes})
vetores.push({operacao:'catalogosEstaticos',entrada:[],esperado:{dados:constantes}})
const bytesContratos=readFileSync(new URL('../testes/contratos-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesContratos).digest('hex'),'0b5ead94a3b8d9de067615b252baeeba53275dd0dfa7544ba19d6dad78b4a9cb')
const contratos=JSON.parse(gunzipSync(bytesContratos))
assert.equal(contratos.din.length,3)
assert.equal(contratos.casos.length,368)
const independente=await iniciarWasm(wasm)
const compartilhados=motor.modulos.core_modelo.contextos
for(const {entrada,esperado} of contratos.din){
  for(const api of [js,motor]){
    api.activate(entrada)
    for(const [k,v] of Object.entries(esperado.dados))assert.deepEqual(api.modulos.ui_catalogo[k],v,k)
    assert.deepEqual(api.modulos.components_plan_snapshot.contextos,esperado.dados.INITIAL_EVALUATION_CONTEXTS)
  }
  assert.equal(compartilhados,motor.modulos.ui_catalogo.INITIAL_EVALUATION_CONTEXTS)
  assert.deepEqual(independente.modulos.core_modelo.contextos,contratos.din[0].esperado.dados.INITIAL_EVALUATION_CONTEXTS)
  observar(js,{dados:Object.fromEntries(Object.keys(esperado.dados).map(k=>[k,js.modulos.ui_catalogo[k]]))})
  vetores.push({operacao:'catalogosGrade',entrada,esperado})
}
js.activate(js.defaults())
motor.activate(motor.defaults())
const descritor=Object.getOwnPropertyDescriptor(globalThis,'crypto')
const entropia=Array.from({length:16},(_,i)=>240+i)
try{
  Object.defineProperty(globalThis,'crypto',{value:{getRandomValues:a=>a.map((_,i)=>entropia[i])},configurable:true})
  for(const [i,{operacao,entrada,esperado}] of contratos.casos.entries()){
    const novo=operacao.startsWith('new')
    for(const api of [js,motor])for(const grupo of novo?['calculation_file','ui_arquivo','core_modelo']:['calculation_file']){
      assert.deepEqual(observar(api,resposta(api.modulos[grupo],operacao,entrada)),esperado,grupo+'.'+operacao+' '+i)
    }
    vetores.push({operacao:novo?operacao:'calculation_file.'+operacao,entrada:novo?entropia:entrada,esperado})
  }
}finally{Object.defineProperty(globalThis,'crypto',descritor)}
console.log('371 casos de catálogo, documento original e identificador conferidos.')
const bytesCriterios=readFileSync(new URL('../testes/criterios-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesCriterios).digest('hex'),'4ddb74fec3a138740d7f6e18075b5e05ed4cc002654f9306f366a97373343ce8')
const criterios=JSON.parse(gunzipSync(bytesCriterios))
assert.equal(criterios.length,2615)
for(const [i,{grupo,operacao,entrada,esperado}] of criterios.entries()){
  for(const api of [js,motor]){
    assert.deepEqual(observar(api,resposta(api.modulos[grupo],operacao,entrada)),esperado,grupo+'.'+operacao+' '+i)
    if(operacao==='extraordinaryItemCost')assert.deepEqual(resposta(api.modulos.core_modelo,operacao,entrada),esperado)
    if(operacao==='matchParameterScope'){
      const r=api.modulos[grupo][operacao](...Array.isArray(entrada)?entrada:[entrada])
      assert.ok(Object.isFrozen(r)&&(!r.scope||Object.isFrozen(r.scope)))
    }
  }
  vetores.push({operacao,entrada,esperado})
}
console.log(criterios.length,'casos de despesas, escopos e critérios de oferta validados.')
const bytesRetornos=readFileSync(new URL('../testes/retornos-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesRetornos).digest('hex'),'d24f8ede0ddc7d56b98435d298b58b691da98bf6e5b7d70f6e83dea6b96cf5cd')
const retornos=JSON.parse(gunzipSync(bytesRetornos))
assert.equal(retornos.length,1938)
assert.equal(retornos.filter(t=>t.esperado.erro).length,648)
for(const [i,{grupo,operacao,entrada,esperado}] of retornos.entries()){
  const args=Array.isArray(entrada)?[...entrada]:[entrada]
  if(grupo==='domain_management')args[0]=new Date(args[0])
  for(const api of [js,motor]){
    assert.deepEqual(observar(api,resposta(api.modulos[grupo],operacao,args)),esperado,grupo+'.'+operacao+' '+i)
    if(operacao==='inspectReturnDrafts'&&esperado.dados.status==='ready'){
      assert.equal(Object.getPrototypeOf(api.modulos[grupo][operacao](...args).drafts),null)
    }
  }
  vetores.push({operacao,entrada,esperado})
}
console.log(retornos.length,'casos de retorno, manutenção, edição de mistura e competência validados.')
const bytesCombustiveis=readFileSync(new URL('../testes/combustiveis-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesCombustiveis).digest('hex'),'ed6e9e25edd6084f2e34ae6109b78859d92d9fb6f0967b874e879f20edbf9193')
const combustiveis=JSON.parse(gunzipSync(bytesCombustiveis))
assert.equal(combustiveis.length,856)
for(const [i,{grupo,operacao,entrada,esperado}] of combustiveis.entries()){
  for(const api of [js,motor]){
    assert.deepEqual(observar(api,resposta(api.modulos[grupo],operacao,entrada)),esperado,grupo+'.'+operacao+' '+i)
    if(operacao==='resolveOperationalEthanol'){
      const r=api.modulos[grupo][operacao](entrada)
      assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.bindings)&&Object.isFrozen(r.costPerKm))
    }
  }
  vetores.push({operacao,entrada,esperado})
}
console.log(combustiveis.length,'casos de autonomia, combustível e mistura validados.')
const bytesFluxos=readFileSync(new URL('../testes/fluxos-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesFluxos).digest('hex'),'719dfbe10e3f2e2c51c0db01310afaadd6e56c64de75e0e96fc5c67f0fdcf3cb')
const fluxos=JSON.parse(gunzipSync(bytesFluxos))
assert.equal(fluxos.length,956)
assert.equal(fluxos.filter(t=>t.esperado.erro).length,21)
for(const [i,{grupo,operacao,entrada,esperado}] of fluxos.entries()){
  for(const api of [js,motor])assert.deepEqual(observar(api,resposta(api.modulos[grupo],operacao,entrada)),esperado,grupo+'.'+operacao+' '+i)
  vetores.push({operacao,entrada,esperado})
}
console.log(fluxos.length,'casos de fluxo, jornada e calendário validados.')
const bytesParcelas=readFileSync(new URL('../testes/parcelas-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesParcelas).digest('hex'),'f332674d70eb604c59d683cf68948d2a2eff34637d43ae0c48fd8ea8707aba1d')
const parcelas=JSON.parse(gunzipSync(bytesParcelas))
assert.equal(parcelas.length,1256)
assert.equal(parcelas.filter(t=>t.esperado.erro).length,0)
for(const [i,{grupo,operacao,entrada,esperado}] of parcelas.entries()){
  for(const api of [js,motor])assert.deepEqual(observar(api,resposta(api.modulos[grupo],operacao,entrada)),esperado,grupo+'.'+operacao+' '+i)
  vetores.push({operacao,entrada,esperado})
}
console.log(parcelas.length,'casos de inclusão de veículo validados.')
const bytesMetas=readFileSync(new URL('../testes/metas-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesMetas).digest('hex'),'ffbfc4b38e4035544107048ec18a3f70ba4fe520529744ecd1a7d10cc2537724')
const metas=JSON.parse(gunzipSync(bytesMetas))
assert.equal(metas.length,698)
assert.equal(metas.filter(t=>t.esperado.erro).length,0)
for(const [i,{grupo,operacao,entrada,esperado}] of metas.entries()){
  for(const api of [js,motor])assert.deepEqual(observar(api,resposta(api.modulos[grupo],operacao,entrada)),esperado,grupo+'.'+operacao+' '+i)
  vetores.push({operacao,entrada,esperado})
}
console.log(metas.length,'casos de objetivo de lucro mensal validados.')
const bytesTaxas=readFileSync(new URL('../testes/taxas-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesTaxas).digest('hex'),'fb0c4e363ce7edf1a9ae2a79ec9810be2b407becd769869bd3078b742d349d28')
const bytesDenominadores=readFileSync(new URL('../testes/denominadores-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesDenominadores).digest('hex'),'1c4c693e818a962bae552712c33039d47a3ce49f29884d097b2f068915e9dff2')
const taxas=[...JSON.parse(gunzipSync(bytesTaxas)),...JSON.parse(gunzipSync(bytesDenominadores))]
assert.equal(taxas.length,1452)
assert.equal(taxas.filter(t=>t.esperado.erro).length,0)
for(const [i,{grupo,operacao,entrada,esperado}] of taxas.entries()){
  for(const api of [js,motor]){
    const obtido={dados:api.modulos[grupo][operacao](...structuredClone(entrada))}
    assert.deepEqual(observar(api,obtido),esperado,grupo+'.'+operacao+' '+i)
    assert.ok(Object.isFrozen(obtido.dados))
    if(obtido.dados.status==='conditional')assert.ok(Object.isFrozen(obtido.dados.perMonth)&&Object.isFrozen(obtido.dados.perConnectedHour))
  }
  vetores.push({operacao,entrada,esperado})
}
console.log(taxas.length,'casos de indicadores por período validados.')
const bytesOrcamentos=readFileSync(new URL('../testes/orcamentos-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesOrcamentos).digest('hex'),'003c91d2dd2feb8ed844dd98301a09a34044554c028ae6cea828030b487a670f')
const politicas=JSON.parse(gunzipSync(bytesOrcamentos))
assert.equal(politicas.length,1196)
for(const [i,{operacao,entrada,esperado}] of politicas.entries()){
 for(const api of [js,motor])assert.deepEqual(observar(api,{dados:api[operacao](...structuredClone(entrada))}),esperado,operacao+' orçamento '+i)
 vetores.push({operacao,entrada,esperado})
}
console.log(politicas.length,'casos de precisão, omissões e diagnóstico financeiro.')
const limiteArquivo=readFileSync(new URL('../testes/tamanho-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(limiteArquivo).digest('hex'),'082a99af3d0e3228ff43d63e51fa04364f99bf2588313c1bfacdc9e72ef6f0fe')
const extremos=JSON.parse(gunzipSync(limiteArquivo))
assert.equal(extremos.length,4)
for(const {base,bytes,esperado} of extremos){
 const entrada=base+' '.repeat(bytes-Buffer.byteLength(base))
 for(const api of [js,motor])assert.deepEqual(observar(api,resposta(api,'readCalculationFile',entrada)),esperado)
 vetores.push({operacao:'readCalculationFile',entrada,esperado,agora:Date.UTC(2026,11,26)})
}
console.log('Arquivo de 8 MiB e rejeição do primeiro byte excedente verificados.')
const bytesDados=readFileSync(new URL('../testes/dados-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesDados).digest('hex'),'c170ec3000af9aa6b2109c1416456d0b5cf3051b714d5bb6f26661ee0235c8f1')
const explicitos=JSON.parse(gunzipSync(bytesDados))
assert.equal(explicitos.length,2032)
assert.equal(explicitos.filter(c=>c.esperado.erro).length,280)
for(const [i,c] of explicitos.entries()){
 const {grupo,operacao,entrada,esperado}=c
 for(const api of [js,motor])assert.deepEqual(observar(api,executarDados(api,c,api===js)),esperado,grupo+'.'+operacao+' '+i)
 cobertos.add(grupo+'.'+operacao)
 vetores.push({operacao,entrada,esperado})
}
assert.equal(cobertos.size,17)
for(const chave of porDados)assert.ok(cobertos.has(chave))
console.log(explicitos.length,'casos por dados, incluindo 280 erros históricos.')
const bytesFronteiras=readFileSync(new URL('../testes/fronteiras-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesFronteiras).digest('hex'),'2a847ca8ac652041fffe5c28bfd99308f559e43b2f0f7a7fe8b105ccabb4ce71')
const fronteiras=JSON.parse(gunzipSync(bytesFronteiras))
assert.equal(fronteiras.length,85)
for(const [i,c] of fronteiras.entries()){
 const {grupo,operacao,entrada,esperado}=c
 const direto=['exibir','budgetGroupAmount'].includes(operacao)
 for(const api of [js,motor])assert.deepEqual(observar(api,executarDados(api,c,api===js&&!direto)),esperado,grupo+'.'+operacao+' '+i)
 vetores.push({operacao,entrada:operacao==='exibir'?entrada[0]:entrada,esperado})
}
console.log(fronteiras.length,'fronteiras de frações calculadas, campos nulos e omitidos.')
const bytesModulos=readFileSync(new URL('../testes/modulos-a955a66.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesModulos).digest('hex'),'b48ca6e45a981befcd33a9393c254ed78822e6e22678b26078e1d97ea41b1cb2')
const auxiliares=JSON.parse(gunzipSync(bytesModulos)).casos
assert.equal(auxiliares.length,258)
for(const [i,{grupo,operacao,entrada,esperado}] of auxiliares.entries()){
  for(const api of [js,motor])assert.deepEqual(observar(api,resposta(api.modulos[grupo],operacao,entrada)),esperado,grupo+'.'+operacao+' '+i)
  vetores.push({operacao,entrada,esperado})
}
console.log(auxiliares.length,'casos adicionais dos módulos históricos validados.')
const bytesIdiomas=readFileSync(new URL('../testes/idiomas.json.gz',import.meta.url))
assert.equal(createHash('sha256').update(bytesIdiomas).digest('hex'),'52c13e445cf5da22715b0eeb47e0a88d7ab0a5628516a23b372f9e42f072076f')
const idiomas=JSON.parse(gunzipSync(bytesIdiomas))
assert.equal(idiomas.length,708)
for(const {entrada,esperado} of idiomas){
 for(const api of [js,motor])assert.deepEqual(observar(api,resposta(api,'diagnostico',entrada)),esperado,entrada.join(' / '))
 vetores.push({operacao:'diagnostico',entrada,esperado})
}
console.log(idiomas.length,'diagnósticos, parâmetros e textos livres conferidos.')
const atributos={calculationId:'00000000-0000-4000-8000-000000000001',competence:'2026-12',exportedAt:'2026-12-01T00:00:00.000Z'}
const entrada={...js.createCalculationInputs(),grid:js.defaults()}
const salvo=js.writeCalculationFile(entrada,atributos)
assert.equal(salvo.status,'ready')
assert.deepEqual(motor.writeCalculationFile(entrada,atributos),salvo)
assert.deepEqual(motor.readCalculationFile(salvo.text),js.readCalculationFile(salvo.text))
const lido=js.readCalculationFile(salvo.text)
assert.equal(lido.status,'preview')
assert.deepEqual(JSON.parse(js.writeCalculationFile(lido.inputs,atributos).text),JSON.parse(salvo.text))
assert.equal(js.readCalculationFile('{').status,'unavailable')
assert.equal(js.readCalculationFile(' '.repeat(js.maxCalculationFileBytes+1)).status,'unavailable')
if(process.argv[2]==='--integral'){
 assert.equal(quantidade,223)
 const bin=new WebAssembly.Module(wasm)
 assert.deepEqual(WebAssembly.Module.imports(bin),[])
 const abi=new WebAssembly.Instance(bin).exports
 assert.equal(abi.ldb_abi(),1)
 const decoder=new TextDecoder('utf8',{fatal:true})
 const resultados=vetores.map(({operacao,entrada,grade,agora})=>{
  const dados=Buffer.from(JSON.stringify({operacao,entrada,grade,agora}))
  const p=dados.length>8*1024*1024?abi.ldb_documento(dados.length):abi.ldb_entrada(dados.length)
  assert.ok(p)
  try{
   new Uint8Array(abi.memory.buffer,p,dados.length).set(dados)
   const n=abi.ldb_executar()
   assert.ok(n>0&&n<=56*1024*1024)
   return JSON.parse(decoder.decode(new Uint8Array(abi.memory.buffer,abi.ldb_saida(),n)))
  }finally{abi.ldb_liberar()}
 })
 const arquivo=nome=>fileURLToPath(new URL('lucrodebordo-core-'+nome,raiz))
 registrar('ts-es2024','Node '+process.version,[arquivo('es2024-web.mjs')],vetores,observados)
 registrar('wasm32-unknown-unknown','Node '+process.version,[arquivo('wasm-es2024-web.mjs'),arquivo('wasm32-web.wasm')],vetores,resultados)
}else if(process.argv[2]==='--corpus'||process.argv[2]==='--sha'){
  // A CI transporta os mesmos vetores já conferidos por TS e WASM, sem recalcular a referência.
  const dados=JSON.stringify(vetores)
  if(process.argv[2]==='--corpus')writeFileSync(new URL('../.cache/corpus.json',import.meta.url),dados,{flag:'wx'})
  console.log(vetores.length,'casos da ABI, SHA-256',createHash('sha256').update(dados).digest('hex'))
}else if(process.argv[2]==='--wsl'){
  const resultado=spawnSync('wsl.exe',['-d','Ubuntu','--exec','python3','-B','scripts/test-native.py','.cache/core-native/lucrodebordo-core-x64-linux.so','--saida'],
    {input:JSON.stringify(vetores),encoding:'utf8',timeout:90000,maxBuffer:64*1024*1024,windowsHide:true})
  if(resultado.error)throw resultado.error
  assert.equal(resultado.status,0,resultado.stderr)
  registrar('x86_64-unknown-linux-gnu','Ubuntu WSL',['.cache/core-native/lucrodebordo-core-x64-linux.so'],vetores,resultado.stdout)
  console.log('Ubuntu',vetores.length,'comparações JS/nativo validadas.')
}else if(process.argv[2]==='--linux-cross'){
  const raizLinux='.cache/linux-cross/sysroot/usr'
  const linhas=vetores.map(({operacao,entrada,grade,agora})=>JSON.stringify({operacao,entrada,grade,agora}))
  for(const [alvo,cpu,lib] of [
    ['armv7-unknown-linux-gnueabihf','arm','arm-linux-gnueabihf'],
    ['aarch64-unknown-linux-gnu','aarch64','aarch64-linux-gnu'],
    ['i686-unknown-linux-gnu','i386','i686-linux-gnu']
  ]){
    const pasta='.cache/core-native/'+alvo
    const comando=[raizLinux+'/bin/qemu-'+cpu+'-static','-L',raizLinux+'/'+lib,
      '-E','LD_LIBRARY_PATH='+pasta+':'+raizLinux+'/'+lib+'/lib',pasta+'/test-abi']
    const p=spawnSync('wsl.exe',['-d','Ubuntu','--exec',...comando],
      {input:linhas.join('\n')+'\n',encoding:'utf8',timeout:180000,maxBuffer:64*1024*1024,windowsHide:true})
    if(p.error)throw p.error
    assert.equal(p.status,0,alvo+' '+p.stderr)
    const saidas=p.stdout.trim().split(/\r?\n/).map(l=>JSON.parse(l))
    assert.equal(saidas.length,vetores.length)
    saidas.forEach((r,i)=>assert.deepEqual(r,vetores[i].esperado,alvo+' caso '+(i+1)))
    const arq=cpu==='i386'?'x86':cpu==='arm'?'arm32':'arm64'
    registrar(alvo,'QEMU user, WSL Ubuntu',[pasta+'/lucrodebordo-core-'+arq+'-linux.so'],vetores,saidas)
    console.log(alvo,saidas.length,'comparações da ABI via QEMU validadas.')
  }
}else if(process.argv[2]==='--msvc'){
  for(const t of ['i686','x86_64']){
    const teste=fileURLToPath(new URL('../.cache/core-rust/'+t+'-pc-windows-msvc/release/test-abi.exe',import.meta.url))
    const linhas=vetores.map(({operacao,entrada,grade,agora})=>JSON.stringify({operacao,entrada,grade,agora}))
    const resultado=spawnSync(teste,[],{input:linhas.join('\n')+'\n',encoding:'utf8',timeout:60000,maxBuffer:64*1024*1024,windowsHide:true})
    if(resultado.error)throw resultado.error
    assert.equal(resultado.status,0,resultado.stderr)
    const respostas=resultado.stdout.trim().split(/\r?\n/).map(s=>JSON.parse(s))
    assert.deepEqual(respostas,vetores.map(v=>v.esperado))
    registrar(t+'-pc-windows-msvc','Windows MSVC '+t,[teste.replace('test-abi.exe','lucrodebordo_core.dll')],vetores,respostas)
    console.log(t,respostas.length,'comparações JS/C MSVC validadas.')
  }
}else if(process.argv.length>2){
  assert.equal(process.argv[2],'--native')
  const leitor=fileURLToPath(new URL('test-native.py',import.meta.url))
  const nativo=spawnSync(process.env.PYTHON||'python',['-X','utf8','-B',leitor,process.argv[3]],{input:JSON.stringify(vetores),encoding:'utf8',timeout:60000})
  if(nativo.error)throw nativo.error
  assert.equal(nativo.status,0,nativo.stderr)
  console.log(nativo.stdout.trim())
}
console.log(vetores.length,'comparações JS/WASM, rejeição sem fallback e intercâmbio validados.')
