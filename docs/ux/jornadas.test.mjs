/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-040 · _RCF/jornadas.md
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { compararTurnos } from './jornadas.ts'

const dia = { dias:'1', horas:'6', km:'120', repasse:'240' }
const simular = (registros, opcoes = {}) => compararTurnos({ registros, dias:'20', duracoes:[4,6,8,10], extrapolar:true, ...opcoes })

test('6 h observadas não geram outros cenários sem autorização', () => {
  const resultados = simular([dia],{extrapolar:false})
  assert.deepEqual(resultados.map(x=>x?.revenue), [undefined,'4800',undefined,undefined])
})
test('produção proporcional por exposição, não por metas ou lucro', () => {
  const r = simular([dia])
  assert.deepEqual(r.map(x=>x.revenue), ['3200','4800','6400','8000'])
  assert.deepEqual(r.map(x=>x.totalDistanceKm), ['1600','2400','3200','4000'])
  assert.equal(r[1].metodo,'Mesma duração')
  assert.equal(r[3].metodo,'Ritmo constante')
})
test('dias desiguais e grupos da mesma duração têm pesos corretos', () => {
  const amostras = [dia,{...dia,dias:'3',repasse:'360'}, {...dia,horas:'4',repasse:'300'}]
  const r = simular(amostras)
  assert.equal(r[0].revenue,'6000')
  assert.equal(r[1].revenue,'3000')
  assert.equal(r[2].revenue,'5142,857143')
  assert.deepEqual(r,simular(amostras.reverse()))
})
test('período sem duração diária exige extrapolação, inclusive na duração selecionada', () => {
  const base = [{km:'1500',repasse:'3000',horas:'100'}]
  assert.ok(simular(base,{extrapolar:false}).every(x=>x===null))
  assert.equal(simular(base,{duracoes:[7.5]})[0].revenue,'4500')
})
test('preserva zeros medidos e rejeita bases inválidas ou mês impossível', () => {
  assert.equal(simular([{...dia,repasse:'0'}])[2].revenue,'0')
  for (const item of [{horas:'25'},{horas:'0'},{km:'-2'},{dias:'1.5'},{repasse:''}])
    assert.throws(()=>simular([{...dia,...item}]))
  assert.throws(()=>simular([]))
  assert.throws(()=>simular([dia],{limite:28,dias:'29'}))
})

test('memória mantém a duração decimal e as duas bases de tempo para a revisão', () => {
  const r = simular([dia],{duracoes:[7.5]})[0]
  assert.equal(r.memoria,'Ritmo constante · 120 km e R$ 240 em 6 h · fator = 20 dias × 7,5 h/d ÷ 6 h')
  assert.equal(r.revenue,'6000')
  assert.equal(r.totalDistanceKm,'3000')
})
