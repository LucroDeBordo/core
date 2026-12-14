/** MPL-2.0 · RCF §4.2 · Issue #3. */
import { expect, it } from 'vitest';
import { emptyReturnDraft, inspectReturnDrafts } from './return-drafts';
import { maxSimulationTextLength } from './simulation-input';

it('preserva os textos de cada contexto sem preencher campos nem compartilhar a entrada', () => {
  const draft = { ...emptyReturnDraft, basis: 'time', timeRatePerHour: '1,50', alreadyCountedCost: '0' };
  const saved = { '': emptyReturnDraft, urbano: draft };
  const result = inspectReturnDrafts(saved, ['urbano', 'misto']);
  expect(result.status).toBe('ready');
  if (result.status !== 'ready') throw new Error(result.reason);
  expect(result.drafts).toEqual(saved);
  draft.timeRatePerHour = '';
  expect(result.drafts.urbano.timeRatePerHour).toBe('1,50');
  expect(Object.hasOwn(result.drafts, 'misto')).toBe(false);
  expect(inspectReturnDrafts({}, []).status).toBe('ready');
});

it('exige contextos conhecidos, campos próprios, modalidade válida e textos dentro do limite', () => {
  const inputs = [
    null, [], { time: emptyReturnDraft }, { '': { ...emptyReturnDraft, basis: 'ano' } },
    { '': { ...emptyReturnDraft, distanceKm: '2'.repeat(maxSimulationTextLength + 1) } },
    { '': { ...emptyReturnDraft, maximumCost: 0 } }, { '': { ...emptyReturnDraft, extra: '' } },
    { '': { basis: 'distance' } }, { '': Object.create(emptyReturnDraft) }, Object.create({ urbano: emptyReturnDraft }),
  ];
  for (const input of inputs) expect(inspectReturnDrafts(input, ['urbano']).status).toBe('unavailable');
  expect(inspectReturnDrafts({ '': { ...emptyReturnDraft, distanceKm: '2'.repeat(maxSimulationTextLength) } }, []).status).toBe('ready');
});
