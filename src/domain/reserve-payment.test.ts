/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: https://github.com/LucroDeBordo/core · RCF §§4, 6.2 e 8.1 · FT-003.47.
 * Autoria: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */

import { describe, expect, it } from 'vitest';
import { partitionCostRecognitionMetadata } from './cost-recognition-partition';
import { calculateReservePayment, type ReservePaymentInput } from './reserve-payment';
import type { ExactRational } from './exact';

const limits = { maxInputLength: 64, maxDigits: 32 };
const amount = (n: string, d = '1'): ExactRational => ({ numerator: n, denominator: d });
const reserve = { id: 'r', recognition: 'planned-reserve', eventId: null, reconcilesReserveId: null };
const payment = { id: 'p', recognition: 'actual-payment', eventId: 'e', reconcilesReserveId: 'r' };

/** Valores independentes ligados a um único catálogo de exemplo em BRL. */
function fixture(balance: ExactRational | null, paid: ExactRational | null): ReservePaymentInput {
  const common = { contextId: 'veiculo-A', competence: '2026-12' };
  return {
    partition: partitionCostRecognitionMetadata([reserve, payment], 2), paymentIndex: 1,
    openingBalance: { ...common, costItemId: 'r', value: balance },
    disbursement: { ...common, costItemId: 'p', value: paid },
  };
}

describe('apuração de um pagamento a partir do saldo de reserva', () => {
  it.each([
    ['100', '70', '70', '30', '0'], ['70', '70', '70', '0', '0'],
    ['30', '70', '30', '0', '40'], ['0', '70', '0', '0', '70'], ['30', '0', '0', '30', '0'],
  ])('saldo %s e desembolso %s', (balance, paid, covered, remaining, uncovered) => {
    expect(calculateReservePayment(fixture(amount(balance), amount(paid)), limits)).toEqual({
      status: 'calculated', paid: amount(paid), covered: amount(covered), remainingBalance: amount(remaining),
      uncovered: amount(uncovered),
    });
  });

  it('preserva frações e não altera o saldo de entrada ao repetir o cálculo', () => {
    const input = fixture(amount('3', '10'), amount('59', '200'));
    const result = calculateReservePayment(input, limits);
    expect(result).toEqual({ status: 'calculated', paid: amount('59','200'), covered: amount('59','200'),
      remainingBalance: amount('1','200'), uncovered: amount('0') });
    expect(calculateReservePayment(input, limits)).toEqual(result);
    expect(input.openingBalance.value).toEqual(amount('3','10'));
  });

  it('suspende valores ausentes ou negativos e política inválida', () => {
    for (const input of [fixture(null, amount('1')), fixture(amount('1'), null),
      fixture(amount('-1'), amount('1')), fixture(amount('1'), amount('-1'))]) {
      expect(calculateReservePayment(input, limits).status).toBe('unavailable');
    }
    expect(calculateReservePayment(fixture(amount('1'), amount('2')), { ...limits, maxDigits: 0 }).status).toBe('unavailable');
  });

  it('rejeita troca de lançamentos, de contexto ou de competência', () => {
    const input = fixture(amount('5'), amount('3'));
    for (const patch of [{ costItemId: 'p' }, { contextId: 'veiculo-B' }, { competence: '2027-01' }]) {
      expect(calculateReservePayment({ ...input, openingBalance: { ...input.openingBalance, ...patch } }, limits).status).toBe('unavailable');
    }
    expect(calculateReservePayment({ ...input, disbursement: { ...input.disbursement, costItemId: 'r' } }, limits).status).toBe('unavailable');
  });

  it('rejeita vínculo inconclusivo, índice inexistente e catálogo incompleto', () => {
    const input = fixture(amount('5'), amount('3'));
    for (const partition of [partitionCostRecognitionMetadata([reserve, payment, reserve], 3),
      partitionCostRecognitionMetadata([reserve, payment, { ...payment, eventId: 'outro' }], 3),
      partitionCostRecognitionMetadata([reserve, payment, null], 3), partitionCostRecognitionMetadata([payment], 0)]) {
      expect(calculateReservePayment({ ...input, partition }, limits).status).toBe('unavailable');
    }
    expect(calculateReservePayment({ ...input, paymentIndex: 7 }, limits).status).toBe('unavailable');
  });
});
