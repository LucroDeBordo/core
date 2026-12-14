/** MPL-2.0 · RCF §4.2 · FT-006.3b. */
import { safeParse, strictObject, unknown as unknownValue } from 'valibot';
import { createMaintenanceDraftRecord, inspectMaintenanceDraft, type MaintenanceDraft } from './components/maintenance-draft';
import { inspectPlannerFileHeader, type PlannerFileHeader } from './domain/planner-file-header';

const envelopeSchema = strictObject({
  header: unknownValue(),
  data: strictObject({ maintenanceDraft: unknownValue() }),
});
const utf8 = new TextEncoder();

function fitsFile(text: string, maxBytes: number): boolean {
  return text.length <= maxBytes && utf8.encode(text).byteLength <= maxBytes;
}

function unavailable(reason: string) {
  return { status: 'unavailable', reason } as const;
}

/** Produz uma cópia determinística das entradas do editor de manutenção. */
export function writeMaintenanceFile(header: PlannerFileHeader, draft: MaintenanceDraft, maxBytes: number) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) return unavailable('Limite de arquivo inválido.');
  const checkedHeader = inspectPlannerFileHeader(header);
  if (checkedHeader.status === 'unavailable') return checkedHeader;
  const record = createMaintenanceDraftRecord(draft);
  const checkedDraft = inspectMaintenanceDraft(record);
  if (checkedDraft.status === 'unavailable') return checkedDraft;
  const text = JSON.stringify({ header: checkedHeader.header, data: { maintenanceDraft: record } });
  if (!fitsFile(text, maxBytes)) return unavailable('O arquivo excede o limite em bytes UTF-8.');
  return { status: 'ready', text } as const;
}

/** Valida em memória a seção suportada antes de oferecer as entradas à prévia de importação. */
export function readMaintenanceFile(text: string, maxBytes: number) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) return unavailable('Limite de arquivo inválido.');
  if (typeof text !== 'string' || !fitsFile(text, maxBytes)) return unavailable('Confira o texto e o limite em bytes UTF-8.');
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    return unavailable('O arquivo contém JSON inválido.');
  }
  return inspectMaintenanceFile(input);
}

export function inspectMaintenanceFile(input: unknown) {
  const envelope = safeParse(envelopeSchema, input);
  if (!envelope.success) return unavailable('O arquivo precisa de um cabeçalho e da seção de manutenção reconhecida.');
  const checkedHeader = inspectPlannerFileHeader(envelope.output.header);
  if (checkedHeader.status === 'unavailable') return checkedHeader;
  const checkedDraft = inspectMaintenanceDraft(envelope.output.data.maintenanceDraft);
  if (checkedDraft.status === 'unavailable') return checkedDraft;
  return { status: 'preview', header: checkedHeader.header, draft: checkedDraft.draft } as const;
}
