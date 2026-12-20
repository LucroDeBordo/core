/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: https://github.com/LucroDeBordo/core · RCF §§4 e 8.1 · FT-003.46.
 * Autoria: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */

import type { CostRecognitionPartitionResult } from './cost-recognition-partition';

/** Descreve o vínculo por identidade, incluindo cada índice quando o alvo é ambíguo. */
export interface PaymentReserveReference {
  readonly paymentIndex: number;
  readonly status: 'not-declared' | 'missing' | 'ambiguous' | 'wrong-recognition' | 'linked';
  readonly targetIndices: readonly number[];
}

/** Expõe a partição de origem quando sua incompletude impede verificar unicidade. */
export type PaymentReserveReferences =
  | { readonly status: 'unavailable'; readonly partition: CostRecognitionPartitionResult }
  | { readonly status: 'evaluated'; readonly references: readonly PaymentReserveReference[] };

/** Índices na ordem original e natureza do único alvo quando ele é inequívoco. */
interface Target {
  readonly indices: number[];
  readonly isReserve: boolean;
}

const noIndices: readonly number[] = Object.freeze([]);

/**
 * Localiza a reserva indicada por cada pagamento de um único catálogo contextual.
 * Os vínculos estruturais preservam lançamentos distintos, mesmo com a mesma reserva.
 */
export function resolvePaymentReserveReferences(partition: CostRecognitionPartitionResult): PaymentReserveReferences {
  if (partition.status !== 'partitioned') return Object.freeze({ status: 'unavailable', partition });

  // Todos os tipos participam da unicidade de ID, inclusive despesas e pagamentos.
  const targets = new Map<string, Target>();
  for (const entries of Object.values(partition.groups)) {
    for (const { index, metadata } of entries) {
      const existing = targets.get(metadata.costItemId);
      if (existing) existing.indices.push(index);
      else targets.set(metadata.costItemId, { indices: [index], isReserve: metadata.recognition === 'planned-reserve' });
    }
  }
  for (const { indices } of targets.values()) {
    if (indices.length > 1) indices.sort((left, right) => left - right);
    Object.freeze(indices);
  }

  const references = partition.groups['actual-payment'].map(({ index, metadata }): PaymentReserveReference => {
    const id = metadata.reconcilesReserveId;
    const target = id === null ? undefined : targets.get(id);
    let status: PaymentReserveReference['status'];
    if (id === null) status = 'not-declared';
    else if (!target) status = 'missing';
    else if (target.indices.length > 1) status = 'ambiguous';
    else status = target.isReserve ? 'linked' : 'wrong-recognition';
    return Object.freeze({ paymentIndex: index, status, targetIndices: target?.indices ?? noIndices });
  });
  return Object.freeze({ status: 'evaluated', references: Object.freeze(references) });
}
