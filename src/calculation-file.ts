/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · RCF §4.2 · FT-016. */
import * as v from 'valibot';
import { createCalculationInputs, type CalculationInputs } from './calculation-inputs';
import { inspectCalculationInputs } from './calculation-validation';
import { fileDateFields } from './domain/planner-file-header';
import { fields, isRecord } from './json-fields';
import { inspectMaintenanceFile } from './maintenance-file';

export const maxCalculationFileBytes = 8 * 1024 * 1024;
const identity = { applicationId: 'jcem.pro-uber', kind: 'calculation', schemaVersion: 16, exportVersion: 16 } as const;
const headerSchema = fields({
  applicationId: v.literal(identity.applicationId), kind: v.literal(identity.kind),
  schemaVersion: v.literal(identity.schemaVersion), exportVersion: v.literal(identity.exportVersion),
  calculationId: v.pipe(v.string(), v.uuid()), ...fileDateFields,
});
type FileMetadata = Pick<v.InferOutput<typeof headerSchema>, 'calculationId' | 'exportedAt' | 'competence'>;
export type CalculationDocument = Omit<FileMetadata, 'exportedAt'> & { inputs: CalculationInputs };
export function newPlannerId(): string {
  let calculationId: string;
  if (typeof crypto.randomUUID === 'function') calculationId = crypto.randomUUID();
  else {
    // O servidor de desenvolvimento em HTTP também pode ser aberto pelo IP da rede.
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    calculationId = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
  }
  return calculationId;
}
export function newCalculationDocument(): CalculationDocument {
  return { calculationId: newPlannerId(), competence: null, inputs: createCalculationInputs() };
}
const envelopeSchema = fields({ header: headerSchema, data: v.unknown() });
const utf8 = new TextEncoder();
const unavailable = (reason: string) => ({ status: 'unavailable', reason }) as const;

function fits(text: string) {
  return text.length <= maxCalculationFileBytes && utf8.encode(text).byteLength <= maxCalculationFileBytes;
}

/** LocalStorage e download recebem o mesmo documento e a mesma validação. */
export function writeCalculationFile(inputs: CalculationInputs, metadata: FileMetadata) {
  const header = v.safeParse(headerSchema, { ...identity, ...metadata });
  if (!header.success) return unavailable('Confira a identificação, a data e a competência do cálculo.');
  const checked = inspectCalculationInputs(inputs, identity.schemaVersion);
  if (checked.status === 'unavailable') return checked;
  const text = JSON.stringify({ header: header.output, data: checked.inputs });
  if (!fits(text)) return unavailable('O cálculo excede o limite de 8 MiB em UTF-8.');
  return { status: 'ready', text } as const;
}

export function readCalculationFile(text: string) {
  if (typeof text !== 'string' || !fits(text)) return unavailable('Confira o texto e o limite de 8 MiB do arquivo.');
  let raw: unknown;
  try { raw = JSON.parse(text); }
  catch { return unavailable('O arquivo contém JSON inválido.'); }
  if (isRecord(raw) && isRecord(raw.header) && raw.header.schemaVersion === 1) {
    const legacy = inspectMaintenanceFile(raw);
    if (legacy.status === 'unavailable') return legacy;
    return { status: 'maintenance-only', header: legacy.header, maintenance: legacy.draft } as const;
  }
  let sourceVersion: 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 = identity.schemaVersion;
  if (isRecord(raw) && isRecord(raw.header) && isRecord(raw.data) && raw.header.schemaVersion === raw.header.exportVersion) {
    const version = raw.header.schemaVersion;
    if (version === 4 || version === 5 || version === 6 || version === 7 || version === 8 || version === 9 || version === 10 || version === 11 || version === 12 || version === 13 || version === 14 || version === 15) {
      sourceVersion = version;
      raw = { ...raw, header: { ...raw.header, schemaVersion: identity.schemaVersion, exportVersion: identity.exportVersion } };
    } else if (!Object.hasOwn(raw.data, 'usageExpensesByScenario') &&
      (version === 3 || (version === 2 && !Object.hasOwn(raw.data, 'fixedExpensesByScenario')))) {
      sourceVersion = version;
      const data = version === 2 ? { ...raw.data, fixedExpensesByScenario: {} } : raw.data;
      raw = { ...raw, header: { ...raw.header, schemaVersion: identity.schemaVersion, exportVersion: identity.exportVersion }, data: { ...data, usageExpensesByScenario: {} } };
    }
  }
  const envelope = v.safeParse(envelopeSchema, raw);
  if (!envelope.success) return unavailable('Tipo, versão ou cabeçalho do arquivo de cálculo incompatível.');
  const checked = inspectCalculationInputs(envelope.output.data, sourceVersion);
  if (checked.status === 'unavailable') return checked;
  return { status: 'preview', header: { ...envelope.output.header, schemaVersion: sourceVersion, exportVersion: sourceVersion }, inputs: checked.inputs } as const;
}
