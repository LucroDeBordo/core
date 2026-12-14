/** MPL-2.0 · RCF §6.2 · FT-003.50. */
import type { InitialProfileId } from './defaults';
import type { ExactLimits, ExactRational } from './exact';
import { inspectExactLimits } from './exact-budget';
import { compareExactRationals } from './exact-compare';
import { calculateExactProduct } from './exact-product';
import { calculateExactSum } from './exact-sum';
import { createAdoptedMaintenanceCatalog } from './maintenance-adoption';
import type { HistoricalMaintenanceAdoption } from './maintenance-adoption-schema';
import type { MaintenanceChoices } from './maintenance-adoption';
import { resolveScopedNumericParameter } from './scoped-numeric-parameter';

type HistoricalMaintenanceProjection =
  | { readonly status: 'unavailable'; readonly reason: string }
  | {
      readonly status: 'projected';
      readonly scenarioId: string;
      readonly profileId: InitialProfileId;
      readonly basis: string;
      readonly ratePerKm: ExactRational;
      readonly plannedAmount: ExactRational;
    };

type ProjectHistoricalMaintenance = (
  scenarioId: string, profileId: InitialProfileId, adoption: HistoricalMaintenanceAdoption | null,
  distance: ExactRational | null, limits: ExactLimits, choices?: MaintenanceChoices,
) => HistoricalMaintenanceProjection;

const zero: ExactRational = Object.freeze({ numerator: '0', denominator: '1' });

function unavailable(reason: string): HistoricalMaintenanceProjection {
  return Object.freeze({ status: 'unavailable', reason });
}

/** Aplica as rubricas históricas do perfil somente à hipótese adotada para este cenário. */
export const projectHistoricalMaintenance: ProjectHistoricalMaintenance = (scenarioId, profileId, adoption, distance, limits, choices) => {
  const budget = inspectExactLimits(limits);
  if (!budget.valid) return unavailable(budget.reason);
  if (!adoption) return unavailable('A adoção da hipótese histórica exige fundamento explícito.');
  if (!distance) return unavailable('Informe a distância total do cenário.');
  const sign = compareExactRationals(distance, zero, budget.limits);
  if (sign.status === 'unavailable') return sign;
  if (sign.order < 0) return unavailable('A distância total deve ser não negativa.');

  let catalog: ReturnType<typeof createAdoptedMaintenanceCatalog>;
  try {
    catalog = createAdoptedMaintenanceCatalog(scenarioId, profileId, adoption, choices);
  } catch (error) {
    return unavailable(error instanceof Error ? error.message : 'Confira o cenário, o perfil e o fundamento da adoção.');
  }

  let ratePerKm = zero;
  for (const item of catalog.items) {
    if (!item.enabled) continue;
    const rate = resolveScopedNumericParameter(item.amountParameterId, 'BRL/km', catalog.parameters, budget.limits, { scenarioId });
    if (rate.status === 'unavailable') return unavailable(rate.reason);
    const sum = calculateExactSum('add', ratePerKm, rate.numeric.value, budget.limits);
    if (sum.status === 'unavailable') return sum;
    ratePerKm = sum.value;
  }
  const amount = calculateExactProduct('multiply', ratePerKm, distance, budget.limits);
  if (amount.status === 'unavailable') return amount;
  return Object.freeze({ status: 'projected', scenarioId, profileId, basis: adoption.reason,
    ratePerKm, plannedAmount: amount.value });
};
