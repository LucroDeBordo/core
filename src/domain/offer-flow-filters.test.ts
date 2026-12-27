/** MPL-2.0 · RCF §7, F10 e F14 · FT-004.5a. */
import { expect, it } from 'vitest';
import type { NumericInput } from './model';
import { projectOfferFlow, type OfferFlowInputs } from './offer-flow';
const n = (value: string): NumericInput => ({ status: 'provided', value });
const limits = { maxDigits: 256, maxInputLength: 128 };
const input: OfferFlowInputs = { offersPerHour: n('6'), ratingPassFraction: n('0.8'),
  zoneAfterRating: { fraction: n('0.75'), basis: 'conditional' }, greenAfterZone: { fraction: n('0.5'), basis: 'conditional' },
  occupancyFraction: n('0.8'), pickupMinutes: n('2'), tripMinutes: n('13'), returnMinutes: n('3'), otherCycleMinutes: n('2') };
const ready = (numerator: string, denominator = '1') => ({ status: 'ready', value: { numerator, denominator } });

// FT-004 e FT-005 · F10 e F14. Com 6 ofertas/h, 80% por nota e 75% por zona,
// restam 18/5 candidatas. O ciclo de 20 minutos a 80% limita a 12/5 por hora.
it('restringir os verdes sem outra mudança não cria demanda nem capacidade', () => {
  for (const [fraction, green, executable] of [
    ['1', ready('18', '5'), ready('12', '5')],
    ['0.75', ready('27', '10'), ready('12', '5')],
    ['0.5', ready('9', '5'), ready('9', '5')],
    ['0.25', ready('9', '10'), ready('9', '10')],
    ['0', ready('0'), ready('0')],
  ] as const) {
    const result = projectOfferFlow({
      ...input, greenAfterZone: { basis: 'conditional', fraction: n(fraction) },
    }, limits);
    expect(result).toMatchObject({
      kind: 'conditional-projection', afterZonePerHour: ready('18', '5'),
      capacityPerHour: ready('12', '5'), greenPerHour: green, executablePerHour: executable,
    });
  }
});
