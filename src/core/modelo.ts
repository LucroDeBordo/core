/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-018 · _RCF/prototipo-responsivo.md */
import { cenarios, limites } from '../components/plan-snapshot'
export { cenarios, contextos, projetar, exibir } from '../components/plan-snapshot'
import { monthlyFixedExpenseSubtotal } from '../components/fixed-expenses'
import { monthlyUsageExpenseSubtotal } from '../components/usage-expense-draft'
import type { FixedExpenseDraft } from '../components/fixed-expense-row'
import type { UsageExpenseDraft } from '../components/usage-expense-draft'
export { newCalculationDocument, newPlannerId, readCalculationFile, writeCalculationFile, maxCalculationFileBytes } from '../ui/arquivo'
export {activate,defaults,hIds,gIds,label} from '../ui/catalogo'
export { emptyMonthlyProjection } from '../components/monthly-projection'
export { usageUnitNames } from '../components/usage-expense-draft'
export { emptyReturnDraft } from '../components/return-drafts'
export { extraordinaryLabels } from '../components/extraordinary-costs'

/** Projeta uma rubrica isolada com a mesma convenção da tabela do produto. */
export function mensal(item: FixedExpenseDraft | UsageExpenseDraft, perfil: number, mes: string | null) {
  const c = cenarios[perfil]
  return 'unit' in item
    ? monthlyUsageExpenseSubtotal([{...item, enabled:true}], c.id, mes, limites)
    : monthlyFixedExpenseSubtotal([{...item, enabled:true}], c.calendarId, limites)
}

export { estimar } from '../ui/premissas'
import {monthlyDraftReturnExpense} from '../components/return-projection'
import type {ReturnDraft} from '../components/return-drafts'
export const previaRetorno=(d:ReturnDraft)=>monthlyDraftReturnExpense(d,limites)
export { regrasCarro, hipoteseAnual, reservaMensal, configurarCarro, previaEnergia, custoEssencial } from '../ui/veiculo'
export { compararTurnos } from '../ui/jornadas'
export { extraordinaryItemCost } from '../components/extraordinary-costs'

export {previaPacto, porDistancia, valido as pactoValido} from '../ui/pacto'
export {contarSemana,escalarSemana,ordemSemana,diasPadrao} from '../ui/semana'
export { comuns, servicos, erroIndividual, normalizarCusto, correspondeAoModelo } from '../ui/despesas'
