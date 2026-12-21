import * as P from '../ui/pacto'
import { incluirVeiculo, limites, regrasCarro } from '../ui/veiculo'
/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-020 · _RCF/gestao.md
 */
import { INITIAL_EVALUATION_CONTEXTS, INITIAL_SCENARIOS } from '../domain/initial-scenarios'
import { monthlyFixedExpenseSubtotal } from '../components/fixed-expenses'
import { monthlyUsageExpenseSubtotal } from '../components/usage-expense-draft'
import { monthlySourceCost } from '../components/monthly-source-costs'
import { budgetGroupAmount, projectMonth, projectedKilometerCosts } from '../components/monthly-projection'
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic'
import { monthlyDraftReturnExpense } from '../components/return-projection'
import { monthlyExtraordinaryCost } from './extraordinary-costs'
import { previewScheduledFlow } from './scheduled-flow'
import { formatAmount } from '../components/format-amount'
import type { CalculationDocument } from '../calculation-file'
export const cenarios = INITIAL_SCENARIOS
export const contextos = INITIAL_EVALUATION_CONTEXTS
export { limites }
const { arithmetic } = planningArithmetic(limites)

/** Arredonda somente a representação da métrica calculada, nunca a soma. */
export function exibir(m: Metric) {
  return m.status === 'ready' ? formatAmount(m.value,2) : null
}

/** FT-074 · Os pisos são repasses líquidos de plataforma por km total.
 * O fator já desconta as parcelas proporcionais, inclusive o pacto. */
export function precificar(km:ReturnType<typeof projectedKilometerCosts>,fixed:Metric,
  projection:Extract<ReturnType<typeof projectMonth>,{status:'ready'}>,horas:Metric|undefined,fora?:string){
  const v=projection.value
  const ready=(value:typeof v.revenue)=>({status:'ready',value} as const)
  const base=arithmetic('add',ready(v.operatingCost),ready(v.pledgeFixed))
  const factor=ready(v.remainingRevenueFactor)
  const inviavel=BigInt(factor.value.numerator)<=0n
  const centavos=(rate:Metric)=>{
    if(rate.status!=='ready')return null
    const den=BigInt(rate.value.denominator)
    return (BigInt(rate.value.numerator)*100n+den-1n)/den
  }
  const piso=(amount:Metric,divisor:Metric)=>inviavel?null:
    centavos(arithmetic('divide',arithmetic('divide',amount,factor),divisor))
  const mostrar=(c:bigint|null)=>c===null?null:formatAmount({numerator:String(c),denominator:'100'},2)
  const target=arithmetic('add',base,projection.goal)
  function hora(h:Metric){
    if(h.status!=='ready'||BigInt(h.value.numerator)<=0n)return null
    const meta=arithmetic('divide',projection.goal,h)
    return {receber:mostrar(piso(target,h)),equilibrio:mostrar(piso(base,h)),
      lucro:mostrar(centavos(meta)),
      projetado:exibir(arithmetic('divide',ready(v.netProfit),h))}
  }
  const falta=arithmetic('subtract',projection.goal,ready(v.netProfit))
  const adicional=falta.status==='ready'&&BigInt(falta.value.numerator)>0n&&!inviavel?
    mostrar(centavos(arithmetic('divide',falta,factor))):null
  const resumo={hora:horas?hora(horas):null,adicional,inviavel}
  if(km.status!=='ready')return {...resumo,precos:null}
  const distance=ready(km.distance),operacional=km.operating
  const equilibrio=piso(base,distance),meta=piso(target,distance)
  function semaforo(){
    if(fora!==undefined&&!regrasCarro.kmForaValido(fora))return null
    const [inteiro,fracao='']=(fora??'0').split(',')
    const cem=100n*10n**BigInt(fracao.length)
    const cobertura=ready({numerator:String(cem-BigInt(inteiro+fracao)),denominator:String(cem)})
    const oferta=arithmetic('multiply',distance,cobertura)
    const a=fora?piso(base,oferta):equilibrio,b=fora?piso(target,oferta):meta
    if(operacional.status!=='ready')return null
    const iguais=a!==null&&b!==null&&a>=b
    return {custo:exibir(operacional),amarelo:iguais?null:mostrar(a),verde:iguais?null:mostrar(b),fora,iguais}
  }
  return {...resumo,precos:{semaforo:semaforo(),km:formatAmount(km.distance,2).replace(/,00$/,''),prejuizo:BigInt(v.netProfit.numerator)<0n,
    fixos:exibir(arithmetic('divide',fixed,distance)),custo:exibir(km.planned),repasse:exibir(km.revenue),
    equilibrio:inviavel?'Inviável':mostrar(equilibrio),meta:inviavel?'Inviável':mostrar(meta)}}
}

/** Reúne valores do contexto como no PlanningDashboard, sem montar React ou tocar no cadastro. */
export function projetar(doc: CalculationDocument, perfil: number, id: string,lote?:Map<string,Metric>) {
  const { inputs: dados, competence: mes } = doc
  const c = cenarios[perfil]
  const d = dados.projectionsByContext[id]
  if(d?.week&&d.week.month!==mes)return {status:'unavailable',reason:'Revise a semana de trabalho para o mês selecionado.'} as const
  if (!d || !c) return {status:'unavailable',reason:'Informe os dados desta jornada e objetivo.'} as const
  const fixos = (dados.fixedExpensesByScenario[c.id] ?? []).filter(r=>!r.archived)
  const uso = (dados.usageExpensesByScenario[c.id] ?? []).filter(r=>!r.archived)
  const extrasFixos = budgetGroupAmount(d,'fixed',P.subtotal(lote,'fixed:'+c.id,()=>monthlyFixedExpenseSubtotal(fixos,c.calendarId,limites)))
  const extrasUso = budgetGroupAmount(d,'usage',P.subtotal(lote,JSON.stringify([c.id,d.totalDistanceKm]),()=>
    monthlyUsageExpenseSubtotal(uso.map(r=>P.porDistancia(r,d.totalDistanceKm)),c.id,mes,limites)))
  const fontes = {ethanol:dados.fuel.ethanol, maintenance:dados.maintenance}
  const {fixo,variavel,combustivel,parcelasVeiculo}=incluirVeiculo(dados.veiculo,mes,d,c.calendarId,extrasFixos,extrasUso,monthlySourceCost('ethanol',c.id,d,fontes),fixos,uso)
  const reserva = monthlySourceCost('maintenance',c.id,d,fontes)
  const retorno = dados.offer.returnsByContext[id]
  const volta = budgetGroupAmount(d,'returns',retorno ? monthlyDraftReturnExpense(retorno,limites)
    : {status:'unavailable',reason:'Configure o retorno ou exclua o grupo.'})
  const operacional = arithmetic('add',variavel,arithmetic('add',combustivel,reserva))
  const resultado = projectMonth(id,mes,d,fixo,operacional,volta)
  if (resultado.status !== 'ready') return resultado
  const v = resultado.value
  const km=projectedKilometerCosts(mes,d,fixo,operacional,volta,resultado)
  const losses=dados.offer.flowByContext[id]?.monthlyLostDays??''
  const tempo=previewScheduledFlow(id,{status:'unavailable',reason:'Taxa de corridas independente das horas.'},losses,d.week)
  const {grid}=dados as typeof dados & {grid?:{kmFora?:string}}
  const referencias=precificar(km,fixo,resultado,tempo?.month.hours,grid?.kmFora)
  return {status:'ready', projection:resultado, ...referencias, lucro:formatAmount(v.netProfit,2), receita:formatAmount(v.revenue,2),
    parcelasVeiculo,fixo,extraAvulsa:d.excludedGroups?.extraordinary?null:exibir(monthlyExtraordinaryCost(d.extraordinary,undefined)),
    total:formatAmount(v.plannedTotalCost,2), meta:exibir(resultado.goal), saldo:exibir(resultado.gap),
    sinal:resultado.gap.status==='ready'?Math.sign(Number(resultado.gap.value.numerator)):null,
    margem:v.margin.status==='ready' ? formatAmount({numerator:String(BigInt(v.margin.value.numerator)*100n),
      denominator:v.margin.value.denominator},1) : null,
    parcelas:[exibir(combustivel),exibir(fixo),exibir(variavel),formatAmount(v.tithe,2),
      formatAmount(v.extraordinary,2),formatAmount(v.fixedTaxes,2),formatAmount(v.receiptTax,2),
      exibir(reserva),exibir(volta),formatAmount(v.pledge,2)]} as const
}
