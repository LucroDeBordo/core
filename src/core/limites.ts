/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 */
import Decimal from 'decimal.js'
import type { ExactRational } from '../domain/exact'
import { parseSimulationInput } from '../components/simulation-input'

/** Cada consumidor recebe configuração independente sem alterar a precisão do motor. */
export const decimalRelatorio=()=>Decimal.clone({precision:280})
const D=decimalRelatorio()
export const exact=(v:ExactRational)=>new D(v.numerator).div(v.denominator)
const up=(v:Decimal)=>v.toDecimalPlaces(2,D.ROUND_CEIL)
export const read=(v:string)=>{
  const n=parseSimulationInput(v)
  return n.status==='provided'&&/^\d+(\.\d+)?$/.test(n.value)&&new D(n.value).gt(0)?new D(n.value):null
}

/** As duas exigências recaem sobre o mesmo repasse. Não somar km e tempo. */
export function thresholds(cost:Decimal,goal:Decimal,f:Decimal,distance:Decimal|null,hours:Decimal|null,trips:Decimal|null) {
  if(!f.gt(0)||!f.lte(1)) return null
  const unit=(base:Decimal|null)=>base?.gt(0)?[cost,cost.plus(goal)].map(v=>up(v.div(f.times(base)))):null
  const km=unit(distance),hour=unit(hours),ride=unit(trips)
  const cycle=(length:Decimal,minutes:Decimal)=>km&&hour&&length.gt(0)&&minutes.gt(0)?
    km.map((rate,i)=>up(D.max(rate.times(length),hour[i].times(minutes).div(60)))):null
  return {km,hour,ride,cycle}
}
