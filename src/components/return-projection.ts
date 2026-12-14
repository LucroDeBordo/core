/** MPL-2.0 · FT-016 · RCF §§8 e 9. */
import type { ExactLimits } from '../domain/exact';
import { calculateOfferReturn, calculateReturnLeg, type ReturnInputs } from '../domain/offer-card';
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { NUMERIC_RULES } from '../domain/validation';
import type { ReturnDraft } from './return-drafts';
import { parseSimulationInput } from './simulation-input';

function returnInputs(draft: ReturnDraft): ReturnInputs {
  return {
    distanceKm: parseSimulationInput(draft.distanceKm),
    durationMinutes: parseSimulationInput(draft.durationMinutes),
    variableCostPerKm: parseSimulationInput(draft.variableCostPerKm),
    policy: {
      timeRatePerHour: draft.basis === 'time' ? parseSimulationInput(draft.timeRatePerHour) : undefined,
      minimumCost: draft.minimumCost.trim() ? parseSimulationInput(draft.minimumCost) : undefined,
      maximumCost: draft.maximumCost.trim() ? parseSimulationInput(draft.maximumCost) : undefined,
      alreadyCountedCost: draft.alreadyCountedCost.trim() ? parseSimulationInput(draft.alreadyCountedCost) : undefined,
    },
  };
}

export function previewOfferReturn(card: Parameters<typeof calculateOfferReturn>[0], draft: ReturnDraft, limits: ExactLimits) {
  return calculateOfferReturn(card, returnInputs(draft), limits);
}

export function monthlyDraftReturnExpense(draft: ReturnDraft, limits: ExactLimits): Metric {
  const leg = calculateReturnLeg(returnInputs(draft), limits);
  return monthlyReturnExpense(leg.additionalCost, draft.monthlyEquivalentReturns, limits);
}

export function monthlyReturnExpense(additionalCost: Metric, equivalentReturns: string, limits: ExactLimits): Metric {
  const { read, arithmetic } = planningArithmetic(limits);
  const count = read(parseSimulationInput(equivalentReturns), NUMERIC_RULES.nonNegative, 'Quantidade mensal de retornos equivalentes');
  if (count.status === 'unavailable' || count.value.numerator === '0') return count;
  return arithmetic('multiply', additionalCost, count);
}
