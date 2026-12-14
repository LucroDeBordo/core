/* MPL-2.0 · FT-016. */
import { expect, it } from 'vitest';
import { maxCalculationFileBytes, newCalculationDocument, readCalculationFile, writeCalculationFile } from './calculation-file';
import { inspectCalculationInputs } from './calculation-validation';
import { emptyReturnDraft } from './components/return-drafts';
import { createPlannerFileHeader } from './domain/planner-file-header';
import { writeMaintenanceFile } from './maintenance-file';

const exportedAt = '2026-12-14T00:00:00.000Z';

it('preserva entradas incompletas, metadados e valores fora do painel ativo em uma cópia independente', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const metadata = { calculationId, exportedAt, competence: '2026-12' };
  inputs.offer.returnsByContext[''] = { ...emptyReturnDraft, alreadyCountedCost: '0' };
  inputs.fuel.blendsByCycle.highway = { percent: '30,5', volume: '', efficiency: '8' };
  const saved = writeCalculationFile(inputs, metadata);
  if (saved.status !== 'ready') throw Error(saved.reason);
  const opened = readCalculationFile(saved.text);
  if (opened.status !== 'preview') throw Error('Prévia completa esperada.');
  expect(opened.header).toMatchObject({ ...metadata, kind: 'calculation', schemaVersion: 3 });
  expect(opened.inputs).toEqual(inputs);
  inputs.offer.returnsByContext[''] = emptyReturnDraft;
  expect(opened.inputs.offer.returnsByContext[''].alreadyCountedCost).toBe('0');
  expect(newCalculationDocument().calculationId).not.toBe(calculationId);
});

it('identifica o legado como atualização parcial de manutenção, com competência original', () => {
  const header = createPlannerFileHeader(exportedAt, '2025-08');
  if (header.status !== 'compatible-header') throw Error(header.reason);
  const draft = newCalculationDocument().inputs.maintenance;
  const file = writeMaintenanceFile(header.header, draft, 4096);
  if (file.status !== 'ready') throw Error(file.reason);
  expect(readCalculationFile(file.text)).toEqual({ status: 'maintenance-only', header: header.header, maintenance: draft });
});

it('restaura os fixos por cenário e migra um arquivo v2 sem criar despesas', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const scenario = inputs.dashboardScenarioId;
  const entry = { id: '12345678-0000-4000-8000-123456789012', name: 'Seguro', amount: '120,', period: 'year', enabled: false, archived: true } as const;
  inputs.fixedExpensesByScenario[scenario] = [entry];
  const saved = writeCalculationFile(inputs, { calculationId, competence: '2026-12', exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  expect(readCalculationFile(saved.text)).toMatchObject({ status: 'preview', inputs });
  const raw = JSON.parse(saved.text);
  delete raw.data.fixedExpensesByScenario;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  raw.header.schemaVersion = raw.header.exportVersion = 2;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { calculationId }, inputs: { ...inputs, fixedExpensesByScenario: {} } });
  for (const invalid of [{ [scenario]: [entry, entry] }, { desconhecido: [entry] }, { [scenario]: [{ ...entry, period: 'invalid' }] }]) {
    expect(inspectCalculationInputs({ ...inputs, fixedExpensesByScenario: invalid }).status).toBe('unavailable');
  }
});

it('recusa versão desconhecida, ID inválido, arquivos grandes e perda silenciosa de campos', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const metadata = { calculationId, exportedAt, competence: null };
  const saved = writeCalculationFile(inputs, metadata);
  if (saved.status !== 'ready') throw Error(saved.reason);
  const raw = JSON.parse(saved.text);
  for (const patch of [{ exportVersion: 10 }, { kind: 'other' }, { calculationId: '123' }, { extra: 1 }]) {
    expect(readCalculationFile(JSON.stringify({ ...raw, header: { ...raw.header, ...patch } })).status).toBe('unavailable');
  }
  expect(readCalculationFile('á'.repeat(maxCalculationFileBytes / 2 + 1)).status).toBe('unavailable');
  expect(inspectCalculationInputs({ ...inputs, maintenance: { ...inputs.maintenance, unexpected: true } }).status).toBe('unavailable');
  const invalidOffer = { ...inputs.offer, policiesByContext: [], flowByContext: { unknown: {} } };
  expect(inspectCalculationInputs({ ...inputs, offer: invalidOffer }).status).toBe('unavailable');
});
