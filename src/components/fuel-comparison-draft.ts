/** MPL-2.0 · RCF §6.1 · FT-004.3b. */
import { INITIAL_VEHICLES } from '../domain/defaults';
import { resolvePureFuelMetrics } from '../domain/fuel-metrics';
import type { DrivingCycle, FuelConfiguration, NumericParameter, Provenance } from '../domain/model';
import { comparePureFuelCosts } from '../domain/pure-fuel-comparison';
import { NUMERIC_RULES } from '../domain/validation';
import { parseSimulationInput, maxSimulationTextLength } from './simulation-input';

export type ComparisonCycle = Exclude<DrivingCycle, 'unspecified'>;
export type PureFuel = 'ethanol' | 'gasoline';
export type TrialInputs = Readonly<{ price: string; efficiency: string }>;
export type FuelPairDraft = Readonly<Record<PureFuel, TrialInputs>>;
export const emptyFuelPair: FuelPairDraft = { ethanol: { price: '', efficiency: '' }, gasoline: { price: '', efficiency: '' } };
const vehicle = INITIAL_VEHICLES[0];
const limits = { maxInputLength: maxSimulationTextLength, maxDigits: 256 };

function trial(kind: PureFuel, cycle: ComparisonCycle, inputs: TrialInputs) {
  const id = 'sim-' + vehicle.id + '-' + cycle + '-' + kind;
  const provenance: Provenance = { kind: 'illustrative-hypothesis', source: 'Simulação de combustíveis nesta aba',
    date: null, competence: null, scope: { kind: 'vehicle', vehicleId: vehicle.id }, reliability: 'conditional' };
  const fuel: FuelConfiguration = { kind, id, name: kind === 'ethanol' ? 'Etanol' : 'Gasolina',
    vehicleId: vehicle.id, cycle, enabled: true, provenance, pricePerLitreParameterId: id + '-price',
    efficiencyKmPerLitreParameterId: id + '-efficiency', usableLitresParameterId: id + '-volume' };
  function parameter(key: string, name: string, unit: string, category: string, value: string): NumericParameter {
    return { id: key, name, unit, category, input: parseSimulationInput(value), provenance, required: true,
      constraints: NUMERIC_RULES.positive, dependencies: [] };
  }
  return resolvePureFuelMetrics(fuel, [
    parameter(fuel.pricePerLitreParameterId, 'Preço por litro', 'BRL/L', 'fuel-price', inputs.price),
    parameter(fuel.efficiencyKmPerLitreParameterId, 'Eficiência no ciclo', 'km/L', 'fuel-efficiency', inputs.efficiency),
  ], limits);
}

export function compareFuelDrafts(cycle: ComparisonCycle, draft: FuelPairDraft) {
  const ethanol = trial('ethanol', cycle, draft.ethanol);
  const gasoline = trial('gasoline', cycle, draft.gasoline);
  const comparison = comparePureFuelCosts(ethanol, gasoline, limits);
  return { ...comparison, costs: {
    ethanol: ethanol.status === 'resolved' ? ethanol.costPerKm : null,
    gasoline: gasoline.status === 'resolved' ? gasoline.costPerKm : null,
  } };
}
