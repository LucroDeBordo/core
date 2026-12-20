/**
 * @license MPL-2.0 — https://www.mozilla.org/MPL/2.0/
 * Origem: https://github.com/LucroDeBordo/core · RCF §§4 e 8.1 · FT-003.46.
 * Autoria: JeanCarloEM <jeancarlo@jeancarloem.com>.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { partitionCostRecognitionMetadata } from './cost-recognition-partition';
import { resolvePaymentReserveReferences } from './payment-reserve-references';

/** Casos fixados antes da implementação, exclusivos dos testes. */
const cases: { columns: string[]; records: (string | null)[][]; expected: unknown[] } =
  JSON.parse(readFileSync(new URL('../../.ia.rules/state/contexts/FT-001/payment-reserve-reference-cases.json', import.meta.url), 'utf8'));
const records = cases.records.map(row => Object.fromEntries(cases.columns.map((key, i) => [key, row[i]])));

describe('vínculo estrutural dos pagamentos com as reservas', () => {
  it('preserva a ordem e resolve o catálogo completo segundo as sete expectativas publicadas', () => {
    const partition = partitionCostRecognitionMetadata(records, records.length);
    const snapshot = JSON.stringify(partition);
    const result = resolvePaymentReserveReferences(partition);
    expect(result).toEqual({ status: 'evaluated', references: cases.expected });
    expect(JSON.stringify(partition)).toBe(snapshot);
    expect(Object.isFrozen(result)).toBe(true);
    if (result.status !== 'evaluated') throw new Error('Esperava referências avaliadas');
    expect(Object.isFrozen(result.references)).toBe(true);
    for (const reference of result.references) {
      expect(Object.isFrozen(reference)).toBe(true);
      expect(Object.isFrozen(reference.targetIndices)).toBe(true);
    }
  });

  it('bloqueia unicidade em partição parcial e preserva o diagnóstico', () => {
    const partition = partitionCostRecognitionMetadata([...records, null], records.length + 1);
    expect(partition.status).toBe('partial');
    const result = resolvePaymentReserveReferences(partition);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') expect(result.partition).toBe(partition);
  });

  it('propaga a indisponibilidade da partição por limite de recursos', () => {
    const partition = partitionCostRecognitionMetadata(records, 0);
    expect(partition.status).toBe('unavailable');
    expect(resolvePaymentReserveReferences(partition)).toEqual({ status: 'unavailable', partition });
  });

  it('preserva os índices originais nas colisões entre naturezas diferentes', () => {
    const partition = partitionCostRecognitionMetadata([
      { ...records[2], recognition: 'economic-accrual' }, records[0], records[2],
    ], 3);
    expect(resolvePaymentReserveReferences(partition)).toEqual({
      status: 'evaluated', references: [{ paymentIndex: 1, status: 'ambiguous', targetIndices: [0, 2] }],
    });
  });

  it('aceita um catálogo vazio sem produzir pagamentos', () => {
    expect(resolvePaymentReserveReferences(partitionCostRecognitionMetadata([], 0))).toEqual({
      status: 'evaluated', references: [],
    });
  });
});
