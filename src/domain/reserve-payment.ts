/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: https://github.com/LucroDeBordo/core · RCF §§4, 6.2 e 8.1 · FT-003.47.
 * Autoria: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */

import type { CostRecognitionPartitionResult } from './cost-recognition-partition';
import { resolvePaymentReserveReferences } from './payment-reserve-references';
import type { ExactLimits, ExactRational } from './exact';
import { compareExactRationals } from './exact-compare';
import { calculateExactSum } from './exact-sum';

/** Um valor em reais do catálogo, com a identidade e o período a que se refere. */
export interface ReserveEntryAmount {
  readonly costItemId: string;
  readonly contextId: string;
  readonly competence: string;
  readonly value: ExactRational | null;
}

/** Posição do pagamento no catálogo original e valores declarados para sua liquidação. */
export interface ReservePaymentInput {
  readonly partition: CostRecognitionPartitionResult;
  readonly paymentIndex: number;
  readonly openingBalance: ReserveEntryAmount;
  readonly disbursement: ReserveEntryAmount;
}

/** Preserva a parcela descoberta e a saída de caixa integral, na mesma moeda. */
export type ReservePaymentResult =
  | { readonly status: 'calculated'; readonly paid: ExactRational; readonly covered: ExactRational;
      readonly remainingBalance: ExactRational; readonly uncovered: ExactRational }
  | { readonly status: 'unavailable'; readonly reason: string };

/** Produz um impedimento local ao cálculo solicitado. */
function unavailable(reason: string): ReservePaymentResult {
  return Object.freeze({ status: 'unavailable', reason });
}

const zero: ExactRational = Object.freeze({ numerator: '0', denominator: '1' });

/** Apura um pagamento isolado contra o saldo acumulado declarado, sem alterar lançamentos. */
export function calculateReservePayment(input: ReservePaymentInput, limits: ExactLimits): ReservePaymentResult {
  const { partition, paymentIndex, openingBalance, disbursement } = input;
  if (partition.status !== 'partitioned') return unavailable('Catálogo incompleto para vincular o pagamento.');
  const resolved = resolvePaymentReserveReferences(partition);
  const reference = resolved.status === 'evaluated' && resolved.references.find(ref => ref.paymentIndex === paymentIndex);
  if (!reference || reference.status !== 'linked') return unavailable('O pagamento precisa de uma única reserva identificada.');

  // O índice é o do catálogo original; a posição dentro de cada grupo pode ser diferente.
  const payment = partition.groups['actual-payment'].find(entry => entry.index === paymentIndex);
  if (!payment || disbursement.costItemId !== payment.metadata.costItemId ||
      openingBalance.costItemId !== payment.metadata.reconcilesReserveId) {
    return unavailable('Os valores declarados pertencem a outros lançamentos.');
  }
  // Une quantia e lançamento pelo ID; duplicatas tornam a atribuição ambígua até com índice conhecido.
  let matchingPayments = 0;
  for (const group of Object.values(partition.groups)) {
    for (const entry of group) {
      if (entry.metadata.costItemId !== disbursement.costItemId) continue;
      matchingPayments += 1;
      if (matchingPayments > 1) {
        return unavailable('Identidade ambígua para o valor do pagamento.');
      }
    }
  }
  if (!openingBalance.contextId.trim() || !openingBalance.competence.trim() ||
      openingBalance.contextId !== disbursement.contextId || openingBalance.competence !== disbursement.competence) {
    return unavailable('Saldo e pagamento exigem o mesmo contexto e a mesma competência.');
  }
  return settleReserveAmounts(openingBalance.value, disbursement.value, limits);
}

/** Aplica um único saldo a um desembolso já identificado e totalizado no mesmo contexto. */
export function settleReserveAmounts(
  openingValue: ExactRational | null, disbursedValue: ExactRational | null, limits: ExactLimits,
): ReservePaymentResult {
  if (openingValue === null || disbursedValue === null) return unavailable('Saldo ou pagamento ainda não informado.');

  // A soma com zero usa o normalizador racional e devolve um snapshot próprio para a saída.
  const balance = calculateExactSum('add', openingValue, zero, limits);
  if (balance.status !== 'ready') return unavailable(balance.reason);
  const paid = calculateExactSum('add', disbursedValue, zero, limits);
  if (paid.status !== 'ready') return unavailable(paid.reason);
  if (balance.value.numerator.startsWith('-') || paid.value.numerator.startsWith('-')) {
    return unavailable('Saldo e desembolso precisam ser não negativos.');
  }
  const order = compareExactRationals(balance.value, paid.value, limits);
  if (order.status !== 'ready') return unavailable(order.reason);
  const covered = order.order < 0 ? balance.value : paid.value;
  const excess = order.order < 0
    ? calculateExactSum('subtract', paid.value, balance.value, limits)
    : calculateExactSum('subtract', balance.value, paid.value, limits);
  if (excess.status !== 'ready') return unavailable(excess.reason);
  return Object.freeze({
    status: 'calculated', paid: paid.value, covered,
    remainingBalance: order.order < 0 ? zero : excess.value,
    uncovered: order.order < 0 ? excess.value : zero,
  });
}
