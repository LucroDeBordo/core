/** MPL-2.0 · FT-043 · _RCF/dizimo.md · Extensão exclusiva da demonstração. */
import {semanaValida,type Semana} from './semana.ts'
export {contarSemana,diasPadrao} from './semana.ts'
import {formatAmount} from '../../src/components/format-amount'
import type {Metric, planningArithmetic} from '../../src/domain/planning-arithmetic'
import type {calculateFinancialProjection} from '../../src/domain/financial-result'
import type {CalculationInputs} from '../../src/calculation-inputs'

type Pacto={mode:'amount'|'percent',value:string}
type Base=Extract<ReturnType<typeof calculateFinancialProjection>,{status:'ready'}>
type Ok=Extract<Metric,{status:'ready'}>
const ready=(value:Ok['value']):Ok=>({status:'ready',value})
const zero=ready({numerator:'0',denominator:'1'})
const invalid=()=>({status:'unavailable',reason:'Informe uma oferta positiva em reais ou até 100% do repasse.'} as const)
const record=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&!Array.isArray(o)
export function valido(o:unknown):o is Pacto{
  if(!record(o)||Object.keys(o).length!==2||typeof o.value!=='string'||!/^\d{1,12}(,\d{1,2})?$/.test(o.value))return false
  const n=Number(o.value.replace(',','.'))
  return n>0&&(o.mode==='amount'||(o.mode==='percent'&&n<=100))
}

/** Prévia de entrada antes de existir um orçamento completo. Arredondar só ao exibir. */
export function previaPacto(base:string|undefined,p:Pacto){
  if(!valido(p))return null
  if(p.mode==='percent'&&(!base||base.length>128||!/^\d+(,\d+)?$/.test(base)))return null
  const [a,b='']=(p.mode==='amount'?'1':base!).split(',')
  const [c,d='']=p.value.split(',')
  const numerator=String(BigInt(a+b)*BigInt(c+d))
  const denominator='1'+'0'.repeat(b.length+d.length+(p.mode==='percent'?2:0))
  return formatAmount({numerator,denominator},2)
}

/** Subtotais brutos independentes de meta e de exclusão. Mapa efêmero de uma única projeção em lote. */
export function subtotal(lote:Map<string,Metric>|undefined,key:string,calcular:()=>Metric){
  if(!lote)return calcular()
  const salvo=lote.get(key)
  if(salvo)return salvo
  const valor=calcular()
  lote.set(key,valor)
  return valor
}

/** Mantém os racionais e os limites do motor. A oferta não altera a base do dízimo nem do IR. */
export function aplicarPacto(base:Base,pacto:Pacto|undefined,revenue:Ok,op:ReturnType<typeof planningArithmetic>['arithmetic']){
  const v=base.value
  if(!pacto)return {...base,value:{...v,pledge:zero.value,pledgeFixed:zero.value,pledgeRate:zero.value}}
  if(!valido(pacto))return invalid()
  const [integer,decimal='']=pacto.value.split(',')
  const input=ready({numerator:BigInt(integer+decimal).toString(),denominator:'1'+'0'.repeat(decimal.length)})
  const fixed=pacto.mode==='amount'?input:zero
  const rate=pacto.mode==='percent'?op('divide',input,ready({numerator:'100',denominator:'1'})):zero
  if(rate.status!=='ready')return rate
  const amount=pacto.mode==='percent'?op('multiply',revenue,rate):fixed
  if(amount.status!=='ready')return amount
  const total=op('add',ready(v.plannedTotalCost),amount)
  if(total.status!=='ready')return total
  const net=op('subtract',revenue,total)
  if(net.status!=='ready')return net
  const factor=op('subtract',ready(v.remainingRevenueFactor),rate)
  if(factor.status!=='ready')return factor
  const margin=revenue.value.numerator==='0'?v.margin:op('divide',net,revenue)
  return {...base,value:{...v,pledge:amount.value,pledgeFixed:fixed.value,pledgeRate:rate.value,
    plannedTotalCost:total.value,netProfit:net.value,remainingRevenueFactor:factor.value,margin}}
}

type Projection=CalculationInputs['projectionsByContext'][string]&{pledge?:Pacto,week?:Semana}
type Row={unit:string,byDistance?:true,valuesByUnit:{km?:{quantity:string}}}
export function porDistancia<T extends Row>(row:T,km:string){
  if(!row.byDistance||row.unit!=='km')return row
  return {...row,valuesByUnit:{...row.valuesByUnit,km:{...row.valuesByUnit.km,quantity:km}}}
}

/** O documento interno continua v16. Os vínculos ficam fora dele e apontam somente para linhas existentes. */
export const versao='estudo-cenarios-2', comSemana='estudo-cenarios-3'
export function separar(fields:CalculationInputs){
  const weeks:Record<string,Semana>={}
  const copy=structuredClone(fields),links:string[][]=[],pledges:Record<string,Pacto>={}
  for(const [id,d] of Object.entries(copy.projectionsByContext) as [string,Projection][]){
    if(d.week!==undefined){
      if(!semanaValida(d.week,d))return null
      weeks[id]=d.week
      delete d.week
    }
    if(d.pledge!==undefined){
      if(!valido(d.pledge))return null
      pledges[id]=d.pledge
      delete d.pledge
    }
  }
  for(const [profile,rows] of Object.entries(copy.usageExpensesByScenario)){
    for(const r of rows as (Row&{id:string})[]){
      if(r.byDistance!==undefined){
        if(r.byDistance!==true||r.unit!=='km'||!r.valuesByUnit.km)return null
        links.push([profile,r.id])
        delete r.byDistance
      }
    }
  }
  if(Object.keys(weeks).length)return {copy,extras:{links,pledges,weeks}}
  return {copy,extras:links.length||Object.keys(pledges).length?{links,pledges}:undefined}
}

/** Aplicar apenas ao preview já validado, nunca ao cálculo em edição. */
export function restaurar(input:CalculationInputs,extras:unknown,weekly=false){
  if(weekly){
    if(!record(extras)||!record(extras.weeks)||!Object.keys(extras.weeks).length)return false
    for(const [id,week] of Object.entries(extras.weeks)){
      if(!Object.hasOwn(input.projectionsByContext,id))return false
      const d:Projection=input.projectionsByContext[id]
      if(!semanaValida(week as Semana,d))return false
      d.week=week as Semana
    }
  }
  if(!record(extras)||Object.keys(extras).length!==(weekly?3:2)||!Array.isArray(extras.links)||!record(extras.pledges))return false
  for(const [id,p] of Object.entries(extras.pledges)){
    if(!Object.hasOwn(input.projectionsByContext,id)||!valido(p))return false
    const d:Projection=input.projectionsByContext[id]
    d.pledge=p
  }
  for(const link of extras.links){
    if(!Array.isArray(link)||link.length!==2||link.some(s=>typeof s!=='string'))return false
    const [key,id]=link
    if(!Object.hasOwn(input.usageExpensesByScenario,key))return false
    const r=input.usageExpensesByScenario[key].find(item=>item.id===id) as Row|undefined
    if(!r||r.byDistance||r.unit!=='km'||!r.valuesByUnit.km)return false
    r.byDistance=true
  }
  return true
}
