/** MPL-2.0 · FT-047 · Teste do motor efetivamente carregado pela página. */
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


const month='2026-12', dias=[1,2,3,4,5,6,7]
const semana=(days,loss=0)=>({month,days,loss,basis:{count:20,km:'2400',revenue:'4800'}})
test('127 seleções não vazias em 24 meses, inclusive fevereiro bissexto',()=>{
  for(const year of [2026,2028])for(let m=1;m<=12;m++){
    const mes=year+'-'+String(m).padStart(2,'0'),frequencias=Array(8).fill(0)
    for(let dt=new Date(mes+'-01T12:00Z');dt.getUTCMonth()===m-1;dt.setUTCDate(dt.getUTCDate()+1))frequencias[dt.getUTCDay()||7]++
    for(let mask=1;mask<=127;mask++){
      const days=dias.filter(n=>mask&(1<<(n-1)))
      const r=M.contarSemana({days,month:mes,loss:1})
      assert.equal(r.efetivos,days.reduce((a,n)=>a+frequencias[n],0)-1)
    }
  }
})
test('mesma frequência, dias diferentes, folgas, feriados e fim do mês',()=>{
  for(const [days,expected] of [[[6,7],8],[[2,3],10],[dias.slice(0,5),23],[dias,31]]){
    assert.equal(M.contarSemana(semana(days)).efetivos,expected)
  }
  assert.equal(M.contarSemana(semana(dias.slice(0,5),3)).efetivos,20)
  assert.equal(M.contarSemana({...semana(dias),month:'2028-02'}).efetivos,29)
})
test('não presume escala nem projeta com zero dias de produção',()=>{
  for(const days of [[],[1,1],[8],[0],[2.5],[3,2],['1']])assert.throws(()=>M.contarSemana(semana(days)))
  for(const loss of [-1,0.5,9,'1'])assert.throws(()=>M.contarSemana(semana([6,7],loss)))
  assert.throws(()=>M.contarSemana({...semana(dias),month:'2026-13'}))
  assert.equal(M.contarSemana(semana([6,7],8)).efetivos,0)
  assert.throws(()=>M.escalarSemana(semana([6,7],8)))
})
test('escala altera produção, km, etanol e contribuições, mantendo os fixos e a base',()=>{
  const d=amostraAnterior(M),x=d.inputs.projectionsByContext[id]
  d.inputs.usageExpensesByScenario[profile][0].byDistance=true
  x.pledge={mode:'percent',value:'5'}
  for(const [week,net] of [[semana(dias.slice(0,5),3),'938,24'],[semana([6,7]),'-230,71'],[semana([2,3]),'-35,88'],[semana(dias.slice(0,5),3),'938,24']]){
    Object.assign(x,{week},M.escalarSemana(week))
    const r=sim(d)
    assert.equal(r.lucro,net)
    assert.equal(r.parcelas[1],'1.010,00')
    assert.equal(x.week.basis.count,20)
    const f=write(d)
    assert.equal(JSON.parse(f.text).kind,'estudo-cenarios-3')
    const back=M.readCalculationFile(f.text)
    assert.equal(back.status,'preview')
    assert.deepEqual(back.inputs.projectionsByContext[id].week,week)
    assert.equal(sim({...d,inputs:back.inputs}).lucro,net)
    assert.equal(sim({...d,competence:'2027-01'}).status,'unavailable')
    const raw=JSON.parse(f.text)
    raw.extras.weeks[id].basis.count=12
    assert.equal(M.readCalculationFile(JSON.stringify(raw)).status,'unavailable')
  }
})
test('arquivos anteriores conservam os totais sem adivinhar dias',()=>{
  const d=amostraAnterior(M),f=write(d)
  const back=M.readCalculationFile(f.text)
  assert.equal(back.inputs.projectionsByContext[id].week,undefined)
  assert.equal(sim({...d,inputs:back.inputs}).lucro,'1.842,00')
})

test('domingo abre a semana e sábado encerra, sem mudar a identidade ISO dos dias',()=>{
  assert.deepEqual(M.ordemSemana,[7,1,2,3,4,5,6])
  assert.deepEqual(M.diasPadrao,[1,2,3,4,5])
  assert.equal(M.contarSemana(semana(M.diasPadrao)).previstos,23)
  assert.equal(M.contarSemana(semana([7])).previstos,4)
  assert.equal(M.contarSemana(semana([6])).previstos,4)
})
