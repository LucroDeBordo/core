import * as P from '../ui/pacto'
/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md
 */
import {Fragment} from 'react'
import {BudgetExpenseBreakdown} from '../components/BudgetExpenseBreakdown'
import {ProjectionPeriods} from '../components/ProjectionPeriods'
import {monthlyFixedExpenseSubtotal} from '../components/fixed-expenses'
import Decimal from 'decimal.js'
import { INITIAL_WORK_SCHEDULES, INITIAL_TIME_PARAMETERS, INITIAL_FINANCIAL_OBJECTIVES, type Grid } from './catalogo'
import type { CalculationDocument } from '../calculation-file'
import type { ExactRational } from '../domain/exact'
import { cenarios, contextos, projetar } from '../components/plan-snapshot'
import { emptyFlowDraft, previewOfferFlow } from '../components/offer-flow-draft'
import { previewScheduledFlow } from '../components/scheduled-flow'
import { parseSimulationInput } from '../components/simulation-input'


const D=Decimal.clone({precision:280})
const exact=(v:ExactRational)=>new D(v.numerator).div(v.denominator)
const display=(v:Decimal,places=2)=>v.toFixed(places).replace('.',',').replace(/\B(?=(\d{3})+,)/g,'.')
const up=(v:Decimal)=>v.toDecimalPlaces(2,D.ROUND_CEIL)
const read=(v:string)=>{
  const n=parseSimulationInput(v)
  return n.status==='provided'&&/^\d+(\.\d+)?$/.test(n.value)&&new D(n.value).gt(0)?new D(n.value):null
}
export type Allocation={stamp:string; amount:string; exposure:string}

/** As duas exigências recaem sobre o mesmo repasse. Não somar km e tempo. */
export function thresholds(cost:Decimal,goal:Decimal,f:Decimal,distance:Decimal|null,hours:Decimal|null,trips:Decimal|null) {
  if(!f.gt(0)||!f.lte(1)) return null
  const unit=(base:Decimal|null)=>base?.gt(0)?[cost,cost.plus(goal)].map(v=>up(v.div(f.times(base)))):null
  const km=unit(distance),hour=unit(hours),ride=unit(trips)
  const cycle=(length:Decimal,minutes:Decimal)=>km&&hour&&length.gt(0)&&minutes.gt(0)?
    km.map((rate,i)=>up(D.max(rate.times(length),hour[i].times(minutes).div(60)))):null
  return {km,hour,ride,cycle}
}

/** Calcula os contextos com entradas completas, sem imputar zero aos ausentes. */
export function RideReport({active,allocation,compact=false,details=false}:{active:CalculationDocument;allocation?:Allocation;compact?:boolean;details?:boolean}) {
  const {km:length,minutes}=(active.inputs as typeof active.inputs & {grid:Grid}).grid.cycle
  const id=active.inputs.offer.contextId
  const plan=allocation?.stamp===JSON.stringify(active)?allocation:undefined
  const items=contextos.flatMap(context=>{
    const index=cenarios.findIndex(c=>c.id===context.scenarioId)
    const snapshot=projetar(active,index,context.id)
    if(snapshot.status!=='ready') return []
    const {value,goal}=snapshot.projection
    const extra=new D(context.id===id&&plan?plan.amount:0)
    const target=goal.status==='ready'?exact(goal.value):null
    const net=exact(value.netProfit).minus(extra)
    return [{context,snapshot,extra,net,target,cost:exact(value.operatingCost),fraction:exact(value.remainingRevenueFactor)}]
  })
  const current=items.find(item=>item.context.id===id)
  if(!current) return null
  const best=D.max(...items.map(v=>v.net))
  const flow=active.inputs.offer.flowByContext[id]??emptyFlowDraft
  const month=previewScheduledFlow(id,previewOfferFlow(flow).executablePerHour,flow.monthlyLostDays,active.inputs.projectionsByContext[id].week)?.month
  const hours=month?.hours.status==='ready'?exact(month.hours.value):null
  const count=month?.trips.status==='ready'?exact(month.trips.value):null
  const distance=read(active.inputs.projectionsByContext[id].totalDistanceKm)
  const profile=cenarios.find(c=>c.id===current.context.scenarioId)!
  const draft=active.inputs.projectionsByContext[id]
  const fixed=draft.excludedGroups?.fixed?[]:active.inputs.fixedExpensesByScenario[profile.id]??[]
  const usage=draft.excludedGroups?.usage?[]:active.inputs.usageExpensesByScenario[profile.id]??[]
  const subtotal=monthlyFixedExpenseSubtotal(fixed.filter(r=>!r.archived),profile.calendarId,{maxDigits:256,maxInputLength:128})
  const {value}=current.snapshot.projection
  const registered=current.cost.minus(exact(value.extraordinary)).minus(exact(value.fixedTaxes))
  const perKm=(v:Decimal)=>distance?display(v.div(distance),3):'—'
  const limits=current.target&&thresholds(current.cost.plus(current.extra).plus(exact(value.pledgeFixed)),current.target,current.fraction,distance,hours,count)
  const km=read(length),min=read(minutes)
  const custom=!!(length||minutes)
  const cycle=km&&min&&limits?limits.cycle(km,min):null
  const units=[['R$/km total',limits?.km],['R$/h conectada',limits?.hour],['R$/corrida¹',limits?.ride]] as const
  function cell(item:typeof current|undefined,name:string){
    if(!item)return <td data-meta={name}>—</td>
    const state=!item.target?'Sem meta':item.net.gte(item.target)?'Atingiu':item.net.lt(0)?'Déficit':'Abaixo'
    return <td data-meta={name} className={item.net.eq(best)?'best':''}>{display(item.net)} · {state}{item.net.eq(best)?' ★':''}{item.context.id===id?' •':''}</td>
  }
  return <section className="ride-guide">
    <div className="levels"><h3>Limites financeiros do ciclo</h3>
    {!compact&&<p>{active.competence} · {cenarios.find(c=>c.id===current.context.scenarioId)?.name} · meta {current.target?'R$ '+display(current.target):'pendente'}</p>}
    {compact&&distance&&<span>Custo operacional R$ {display(current.cost.div(distance),3)}/km · </span>}
    <span>{hours?.gt(0)?display(hours,1)+' h/mês':'Informe dias perdidos e calendário'} · {count?.gt(0)?display(count,1)+' corridas/mês':'Complete a demanda e o ciclo'}</span>
    {!distance&&<p>Informe os km totais do mês.</p>}
    {limits?<table>
      <thead><tr><th>Repasse mínimo</th><th>Amarelo · equilíbrio</th><th>Verde · meta</th></tr></thead>
      <tbody>{units.map(([name,pair])=><tr key={name}><th>{name}</th><td>{pair?display(pair[0]):'—'}</td><td>{pair?display(pair[1]):'—'}</td></tr>)}</tbody>
    </table>:<p>Limites indisponíveis. Confira a meta, o mês e a soma das deduções percentuais.</p>}
    {limits&&<p>Repasse mensal = (custos{exact(value.pledgeFixed).gt(0)?' + oferta fixa':''} + meta) ÷ {display(current.fraction,4)}. Equilíbrio usa meta zero. Maior entre km × tarifa e minutos × taxa/h ÷ 60. Abaixo do equilíbrio, vermelho.</p>}
    {custom&&<p>{cycle?'Ciclo de '+display(km!)+' km em '+display(min!)+' min · amarelo a partir de R$ '+display(cycle[0])+' · verde a partir de R$ '+display(cycle[1]):'Sem base para classificar o ciclo.'}</p>}
    <p>Inclua coleta, viagem, retorno e espera. ¹ A média não é piso fixo. Confira nota, região e demanda.</p>
    {plan&&<p>• Seleção com R$ {display(current.extra)} adicionais de compromissos e provisões fixados na simulação. IR descoberto R$ {display(new D(plan.exposure))}. Demais contextos sem esse ajuste.</p>}
    </div>
    {details&&<div className="analysis-grid">
      <div><BudgetExpenseBreakdown scenario={profile} competence={active.competence} fixedRows={fixed} usageRows={usage.map(r=>P.porDistancia(r,draft.totalDistanceKm))}/>
        <p>Fixos, uso, retorno e fontes vinculadas · R$ {display(registered)}. Custo operacional · R$ {display(current.cost)}.</p>
        <p>R$/km · uso com retorno {subtotal.status==='ready'?perKm(registered.minus(exact(subtotal.value))):'—'} · total {perKm(exact(value.plannedTotalCost))} · repasse {perKm(exact(value.revenue))} · lucro {perKm(exact(value.netProfit))}.</p>
      </div>
      <ProjectionPeriods week={draft.week} contextId={id} monthlyLostDays={flow.monthlyLostDays} value={value}/>
    </div>}
    {Array.from({length:Math.ceil(INITIAL_FINANCIAL_OBJECTIVES.length/3)},(_,i)=>{
      const objectives=INITIAL_FINANCIAL_OBJECTIVES.slice(i*3,i*3+3)
      return <table key={i} className="comparison"><caption>Resultado mensal (R$) · ★ maior saldo · • seleção</caption>
      <thead><tr><th>Perfil · h/dia</th>{objectives.map(({id:key,name})=>{
        const goal=items.find(row=>row.context.objectiveId===key)?.target
        return <th key={key}>{name}{goal?' · '+display(goal):' pendente'}</th>
      })}</tr></thead>
      <tbody>{cenarios.flatMap(c=>INITIAL_WORK_SCHEDULES.map(schedule=>{
        const duration=INITIAL_TIME_PARAMETERS.find(p=>p.id===schedule.durationHoursParameterId)?.input
        const byDay=items.filter(item=>item.context.scenarioId===c.id&&item.context.scheduleId===schedule.id)
        if(!byDay.some(item=>objectives.some(o=>o.id===item.context.objectiveId)))return null
        return <tr key={c.id+schedule.id}><th>{c.name} · {duration?.status==='provided'?duration.value+' h':schedule.name}</th>
          {objectives.map(o=><Fragment key={o.id}>{cell(byDay.find(x=>x.context.objectiveId===o.id),o.name)}</Fragment>)}</tr>
      }))}</tbody>
    </table>})}
    <small>Lucro hipotético após custos e provisões considerados. Abaixo = saldo não negativo inferior à meta. — sem cálculo.</small>
  </section>
}
