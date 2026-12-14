/* MPL-2.0 · RCF §4.2 · FT-016.7. */
import { readCalculationFile, writeCalculationFile, type CalculationDocument } from './calculation-file';

const prefix = 'jcem.pro-uber:calculation:';
const unavailable = (reason: string) => ({ status: 'unavailable', reason }) as const;
type SavedItem = { calculationId: string; competence: string | null; exportedAt: string };

export function saveLocalCalculation(storage: Storage, doc: CalculationDocument, exportedAt: string, expectedText: string | null) {
  const serialized = writeCalculationFile(doc.inputs, { calculationId: doc.calculationId, competence: doc.competence, exportedAt });
  if (serialized.status !== 'ready') return serialized;
  const key = prefix + doc.calculationId;
  try {
    const current = storage.getItem(key);
    if (current !== serialized.text) {
      if (current !== expectedText) return { status: 'conflict', reason: 'A cópia salva foi alterada ou removida. Exporte suas alterações antes de reabrir o cálculo.' } as const;
      storage.setItem(key, serialized.text);
      if (storage.getItem(key) !== serialized.text) return unavailable('A gravação do cálculo não pôde ser confirmada.');
    }
    return { status: 'saved', text: serialized.text } as const;
  } catch {
    return unavailable('Não foi possível salvar. Verifique o espaço e a permissão de armazenamento neste navegador.');
  }
}

function inspectEntry(id: string, text: string | null) {
  if (text === null) return unavailable('Cálculo salvo não encontrado.');
  const parsed = readCalculationFile(text);
  if (parsed.status !== 'preview') return unavailable('O registro salvo contém um arquivo inválido ou incompleto.');
  if (parsed.header.calculationId !== id) return unavailable('A identificação do cálculo diverge da chave de armazenamento.');
  const { competence, exportedAt } = parsed.header;
  return { status: 'ready', text, exportedAt, document: { inputs: parsed.inputs, calculationId: id, competence } } as const;
}

export function loadLocalCalculation(storage: Storage, id: string) {
  try {
    return inspectEntry(id, storage.getItem(prefix + id));
  } catch {
    return unavailable('O navegador não permitiu ler o cálculo salvo.');
  }
}

export function listLocalCalculations(storage: Storage) {
  try {
    const items: SavedItem[] = [];
    let invalidCount = 0;
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const id = key.slice(prefix.length);
      const entry = inspectEntry(id, storage.getItem(key));
      if (entry.status !== 'ready') invalidCount++;
      else items.push({ calculationId: id, competence: entry.document.competence, exportedAt: entry.exportedAt });
    }
    items.sort((a, b) => b.exportedAt.localeCompare(a.exportedAt) || a.calculationId.localeCompare(b.calculationId));
    return { status: 'ready', items, invalidCount } as const;
  } catch {
    return unavailable('O navegador não permitiu consultar os cálculos salvos.');
  }
}
