/** MPL-2.0 · RCF §§4.2 e 9.1 · Issue #3. */
import * as v from 'valibot';
import { maxSimulationTextLength } from './simulation-input';
import { fields, isRecord } from '../json-fields';

const textField = v.pipe(v.string(), v.maxLength(maxSimulationTextLength));
const draftSchema = fields({
  basis: v.picklist(['distance', 'time']),
  distanceKm: textField,
  durationMinutes: textField,
  variableCostPerKm: textField,
  timeRatePerHour: textField,
  minimumCost: textField,
  maximumCost: textField,
  alreadyCountedCost: textField,
});

export type ReturnDraft = Readonly<v.InferOutput<typeof draftSchema>>;
export const emptyReturnDraft: ReturnDraft = Object.freeze({
  basis: 'distance',
  distanceKm: '',
  durationMinutes: '',
  variableCostPerKm: '',
  timeRatePerHour: '',
  minimumCost: '',
  maximumCost: '',
  alreadyCountedCost: '',
});

export function inspectReturnDrafts(input: unknown, contextIds: readonly string[]) {
  if (!isRecord(input)) {
    return { status: 'unavailable', reason: 'Os retornos precisam estar agrupados por contexto.' } as const;
  }
  const allowed = new Set(['', ...contextIds]);
  const drafts: Record<string, ReturnDraft> = Object.create(null);
  for (const [key, value] of Object.entries(input)) {
    if (!allowed.has(key)) return { status: 'unavailable', reason: 'O arquivo contém um contexto de retorno desconhecido.' } as const;
    const result = v.safeParse(draftSchema, value);
    if (!result.success) return { status: 'unavailable', reason: 'Confira os campos, a modalidade e o tamanho dos dados de retorno.' } as const;
    drafts[key] = result.output;
  }
  return { status: 'ready', drafts } as const;
}
