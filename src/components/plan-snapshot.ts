import * as P from '../ui/pacto'
import { incluirVeiculo, limites } from '../ui/veiculo'
/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-020 · _RCF/gestao.md
 */
import { INITIAL_EVALUATION_CONTEXTS, INITIAL_SCENARIOS } from '../domain/initial-scenarios'
import { monthlyFixedExpenseSubtotal } from '../components/fixed-expenses'
import { monthlyUsageExpenseSubtotal } from '../components/usage-expense-draft'
import { monthlySourceCost } from '../components/monthly-source-costs'
import { budgetGroupAmount, projectMonth } from '../components/monthly-projection'
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic'
import { monthlyDraftReturnExpense } from '../components/return-projection'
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
  const {fixo,variavel,combustivel}=incluirVeiculo(dados.veiculo,mes,d,c.calendarId,extrasFixos,extrasUso,monthlySourceCost('ethanol',c.id,d,fontes),fixos)
  const reserva = monthlySourceCost('maintenance',c.id,d,fontes)
  const retorno = dados.offer.returnsByContext[id]
  const volta = budgetGroupAmount(d,'returns',retorno ? monthlyDraftReturnExpense(retorno,limites)
    : {status:'unavailable',reason:'Configure o retorno ou exclua o grupo.'})
  const operacional = arithmetic('add',variavel,arithmetic('add',combustivel,reserva))
  const resultado = projectMonth(id,mes,d,fixo,operacional,volta)
  if (resultado.status !== 'ready') return resultado
  const v = resultado.value
  return {status:'ready', projection:resultado, lucro:formatAmount(v.netProfit,2), receita:formatAmount(v.revenue,2),
    total:formatAmount(v.plannedTotalCost,2), meta:exibir(resultado.goal), saldo:exibir(resultado.gap),
    sinal:resultado.gap.status==='ready'?Math.sign(Number(resultado.gap.value.numerator)):null,
    margem:v.margin.status==='ready' ? formatAmount({numerator:String(BigInt(v.margin.value.numerator)*100n),
      denominator:v.margin.value.denominator},1) : null,
    parcelas:[exibir(combustivel),exibir(fixo),exibir(variavel),formatAmount(v.tithe,2),
      formatAmount(v.extraordinary,2),formatAmount(v.fixedTaxes,2),formatAmount(v.receiptTax,2),
      exibir(reserva),exibir(volta),formatAmount(v.pledge,2)]} as const
}
