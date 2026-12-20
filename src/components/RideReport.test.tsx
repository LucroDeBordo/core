/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-020 · _RCF/gestao.md
 */
import {expect,it} from 'vitest'
import Decimal from 'decimal.js'
import {thresholds} from './RideReport'
const n=(s:string|number)=>new Decimal(s)

it('arredonda pisos de equilíbrio e meta para cima sem somar exigências',()=>{
  const r=thresholds(n(2496),n(1621),n('0.9'),n(1700),n(91),n(163))!
  expect(r.km?.map(v=>v.toFixed(2))).toEqual(['1.64','2.70'])
  expect(r.hour?.map(v=>v.toFixed(2))).toEqual(['30.48','50.27'])
  expect(r.ride?.map(v=>v.toFixed(2))).toEqual(['17.02','28.07'])
  expect(r.cycle(n(10),n(30))?.map(v=>v.toFixed(2))).toEqual(['16.40','27.00'])
  expect(r.cycle(n(1),n(60))?.map(v=>v.toFixed(2))).toEqual(['30.48','50.27'])
})
it('não cria parâmetros sem denominador positivo ou ciclo válido',()=>{
  expect(thresholds(n(100),n(10),n(0),n(10),n(1),n(1))).toBeNull()
  const r=thresholds(n(100),n(10),n(1),n(0),null,null)!
  expect(r.km).toBeNull()
  expect(r.ride).toBeNull()
  expect(r.hour).toBeNull()
  expect(r.cycle(n(2),n(5))).toBeNull()
})
