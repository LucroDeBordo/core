/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
 * Operações de cálculo sem UI. Preserva formatos, estados e ordem dos parâmetros do planejador.
 */
export { projectMonth, projectedKilometerCosts, budgetGroupAmount } from '../components/monthly-projection'
export { precificar, projetar, exibir } from '../components/plan-snapshot'
export { calculateOfferCard, calculateGreenMargin, calculateOfferReturn, calculateReturnLeg } from '../domain/offer-card'
export { calculateFinancialProjection } from '../domain/financial-result'
export { calculateOperatingCost } from '../domain/operating-cost'
export { monthlyFixedExpenseSubtotal } from '../components/fixed-expenses'
export { monthlyUsageExpenseSubtotal } from '../components/usage-expense-draft'
export { monthlyDraftReturnExpense, monthlyReturnExpense } from '../components/return-projection'
export { readCalculationFile, writeCalculationFile, maxCalculationFileBytes } from '../ui/arquivo'
export { createCalculationInputs } from '../calculation-inputs'
export { defaults, activate } from '../ui/catalogo'
export { estimar } from '../ui/premissas'
export { configurarCarro, custoEssencial, previaEnergia, reservaMensal } from '../ui/veiculo'
export { previaPacto, porDistancia } from '../ui/pacto'
export { compararTurnos } from '../ui/jornadas'
export { contarSemana, escalarSemana } from '../ui/semana'

import { INITIAL_EVALUATION_CONTEXTS, INITIAL_FINANCIAL_PARAMETERS, INITIAL_SCENARIOS } from '../ui/catalogo'
import { emptyMonthlyProjection } from '../components/monthly-projection'

/** Devolve cópias da grade ativa. Identidades e hipóteses não dependem da posição na interface. */
export function catalogo() {
  return structuredClone({
    cenarios: INITIAL_SCENARIOS,
    contextos: INITIAL_EVALUATION_CONTEXTS,
    projecao: emptyMonthlyProjection
  })
}

/** Captura as referências da grade ativa para a mesma chamada em cada destino. */
export function referenciasMensais(id: string) {
  const objetivo = INITIAL_EVALUATION_CONTEXTS.find(c => c.id === id)?.objectiveId
  const parametro = (chave: string | undefined) => INITIAL_FINANCIAL_PARAMETERS.find(p => p.id === chave)
  const texto = (chave: string | undefined) => {
    const entrada = parametro(chave)?.input
    return entrada?.status === 'provided' ? entrada.value : null
  }
  return {
    id, dizimo: texto('finance-tithe-rate'), fracao: texto(objetivo),
    salario: texto('finance-salary-reference'),
    competencia: parametro('finance-salary-reference')?.provenance.competence
  }
}

export * as modulos from './modulos'
export { diagnostico } from './diagnostico'
