/** MPL-2.0 · RCF §4.2 · FT-006.3a. */
import { check, literal, nullable, pipe, regex, safeParse, strictObject, string, type InferOutput } from 'valibot';

const formatIdentity = Object.freeze({ schemaVersion: 1, applicationId: 'jcem.pro-uber', exportVersion: 1 } as const);

function canonicalUtc(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(value)) return false;
  const instant = Date.parse(value);
  return Number.isFinite(instant) && new Date(instant).toISOString() === value;
}

export const fileDateFields = {
  exportedAt: pipe(string(), check(canonicalUtc)),
  competence: nullable(pipe(string(), regex(/^\d{4}-(?:0[1-9]|1[0-2])$/u))),
};

const headerSchema = strictObject({
  schemaVersion: literal(formatIdentity.schemaVersion),
  applicationId: literal(formatIdentity.applicationId),
  exportVersion: literal(formatIdentity.exportVersion),
  ...fileDateFields,
});

export type PlannerFileHeader = Readonly<InferOutput<typeof headerSchema>>;

/** Valida exclusivamente o cabeçalho, antes do exame do conteúdo do arquivo. */
export function inspectPlannerFileHeader(input: unknown) {
  const parsed = safeParse(headerSchema, input);
  if (!parsed.success) return { status: 'unavailable', reason: 'Confira a origem, as versões, a data de exportação e a competência do arquivo.' } as const;
  const header: PlannerFileHeader = Object.freeze({
    ...formatIdentity, exportedAt: parsed.output.exportedAt, competence: parsed.output.competence,
  });
  return { status: 'compatible-header', header } as const;
}

/** O chamador fornece o instante da exportação para que a mesma entrada seja reproduzível. */
export function createPlannerFileHeader(exportedAt: string, competence: string | null) {
  return inspectPlannerFileHeader({ ...formatIdentity, exportedAt, competence });
}
