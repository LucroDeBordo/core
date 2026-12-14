/** MPL-2.0 · RCF §§4.2 e 9.1 · Issue #3. */
import * as v from 'valibot';
import { maxSimulationTextLength } from './simulation-input';

const textField = v.pipe(v.string(), v.maxLength(maxSimulationTextLength));
const draftSchema = v.strictObject({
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

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function inspectReturnDrafts(input: unknown, contextIds: readonly string[]) {
  if (!isPlainObject(input)) {
    return { status: 'unavailable', reason: 'Os retornos precisam estar agrupados por contexto.' } as const;
  }
  const allowed = new Set(['', ...contextIds]);
  const drafts: Record<string, ReturnDraft> = Object.create(null);
  for (const [key, value] of Object.entries(input)) {
    if (!allowed.has(key)) return { status: 'unavailable', reason: 'O arquivo contém um contexto de retorno desconhecido.' } as const;
    if (!isPlainObject(value) || !Object.keys(draftSchema.entries).every(field => Object.hasOwn(value, field))) {
      return { status: 'unavailable', reason: 'Confira os campos do retorno em cada contexto.' } as const;
    }
    const result = v.safeParse(draftSchema, value);
    if (!result.success) return { status: 'unavailable', reason: 'Confira os campos, a modalidade e o tamanho dos dados de retorno.' } as const;
    drafts[key] = result.output;
  }
  return { status: 'ready', drafts } as const;
}
