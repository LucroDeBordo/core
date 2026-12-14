/* MPL-2.0 · FT-016.7. */
import { expect, it, vi } from 'vitest';
import { newCalculationDocument } from './calculation-file';
import { listLocalCalculations, loadLocalCalculation, saveLocalCalculation } from './calculation-storage';

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() { return items.size; },
    key: i => [...items.keys()][i] ?? null,
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => { items.set(key, value); },
    removeItem: key => { items.delete(key); },
    clear: () => items.clear(),
  };
}
const stamp = '2026-12-14T00:00:00.000Z';
const prefix = 'jcem.pro-uber:calculation:';

it('salva separadamente, detecta edição e remoção e preserva a cópia quando falta espaço', () => {
  const storage = memoryStorage();
  const a = newCalculationDocument(), b = newCalculationDocument();
  const first = saveLocalCalculation(storage, a, stamp, null);
  if (first.status !== 'saved') throw Error(first.reason);
  expect(saveLocalCalculation(storage, b, stamp, null).status).toBe('saved');
  const write = vi.spyOn(storage, 'setItem');
  expect(saveLocalCalculation(storage, a, stamp, null)).toEqual(first);
  expect(write).not.toHaveBeenCalled();
  a.inputs.offer.destination = 'Centro';
  expect(saveLocalCalculation(storage, a, stamp, null).status).toBe('conflict');
  write.mockImplementationOnce(() => { throw Error('quota'); });
  expect(saveLocalCalculation(storage, a, stamp, first.text).status).toBe('unavailable');
  expect(loadLocalCalculation(storage, a.calculationId)).toMatchObject({ status: 'ready', text: first.text });
  storage.removeItem(prefix + a.calculationId);
  expect(saveLocalCalculation(storage, a, stamp, first.text).status).toBe('conflict');
  expect(loadLocalCalculation(storage, b.calculationId)).toMatchObject({ status: 'ready', document: b });
});

it('lista apenas registros válidos do planejador e preserva registros incompatíveis', () => {
  const storage = memoryStorage();
  const a = newCalculationDocument();
  const result = saveLocalCalculation(storage, a, stamp, null);
  if (result.status !== 'saved') throw Error(result.reason);
  storage.setItem('outro-aplicativo', 'externo');
  storage.setItem(prefix + 'outro-id', result.text);
  storage.setItem(prefix + 'arquivo-danificado', '{');
  expect(listLocalCalculations(storage)).toEqual({
    status: 'ready', items: [{ calculationId: a.calculationId, competence: null, exportedAt: stamp }], invalidCount: 2,
  });
  expect(storage.length).toBe(4);
  vi.spyOn(storage, 'getItem').mockImplementation(() => { throw Error('acesso'); });
  expect(listLocalCalculations(storage).status).toBe('unavailable');
});
