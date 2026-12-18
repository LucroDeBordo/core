/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-022 · _RCF/cenarios.md · demonstração isolada
 */
import Decimal from 'decimal.js'
import * as base from '../../src/domain/defaults'
import {INITIAL_SCENARIOS as profiles} from '../../src/domain/initial-scenarios'
import {createEvaluationContexts} from '../../src/domain/contexts'
import type {EvaluationContext,WorkSchedule,FinancialObjective} from '../../src/domain/scenario'
import type {NumericParameter} from '../../src/domain/model'
export * from '../../src/domain/defaults'
export * from '../../src/domain/initial-scenarios'
export {offerPolicyFor} from '../../src/components/offer-context'
export type {OfferPolicy} from '../../src/components/offer-context'

/** Identidades estáveis do estudo. Nunca usar a posição para vincular lançamentos. */
export const slots=(prefix:string,legacy:string[])=>Array.from({length:12},(_,i)=>legacy[i]??prefix+i)
export const hIds=slots('demo-h-',base.INITIAL_WORK_SCHEDULES.map(s=>s.id))
export const gIds=slots('demo-g-',base.INITIAL_FINANCIAL_OBJECTIVES.map(s=>s.id))
export const defaults=()=>({
  hours:[4,6,8,10].map((value,i)=>({id:hIds[i],value})),
  goals:[15,100,200].map((value,i)=>({id:gIds[i],value})),
  cycle:{km:'',minutes:''}, salary:{amount:'1621.00',month:'2026',checked:''}
})
export type Grid=ReturnType<typeof defaults>
export const label=(pct:number)=>String(pct).replace('.',',')+'% · '+new Decimal(pct).div(100).toString().replace('.',',')+'S'
export const INITIAL_WORK_SCHEDULES:WorkSchedule[]=[]
export const INITIAL_FINANCIAL_OBJECTIVES:FinancialObjective[]=[]
export const INITIAL_FINANCIAL_PARAMETERS:NumericParameter[]=[]
export const INITIAL_TIME_PARAMETERS:NumericParameter[]=[]
export const INITIAL_EVALUATION_CONTEXTS:EvaluationContext[]=[]
export const offerContexts:{id:string;scenarioId:string;label:string}[]=[]

/** Atualiza somente as listas privadas da janela de demonstração. Os catálogos do produto são imutáveis. */
export function activate(grid:Grid){
  const {hours,goals,salary}=grid
  const times=base.INITIAL_TIME_PARAMETERS, finance=base.INITIAL_FINANCIAL_PARAMETERS
  const duration=times.find(p=>p.id==='time-hours-medium')!
  const fraction=finance.find(p=>p.id==='finance-goal-full')!
  INITIAL_WORK_SCHEDULES.length=INITIAL_FINANCIAL_OBJECTIVES.length=INITIAL_TIME_PARAMETERS.length=0
  INITIAL_FINANCIAL_PARAMETERS.length=INITIAL_EVALUATION_CONTEXTS.length=offerContexts.length=0
  INITIAL_TIME_PARAMETERS.push(...times.filter(p=>p.category!=='schedule'))
  INITIAL_FINANCIAL_PARAMETERS.push(...finance.filter(p=>p.category!=='profit-goal').map(p=>
    p.category!=='salary-reference'?p:{...p,input:{status:'provided' as const,value:salary.amount},
      provenance:{...p.provenance,competence:salary.month,source:salary.checked?'BCB · SGS 1619':p.provenance.source}}))
  for(const {id,value} of hours){
    INITIAL_WORK_SCHEDULES.push({...base.INITIAL_WORK_SCHEDULES[1],id,name:String(value).replace('.',',')+' h/d',durationHoursParameterId:id})
    INITIAL_TIME_PARAMETERS.push({...duration,id,input:{status:'provided',value:String(value)}})
  }
  for(const {id,value} of goals){
    INITIAL_FINANCIAL_OBJECTIVES.push({...base.INITIAL_FINANCIAL_OBJECTIVES[0],id,name:label(value),
      definition:{kind:'salary-fraction',salaryParameterId:'finance-salary-reference',fractionParameterId:id}})
    INITIAL_FINANCIAL_PARAMETERS.push({...fraction,id,input:{status:'provided',value:new Decimal(value).div(100).toString()}})
  }
  INITIAL_EVALUATION_CONTEXTS.push(...createEvaluationContexts(profiles,INITIAL_WORK_SCHEDULES,INITIAL_FINANCIAL_OBJECTIVES))
  for(const c of INITIAL_EVALUATION_CONTEXTS){
    const names=[profiles.find(p=>p.id===c.scenarioId),INITIAL_WORK_SCHEDULES.find(s=>s.id===c.scheduleId),INITIAL_FINANCIAL_OBJECTIVES.find(g=>g.id===c.objectiveId)]
    offerContexts.push({id:c.id,scenarioId:c.scenarioId,label:names.map(s=>s!.name).join(' · ')})
  }
}
activate(defaults())
