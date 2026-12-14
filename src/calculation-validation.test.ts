/* MPL-2.0 · FT-016.6. */
import { expect, it } from 'vitest';
import { createCalculationInputs } from './calculation-inputs';
import { inspectCalculationInputs } from './calculation-validation';
import { offerContexts, offerPolicyFor } from './components/offer-context';
import { emptyFlowDraft } from './components/offer-flow-draft';
import { emptyReturnDraft } from './components/return-drafts';

it('reconstrói os registros esparsos nos contextos reais e mantém textos de edição', () => {
  const id = offerContexts[0].id;
  const input = createCalculationInputs();
  input.dashboardScenarioId = '';
  input.offer.contextId = id;
  input.offer.territoriesByContext[id] = 'inside';
  input.offer.policiesByContext[id] = structuredClone(offerPolicyFor(id, [{}, () => {}]).policy);
  input.offer.flowByContext[''] = { ...emptyFlowDraft, offers: '1,', greenBasis: 'marginal' };
  input.offer.returnsByContext[id] = { ...emptyReturnDraft, alreadyCountedCost: '0' };
  const result = inspectCalculationInputs(input);
  if (result.status !== 'ready') throw Error(result.reason);
  expect(result.inputs).toEqual(input);
  input.offer.policiesByContext[id].disabledCaps.pickupKm = true;
  expect(result.inputs.offer.policiesByContext[id].disabledCaps.pickupKm).toBe(false);
});

it('rejeita chaves extras, vínculos desconhecidos e valores incompatíveis com os editores', () => {
  const input = createCalculationInputs();
  const id = offerContexts[0].id;
  for (const offer of [
    { contextId: 'inexistente' }, { rating: 5 }, { card: { ...input.offer.card, tripKm: '1'.repeat(129) } },
    { territoriesByContext: { [id]: 'unknown' } }, { returnsByContext: { [id]: { ...emptyReturnDraft, extra: true } } },
    { flowByContext: { [id]: { ...emptyFlowDraft, zoneBasis: 'day' } } }, { policiesByContext: [] },
  ]) expect(inspectCalculationInputs({ ...input, offer: { ...input.offer, ...offer } }).status).toBe('unavailable');
  for (const fuel of [
    { cycle: 'inexistente' }, { trialsByCycle: { unknown: {} } }, { blendsByCycle: { urban: { percent: 50, volume: '', efficiency: '' } } },
  ]) expect(inspectCalculationInputs({ ...input, fuel: { ...input.fuel, ...fuel } }).status).toBe('unavailable');
});
