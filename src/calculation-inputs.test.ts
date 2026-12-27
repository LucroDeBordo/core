/** MPL-2.0 · RCF §4.2 · FT-016.5. */
import { expect, it } from 'vitest';
import { createCalculationInputs } from './calculation-inputs';
import { ethanolReference } from './components/ethanol-preview';
import { INITIAL_SCENARIOS } from './domain/initial-scenarios';

it('abre cada cálculo nas referências do veículo e do cenário com mapas independentes', () => {
  const a = createCalculationInputs();
  const b = createCalculationInputs();
  expect(a).toEqual(b);
  expect(a.fuel.ethanol).toEqual(ethanolReference);
  expect(a.fuel.ethanol).not.toBe(ethanolReference);
  expect(a.dashboardScenarioId).toBe(INITIAL_SCENARIOS.find(s => s.enabled && s.referenceProfileId === 'balanced')?.id);
  a.offer.territoriesByContext[''] = 'inside';
  a.offer.card.pickupMinutes = '15';
  a.fuel.cycle = 'urban';
  expect(b.offer.territoriesByContext).toEqual({});
  expect(b.offer.card.pickupMinutes).toBe('');
  expect(b.fuel.cycle).toBe('');
});
