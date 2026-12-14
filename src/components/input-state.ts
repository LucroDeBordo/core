/** MPL-2.0 · RCF §4.2 · FT-016. */
import type { Dispatch, SetStateAction } from 'react';

export type InputState<T> = readonly [T, Dispatch<SetStateAction<T>>];

/** Liga o editor de um campo ao documento ativo, preservando as demais edições do mesmo evento. */
export function inputField<T, K extends keyof T>([current, setCurrent]: InputState<T>, key: K): InputState<T[K]> {
  return [current[key], change => setCurrent(previous => {
    const value = typeof change === 'function'
      ? (change as (before: T[K]) => T[K])(previous[key])
      : change;
    return Object.is(value, previous[key]) ? previous : { ...previous, [key]: value };
  })];
}
