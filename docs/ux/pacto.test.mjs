/** MPL-2.0 · FT-043 · Teste do motor efetivamente carregado pela página. */
import {amostraAnterior} from './amostra-anterior.mjs'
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
  const d=amostraAnterior(M),v=d.inputs.projectionsByContext[id]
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
  const d=amostraAnterior(M),v=d.inputs.projectionsByContext[id]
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
  const d=amostraAnterior(M),row=d.inputs.usageExpensesByScenario[profile][0]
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
  const d=amostraAnterior(M),before=write(d)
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

/** FT-045 · Oráculo independente em centavos, com consumo em décimos de km/L. */
for(const [nome,dias,preco,porHora,consumo] of [
  ['base',20,4,40,68],['15 dias',15,4,40,68],['etanol a R$ 5',20,5,40,68],
  ['repasse de R$ 30/h',20,4,30,68],['8 km/L',20,4,40,80]
]){
  test('oferta 5% e dízimo 10% · '+nome,()=>{
    const d=amostraAnterior(M),x=d.inputs
    Object.assign(x.fuel.ethanol,{price:String(preco),efficiency:String(consumo/10).replace('.',',')})
    x.usageExpensesByScenario[profile][0].byDistance=true
    const lote=new Map(),lucros=[]
    for(const [j,h] of [4,6,8,10].entries()){
      const km=dias*h*20,b=dias*h*porHora
      const centavos=(85*b-101000-30*km)*consumo-1000*preco*km
      const esperado=Math.sign(centavos)*Math.floor((Math.abs(centavos)*2+consumo)/(2*consumo))
      for(const o of [0,1,2]){
        const k=M.contexto(j,o,1)
        Object.assign(x.projectionsByContext[k],{revenue:String(b),totalDistanceKm:String(km),pledge:pct('5')})
        const r=M.projetar(d,1,k,lote)
        assert.deepEqual(r,M.projetar(d,1,k))
        const valor=s=>Number(s.replaceAll('.','').replace(',',''))
        assert.equal(valor(r.lucro),esperado)
        assert.equal(valor(r.parcelas[3]),b*10)
        assert.equal(valor(r.parcelas[9]),b*5)
        assert.equal(valor(r.total)+esperado,b*100)
        if(o===1)lucros.push(r.lucro)
      }
    }
    assert.equal(lote.size,5)
    const back=M.readCalculationFile(write(d).text)
    assert.equal(back.status,'preview')
    for(const k of Object.keys(x.projectionsByContext)){
      const perfil=M.cenarios.findIndex(c=>c.id===JSON.parse(k)[0])
      assert.deepEqual(M.projetar({...d,inputs:back.inputs},perfil,k),M.projetar(d,perfil,k))
    }
    console.log(nome,lucros.join(' | '))
  })
}
test('a prévia arredonda meio centavo como o núcleo e distingue valor ausente de zero',()=>{
  assert.equal(M.previaPacto('0,10',pct('5')),'0,01')
  assert.equal(M.previaPacto('0,30',pct('5')),'0,02')
  assert.equal(M.previaPacto('',pct('5')),null)
  assert.equal(M.previaPacto('0',pct('5')),'0,00')
  assert.equal(M.previaPacto('',{mode:'amount',value:'99,99'}),'99,99')
  assert.equal(M.previaPacto('999999999999,99',pct('99,99')),'999.899.999.999,99')
})
test('exclusões individuais e perfis não compartilham valores líquidos',()=>{
  const d=amostraAnterior(M),lote=new Map()
  for(const perfil of [1,2,0]){
    for(const o of [0,1,2]){
      const k=M.contexto(1,o,perfil)
      d.inputs.projectionsByContext[k].excludedGroups={returns:true,fixed:o===0,usage:o===1}
      assert.deepEqual(M.projetar(d,perfil,k,lote),M.projetar(d,perfil,k))
    }
  }
  const primeiro=sim(d)
  d.inputs.fixedExpensesByScenario[profile][0].amount='900'
  assert.notEqual(M.projetar(d,1,id,new Map()).lucro,primeiro.lucro)
})

test('a nova amostra não cria provisão genérica',()=>{
  const d=M.amostra()
  assert.equal(sim(d).lucro,'2.328,00')
  assert.ok(Object.values(d.inputs.usageExpensesByScenario).every(rows=>rows.length===0))
  assert.ok(M.readCalculationFile(write(d)))
})
