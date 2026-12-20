/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: https://github.com/LucroDeBordo/core · RCF §§4, 6.2 e 8.1 · FT-003.48.
 * Autoria: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */

import type { CostRecognitionPartitionResult } from './cost-recognition-partition';
import type { ExactLimits, ExactRational } from './exact';
import { calculateExactSum } from './exact-sum';
import { compareExactRationals } from './exact-compare';
import { resolvePaymentReserveReferences } from './payment-reserve-references';
import { settleReserveAmounts, type ReserveEntryAmount, type ReservePaymentResult } from './reserve-payment';

/** Quantia confirmada com a identidade do fato a que o pagamento se refere. */
export interface PeriodPayment extends ReserveEntryAmount {
  readonly eventId: string;
}

/** Resumo fechado dos pagamentos explicitamente vinculados a uma reserva no período selecionado. */
export type ReservePeriodResult =
  | Extract<ReservePaymentResult, { status: 'unavailable' }>
  | (Extract<ReservePaymentResult, { status: 'calculated' }> & {
      readonly reserveId: string; readonly contextId: string; readonly competence: string;
      readonly paymentIds: readonly string[];
    });

/** Descreve o impedimento sem produzir totais parciais que se confundam com o saldo da competência. */
function unavailable(reason: string): ReservePeriodResult {
  return Object.freeze({ status: 'unavailable', reason });
}

/** Confere eventos e quantias no catálogo do contexto antes de consumir o saldo uma única vez. */
export function reconcileReservePeriod(
  partition: CostRecognitionPartitionResult, opening: ReserveEntryAmount,
  amounts: readonly PeriodPayment[], limits: ExactLimits,
): ReservePeriodResult {
  if (partition.status !== 'partitioned') return unavailable('Catálogo incompleto na competência.');
  if (!opening.contextId.trim() || !opening.competence.trim()) return unavailable('Contexto e competência são obrigatórios.');
  const payments = partition.groups['actual-payment'];
  if (!Array.isArray(amounts) || amounts.length > payments.length) return unavailable('Quantias incompatíveis com o catálogo.');

  const ids = new Map<string, number>();
  const events = new Map<string, number>();
  for (const entries of Object.values(partition.groups)) {
    for (const { metadata } of entries) {
      ids.set(metadata.costItemId, (ids.get(metadata.costItemId) ?? 0) + 1);
      if (metadata.recognition === 'actual-payment' && metadata.eventId !== null) {
        events.set(metadata.eventId, (events.get(metadata.eventId) ?? 0) + 1);
      }
    }
  }
  const reserve = partition.groups['planned-reserve'].find(entry => entry.metadata.costItemId === opening.costItemId);
  if (!reserve || ids.get(opening.costItemId) !== 1) return unavailable('Reserva ausente ou ambígua.');

  const byId = new Map<string, PeriodPayment>();
  for (const amount of amounts) {
    if (byId.has(amount.costItemId)) return unavailable('Quantia de pagamento repetida.');
    if (amount.contextId !== opening.contextId || amount.competence !== opening.competence) {
      return unavailable('Quantias de outro contexto ou competência.');
    }
    byId.set(amount.costItemId, amount);
  }
  const resolved = resolvePaymentReserveReferences(partition);
  if (resolved.status !== 'evaluated') return unavailable('Não foi possível avaliar os vínculos.');

  // As referências usam índices do catálogo original, mesmo quando os grupos intercalam naturezas.
  const byIndex = new Map(payments.map(entry => [entry.index, entry.metadata]));
  const paymentIds: string[] = [];
  const zero: ExactRational = { numerator: '0', denominator: '1' };
  let total = zero;
  for (const reference of resolved.references) {
    const payment = byIndex.get(reference.paymentIndex);
    if (payment?.reconcilesReserveId !== opening.costItemId) continue;
    if (reference.status !== 'linked' || ids.get(payment.costItemId) !== 1) return unavailable('Identidade ambígua no pagamento.');
    const amount = byId.get(payment.costItemId);
    if (!amount || amount.value === null) return unavailable('Pagamento vinculado sem quantia informada.');
    if (!payment.eventId || payment.eventId !== amount.eventId || events.get(payment.eventId) !== 1) {
      return unavailable('Evento ausente, divergente ou repetido. Conferir antes de totalizar.');
    }
    const sign = compareExactRationals(amount.value, zero, limits);
    if (sign.status !== 'ready') return unavailable(sign.reason);
    if (sign.order < 0) return unavailable('Desembolso negativo.');
    const sum = calculateExactSum('add', total, amount.value, limits);
    if (sum.status !== 'ready') return unavailable(sum.reason);
    total = sum.value;
    paymentIds.push(payment.costItemId);
    byId.delete(payment.costItemId);
  }
  if (byId.size) return unavailable('Há quantias sem vínculo com a reserva selecionada.');
  const result = settleReserveAmounts(opening.value, total, limits);
  if (result.status !== 'calculated') return result;
  return Object.freeze({ ...result, reserveId: opening.costItemId, contextId: opening.contextId,
    competence: opening.competence, paymentIds: Object.freeze(paymentIds) });
}
