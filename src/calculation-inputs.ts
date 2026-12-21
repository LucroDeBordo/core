/* MPL-2.0 · FT-016.5. */

import { INITIAL_SCENARIOS } from './domain/initial-scenarios';
import { ethanolReference, type EthanolDraft } from './components/ethanol-preview';
import type { ComparisonCycle, FuelPairDraft } from './components/fuel-comparison-draft';
import type { BlendDraft } from './components/fuel-blend-draft';
import type { MaintenanceDraft } from './components/maintenance-draft';
import type { TerritoryCheck } from './domain/offer-screening';
import type { ReturnDraft } from './components/return-drafts';
import type { FlowDraft } from './components/offer-flow-draft';
import type { OfferPolicy } from './components/offer-context';
import type { FixedExpenseDraft } from './components/fixed-expense-row';
import type { UsageExpenseDraft } from './components/usage-expense-draft';
import type { MonthlyProjectionDraft } from './components/monthly-projection';

export type FixedExpensesByScenario = Record<string, (FixedExpenseDraft & { archived: boolean })[]>;
export type UsageExpensesByScenario = Record<string, (UsageExpenseDraft & { archived: boolean })[]>;

import type { Veiculo } from './ui/veiculo';

export type CalculationInputs = {
  veiculo?: Veiculo;
  projectionsByContext: Record<string, MonthlyProjectionDraft>;
  dashboardScenarioId: string;
  fixedExpensesByScenario: FixedExpensesByScenario;
  usageExpensesByScenario: UsageExpensesByScenario;
  maintenance: MaintenanceDraft;
  fuel: {
    ethanol: EthanolDraft;
    cycle: ComparisonCycle | '';
    trialsByCycle: Partial<Record<ComparisonCycle, FuelPairDraft>>;
    blendsByCycle: Partial<Record<ComparisonCycle, BlendDraft>>;
  };
  offer: {
    contextId: string;
    card: {
      driverPayout: string;
      rotaProCostPerKm: string;
      pickupKm: string;
      pickupMinutes: string;
      tripKm: string;
      tripMinutes: string;
    };
    rating: string;
    destination: string;
    territoriesByContext: Record<string, TerritoryCheck>;
    policiesByContext: Record<string, OfferPolicy>;
    returnsByContext: Record<string, ReturnDraft>;
    flowByContext: Record<string, FlowDraft>;
  };
};

export function createCalculationInputs(): CalculationInputs {
  const dashboardScenarioId = INITIAL_SCENARIOS
    .filter(s => s.enabled)
    .find(s => s.referenceProfileId === 'balanced')?.id
    ?? INITIAL_SCENARIOS.find(s => s.enabled)?.id
    ?? '';

  const maintenance: MaintenanceDraft = {
    profile: 'balanced',
    adopted: false,
    reason: '',
    kilometers: '',
  };

  const fuel: CalculationInputs['fuel'] = {
    ethanol: { ...ethanolReference },
    cycle: '',
    trialsByCycle: {},
    blendsByCycle: {},
  };

  const offer: CalculationInputs['offer'] = {
    contextId: '',
    card: {
      driverPayout: '',
      rotaProCostPerKm: '',
      pickupKm: '',
      pickupMinutes: '',
      tripKm: '',
      tripMinutes: '',
    },
    rating: '',
    destination: '',
    territoriesByContext: {},
    policiesByContext: {},
    returnsByContext: {},
    flowByContext: {},
  };

  return {
    dashboardScenarioId,
    projectionsByContext: {},
    fixedExpensesByScenario: {},
    usageExpensesByScenario: {},
    maintenance,
    fuel,
    offer,
  };
}
