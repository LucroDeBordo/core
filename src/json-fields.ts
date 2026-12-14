/* MPL-2.0 · RCF §4.2. */
import * as v from 'valibot';

export function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

/** Valida objetos de um arquivo sem completar campos ausentes ou descartar campos extras. */
export function fields<const T extends v.ObjectEntries>(entries: T) {
  const keys = Object.keys(entries);
  return v.pipe(v.custom<Record<string, unknown>>(value => isRecord(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))), v.strictObject(entries));
}
