/** MPL-2.0 · FT-043 · Teste do motor efetivamente carregado pela página. */
import {readFileSync} from 'node:fs'
import {compileFunction} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const M=compileFunction(read('motor.js')+'\n'+read('interacoes.js')+'\nMotor.activate(grade);return {...Motor,amostra,contexto}')()
const profile=M.cenarios[1].id
const id=M.contexto(1,1,1)
const sim=d=>M.projetar(d,1,id)
const write=d=>M.writeCalculationFile(d.inputs,{calculationId:d.calculationId,competence:d.competence,exportedAt:new Date().toISOString()})
const pct=value=>({mode:'percent',value})

test('exemplo original, oferta percentual e fixa, com e sem dízimo',()=>{
  const d=M.amostra(),v=d.inputs.projectionsByContext[id]
  assert.equal(sim(d).lucro,'1.842,00')
  v.pledge=pct('2,5')
  let r=sim(d)
  assert.equal(r.parcelas[3],'482,00')
  assert.equal(r.parcelas[9],'120,50')
  assert.equal(r.lucro,'1.721,50')
  assert.equal(r.margem,'35,7')
  v.pledge={mode:'amount',value:'120,51'}
  assert.equal(sim(d).lucro,'1.721,49')
  v.titheEnabled=false
  assert.equal(sim(d).lucro,'2.203,49')
  v.revenue='0'
  assert.equal(sim(d).lucro,'-2.616,51')
  assert.equal(sim(d).margem,null)
})

test('prejuízo e fator zero preservam bases independentes',()=>{
  const d=M.amostra(),v=d.inputs.projectionsByContext[id]
  Object.assign(v,{revenue:'100',pledge:pct('80'),taxMode:'on',taxPercent:'10'})
  const r=sim(d)
  assert.equal(r.parcelas[3],'10,00')
  assert.equal(r.parcelas[6],'10,00')
  assert.equal(r.parcelas[9],'80,00')
  assert.equal(r.lucro,'-2.496,00')
  assert.equal(r.projection.value.remainingRevenueFactor.numerator,'0')
  v.pledge=pct('100')
  assert.equal(sim(d).lucro,'-2.516,00')
})

test('20 dias de 20 km/h e R$ 40/h, sem duplicar a quantidade do perfil',()=>{
  const d=M.amostra(),row=d.inputs.usageExpensesByScenario[profile][0]
  row.byDistance=true
  for(const [j,h] of [4,6,8,10].entries()){
    const k=M.contexto(j,1,1)
    Object.assign(d.inputs.projectionsByContext[k],{revenue:String(h*800),totalDistanceKm:String(h*400)})
    const r=M.projetar(d,1,k)
    assert.equal(r.lucro,['448,82','1.178,24','1.907,65','2.637,06'][j])
    assert.equal(r.parcelas[2],(h*120).toLocaleString('pt-BR')+',00')
    assert.equal(r.parcelas[3],h*80+',00')
    assert.equal(row.valuesByUnit.km.quantity,'1620')
  }
})

test('intercâmbio antigo, extensão e rejeição de valores ou vínculos adulterados',()=>{
  const d=M.amostra(),before=write(d)
  assert.equal(JSON.parse(before.text).kind,'planejador-cenarios-1')
  assert.equal(M.readCalculationFile(before.text).status,'preview')
  const v=d.inputs.projectionsByContext[id]
  v.pledge=pct('2,5')
  d.inputs.usageExpensesByScenario[profile][0].byDistance=true
  const file=write(d),a=JSON.parse(file.text)
  assert.equal(a.kind,'estudo-cenarios-2')
  const back=M.readCalculationFile(file.text)
  assert.equal(back.status,'preview')
  assert.equal(back.inputs.projectionsByContext[id].pledge.value,'2,5')
  assert.equal(back.inputs.usageExpensesByScenario[profile][0].byDistance,true)
  assert.equal(sim({...d,inputs:back.inputs}).lucro,'1.697,50')
  for(const invalid of ['0','-2','100,01','9,001','2e1','<script>']){
    a.extras.pledges[id].value=invalid
    assert.equal(M.readCalculationFile(JSON.stringify(a)).status,'unavailable')
  }
  a.extras.pledges[id].value='10'
  a.extras.links.push(a.extras.links[0])
  assert.equal(M.readCalculationFile(JSON.stringify(a)).status,'unavailable')
  a.extras.links=[['__proto__','missing']]
  assert.equal(M.readCalculationFile(JSON.stringify(a)).status,'unavailable')
})
