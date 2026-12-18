/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/jcempro/uber · FT-018 · _RCF/prototipo-responsivo.md */
import { INITIAL_EVALUATION_CONTEXTS, INITIAL_SCENARIOS } from '../../src/domain/initial-scenarios'
import { monthlyFixedExpenseSubtotal } from '../../src/components/fixed-expenses'
import { monthlyUsageExpenseSubtotal } from '../../src/components/usage-expense-draft'
import { monthlySourceCost } from '../../src/components/monthly-source-costs'
import { budgetGroupAmount, projectMonth } from '../../src/components/monthly-projection'
import { planningArithmetic, type Metric } from '../../src/domain/planning-arithmetic'
import { monthlyDraftReturnExpense } from '../../src/components/return-projection'
import { formatAmount } from '../../src/components/format-amount'
import type { CalculationDocument } from '../../src/calculation-file'
import type { FixedExpenseDraft } from '../../src/components/fixed-expense-row'
import type { UsageExpenseDraft } from '../../src/components/usage-expense-draft'
export { newCalculationDocument, newPlannerId, readCalculationFile, writeCalculationFile, maxCalculationFileBytes } from '../../src/calculation-file'
export { emptyMonthlyProjection } from '../../src/components/monthly-projection'
export { usageUnitNames } from '../../src/components/usage-expense-draft'
export { emptyReturnDraft } from '../../src/components/return-drafts'
export { extraordinaryLabels } from '../../src/components/extraordinary-costs'

export const cenarios = INITIAL_SCENARIOS
export const contextos = INITIAL_EVALUATION_CONTEXTS
const limites = { maxInputLength: 128, maxDigits: 256 }
const { arithmetic } = planningArithmetic(limites)

/** Projeta uma rubrica isolada com a mesma convenção da tabela do produto. */
export function mensal(item: FixedExpenseDraft | UsageExpenseDraft, perfil: number, mes: string | null) {
  const c = cenarios[perfil]
  return 'unit' in item
    ? monthlyUsageExpenseSubtotal([{...item, enabled:true}], c.id, mes, limites)
    : monthlyFixedExpenseSubtotal([{...item, enabled:true}], c.calendarId, limites)
}

/** Arredonda somente a representação da métrica calculada, nunca a soma. */
export function exibir(m: Metric) {
  return m.status === 'ready' ? formatAmount(m.value,2) : null
}

/** Reúne valores do contexto como no PlanningDashboard, sem montar React ou tocar no cadastro. */
export function projetar(doc: CalculationDocument, perfil: number, id: string) {
  const { inputs: dados, competence: mes } = doc
  const c = cenarios[perfil]
  const d = dados.projectionsByContext[id]
  if (!d) return {status:'unavailable',reason:'Informe os dados desta jornada e objetivo.'} as const
  const fixos = (dados.fixedExpensesByScenario[c.id] ?? []).filter(r=>!r.archived)
  const uso = (dados.usageExpensesByScenario[c.id] ?? []).filter(r=>!r.archived)
  const fixo = budgetGroupAmount(d,'fixed',monthlyFixedExpenseSubtotal(fixos,c.calendarId,limites))
  const variavel = budgetGroupAmount(d,'usage',monthlyUsageExpenseSubtotal(uso,c.id,mes,limites))
  const fontes = {ethanol:dados.fuel.ethanol, maintenance:dados.maintenance}
  const combustivel = monthlySourceCost('ethanol',c.id,d,fontes)
  const reserva = monthlySourceCost('maintenance',c.id,d,fontes)
  const retorno = dados.offer.returnsByContext[id]
  const volta = budgetGroupAmount(d,'returns',retorno ? monthlyDraftReturnExpense(retorno,limites)
    : {status:'unavailable',reason:'Configure o retorno ou exclua o grupo.'})
  const operacional = arithmetic('add',variavel,arithmetic('add',combustivel,reserva))
  const resultado = projectMonth(id,mes,d,fixo,operacional,volta)
  if (resultado.status !== 'ready') return resultado
  const v = resultado.value
  return {status:'ready', lucro:formatAmount(v.netProfit,2), receita:formatAmount(v.revenue,2),
    total:formatAmount(v.plannedTotalCost,2), meta:exibir(resultado.goal), saldo:exibir(resultado.gap),
    margem:v.margin.status==='ready' ? formatAmount({numerator:String(BigInt(v.margin.value.numerator)*100n),
      denominator:v.margin.value.denominator},1) : null,
    parcelas:[exibir(combustivel),exibir(fixo),exibir(variavel),formatAmount(v.tithe,2),
      formatAmount(v.extraordinary,2),formatAmount(v.fixedTaxes,2),formatAmount(v.receiptTax,2),
      exibir(reserva),exibir(volta)]} as const
}
