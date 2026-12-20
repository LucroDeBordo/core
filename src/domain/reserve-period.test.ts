/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: https://github.com/LucroDeBordo/core · RCF §§4, 6.2 e 8.1 · FT-003.48.
 * Autoria: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */

import { describe, expect, it } from 'vitest';
import { partitionCostRecognitionMetadata } from './cost-recognition-partition';
import { reconcileReservePeriod, type PeriodPayment } from './reserve-period';
import type { ReserveEntryAmount } from './reserve-payment';

const limits = { maxInputLength: 64, maxDigits: 32 };
const r = (n: string, d = '1') => ({ numerator: n, denominator: d });
const opening: ReserveEntryAmount = { costItemId: 'R', contextId: 'A', competence: '2026-12', value: r('100') };
const reserve = { id: 'R', recognition: 'planned-reserve', eventId: null, reconcilesReserveId: null };
const first = { id: 'P1', recognition: 'actual-payment', eventId: 'E1', reconcilesReserveId: 'R' };
const second = { ...first, id: 'P2', eventId: 'E2' };
const catalog = [first, reserve, second];
const values: readonly PeriodPayment[] = [
  { ...opening, costItemId: 'P1', eventId: 'E1', value: r('70') },
  { ...opening, costItemId: 'P2', eventId: 'E2', value: r('50') },
];

/** Usa o particionador de produção, com orçamento de cardinalidade explícito. */
function run(entries: readonly unknown[] = catalog, amounts = values, balance = opening) {
  return reconcileReservePeriod(partitionCostRecognitionMetadata(entries, entries.length), balance, amounts, limits);
}

describe('apuração de pagamentos vinculados a uma única reserva', () => {
  it('consome o saldo uma vez e mantém a saída de caixa integral', () => {
    const expected = { status: 'calculated', reserveId: 'R', contextId: 'A', competence: '2026-12',
      paid: r('120'), covered: r('100'), remainingBalance: r('0'), uncovered: r('20'), paymentIds: ['P1','P2'] };
    expect(run()).toEqual(expected);
    expect(run(catalog, [...values].reverse())).toEqual(expected);
    expect(opening.value).toEqual(r('100'));
  });

  it('conserva centavos fracionários e isola pagamentos de outra reserva', () => {
    const other = { ...reserve, id: 'S' };
    const unrelated = { ...first, id: 'P3', eventId: 'E3', reconcilesReserveId: 'S' };
    const fractions = [{ ...values[0], value: r('1','8') }, { ...values[1], value: r('1','8') }];
    expect(run([...catalog, unrelated, other], fractions, { ...opening, value: r('1','3') })).toMatchObject({
      status: 'calculated', paid: r('1','4'), covered: r('1','4'), remainingBalance: r('1','12'), uncovered: r('0'),
    });
  });

  it('distingue uma reserva sem pagamentos de uma reserva ou saldo ausente', () => {
    expect(run([reserve], [])).toMatchObject({ status: 'calculated', paid: r('0'), remainingBalance: r('100'), paymentIds: [] });
    expect(run([], []).status).toBe('unavailable');
    expect(run([reserve], [], { ...opening, value: null }).status).toBe('unavailable');
  });

  it('rejeita evento repetido, ausente ou divergente e colisão de ID', () => {
    for (const change of [{ eventId: 'E1' }, { eventId: null }, { eventId: 'E3' }, { id: 'P1' }]) {
      expect(run([first, reserve, { ...second, ...change }]).status).toBe('unavailable');
    }
    expect(run([...catalog, { ...reserve, recognition: 'planned-outflow' }]).status).toBe('unavailable');
  });

  it('não admite quantias parciais, repetidas, excedentes, negativas ou de outro escopo', () => {
    for (const amounts of [[values[0]], [values[0],values[0]], [...values,values[1]],
      [values[0],{ ...values[1], costItemId: 'outro' }], [values[0],{ ...values[1], value: null }],
      [values[0],{ ...values[1], value: r('-1') }], [values[0],{ ...values[1], contextId: 'B' }],
      [values[0],{ ...values[1], competence: '2027-01' }]]) {
      expect(run(catalog, amounts).status).toBe('unavailable');
    }
  });

  it('preserva indisponibilidade de catálogo ou de recursos', () => {
    expect(run([...catalog, null]).status).toBe('unavailable');
    expect(reconcileReservePeriod(partitionCostRecognitionMetadata(catalog, 1), opening, values, limits).status).toBe('unavailable');
    expect(reconcileReservePeriod(partitionCostRecognitionMetadata(catalog, 3), opening, values, { ...limits, maxDigits: 1 }).status).toBe('unavailable');
  });
});
