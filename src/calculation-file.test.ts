/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · RCF §4.2 · FT-016. */
import { emptyFlowDraft } from './components/offer-flow-draft';
import { expect, it } from 'vitest';
import { maxCalculationFileBytes, newCalculationDocument, readCalculationFile, writeCalculationFile } from './calculation-file';
import { inspectCalculationInputs } from './calculation-validation';
import { emptyReturnDraft } from './components/return-drafts';
import { emptyMonthlyProjection } from './components/monthly-projection';
import { INITIAL_EVALUATION_CONTEXTS } from './domain/initial-scenarios';
import { createPlannerFileHeader } from './domain/planner-file-header';
import { writeMaintenanceFile } from './maintenance-file';
import { pirassunungaToll } from './components/usage-expense-references';

const exportedAt = '2026-12-14T00:00:00.000Z';

it('preserva o repasse médio na v16 e migra a v15 sem inventar um valor por viagem', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const id = INITIAL_EVALUATION_CONTEXTS[0].id;
  inputs.offer.flowByContext[id] = { ...emptyFlowDraft, averageDriverPayout: '12,50', offers: '6' };
  inputs.offer.flowByContext[''] = { ...emptyFlowDraft, averageDriverPayout: '0' };
  const file = writeCalculationFile(inputs, { calculationId, exportedAt, competence: '2026-12' });
  if (file.status !== 'ready') throw Error(file.reason);
  expect(readCalculationFile(file.text)).toMatchObject({ status: 'preview', inputs });
  const raw = JSON.parse(file.text);
  raw.header.schemaVersion = raw.header.exportVersion = 15;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  delete raw.data.offer.flowByContext[id].averageDriverPayout;
  delete raw.data.offer.flowByContext[''].averageDriverPayout;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { schemaVersion: 15 },
    inputs: { offer: { flowByContext: { [id]: { offers: '6', averageDriverPayout: '' }, '': { averageDriverPayout: '' } } } } });
  raw.header.schemaVersion = raw.header.exportVersion = 16;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
});

it('preserva eventos por mês e rejeita meses, categorias e versões incompatíveis', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const context = INITIAL_EVALUATION_CONTEXTS[0].id;
  const scenario = inputs.dashboardScenarioId;
  const event = { enabled: true, amount: '120', covered: '70', basis: 'Orçamento da oficina' };
  const row = { id: calculationId, name: 'Lavagem', category: 'trip-cleaning', enabled: true, archived: false,
    unit: 'event', valuesByUnit: { event: { rate: '37,50', quantity: '2' } } } as const;
  inputs.usageExpensesByScenario[scenario] = [row];
  inputs.projectionsByContext[context] = { ...emptyMonthlyProjection, extraordinaryByMonth: { '2026-12': { 'specific-repairs': event } } };
  const saved = writeCalculationFile(inputs, { calculationId, competence: '2026-12', exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  expect(readCalculationFile(saved.text)).toMatchObject({ status: 'preview', inputs });
  for (const month of ['2026-13', '2026-2', '0000-12', '__proto__']) {
    const bad = { ...emptyMonthlyProjection, extraordinaryByMonth: { [month]: { 'specific-repairs': event } } };
    expect(inspectCalculationInputs({ ...inputs, projectionsByContext: { [context]: bad } }).status).toBe('unavailable');
  }
  expect(inspectCalculationInputs(inputs, 14).status).toBe('unavailable');
  const prior = { ...inputs, projectionsByContext: {} };
  expect(inspectCalculationInputs(prior, 14).status).toBe('unavailable');
  expect(inspectCalculationInputs({ ...prior, usageExpensesByScenario: { [scenario]: [{ ...row, category: undefined, unit: 'km' }] } }, 14).status).toBe('unavailable');
  expect(inspectCalculationInputs({ ...prior, usageExpensesByScenario: { [scenario]: [row, { ...row, id: 'abcd5678-0000-4000-8000-123456789012' }] } }).status).toBe('unavailable');
  expect(inspectCalculationInputs({ ...prior, usageExpensesByScenario: {} }, 14).status).toBe('ready');
});

it('preserva exclusões por contexto e não altera as escolhas de um orçamento v13', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const context = INITIAL_EVALUATION_CONTEXTS[0].id;
  inputs.projectionsByContext[context] = { ...emptyMonthlyProjection, excludedGroups: { fixed: true, usage: false } };
  const saved = writeCalculationFile(inputs, { calculationId, competence: '2026-12', exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  expect(readCalculationFile(saved.text)).toMatchObject({ status: 'preview', inputs });
  const raw = JSON.parse(saved.text);
  const draft = raw.data.projectionsByContext[context];
  draft.excludedGroups.other = true;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  delete draft.excludedGroups.other;
  raw.header.schemaVersion = raw.header.exportVersion = 13;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  delete draft.excludedGroups;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { schemaVersion: 13 } });
});

it('conserva o vínculo da despesa contratada mesmo renomeada e recusa conflitos de categoria', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const scenario = inputs.dashboardScenarioId;
  inputs.fixedExpensesByScenario[scenario] = [{ id: calculationId, category: 'insurance', name: 'Apólice anual',
    amount: '860,30', period: 'year', enabled: false, archived: true }];
  const saved = writeCalculationFile(inputs, { calculationId, competence: null, exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  expect(readCalculationFile(saved.text)).toMatchObject({ status: 'preview', inputs });
  const raw = JSON.parse(saved.text);
  const rows = raw.data.fixedExpensesByScenario[scenario];
  const open = () => readCalculationFile(JSON.stringify(raw)).status;
  rows.push({ ...rows[0], id: newCalculationDocument().calculationId });
  expect(open()).toBe('unavailable');
  rows.pop();
  rows[0].referenceId = 'sp-licenciamento-2026';
  expect(open()).toBe('unavailable');
  delete rows[0].referenceId;
  raw.header.schemaVersion = raw.header.exportVersion = 12;
  expect(open()).toBe('unavailable');
  delete rows[0].category;
  expect(open()).toBe('preview');
});

it('preserva o pedágio editado e recusa unidade, versão ou referência conflitantes', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const scenario = inputs.dashboardScenarioId;
  inputs.usageExpensesByScenario[scenario] = [{ id: calculationId, name: 'Volta', enabled: false, archived: false,
    referenceId: pirassunungaToll.id, unit: 'passage', valuesByUnit: { passage: { rate: '10,50', quantity: '2' } } }];
  const saved = writeCalculationFile(inputs, { calculationId, exportedAt, competence: '2026-12' });
  if (saved.status !== 'ready') throw Error(saved.reason);
  expect(readCalculationFile(saved.text)).toMatchObject({ status: 'preview', inputs });
  const raw = JSON.parse(saved.text);
  const rows = raw.data.usageExpensesByScenario[scenario];
  const open = () => readCalculationFile(JSON.stringify(raw)).status;
  rows.push({ ...rows[0], id: newCalculationDocument().calculationId });
  expect(open()).toBe('unavailable');
  rows.pop();
  rows[0].unit = 'trip';
  expect(open()).toBe('unavailable');
  delete rows[0].referenceId;
  raw.header.schemaVersion = raw.header.exportVersion = 12;
  expect(open()).toBe('unavailable');
  delete rows[0].valuesByUnit.passage;
  expect(open()).toBe('preview');
});

it('preserva as escolhas de manutenção por contexto e distingue a estrutura legada v11', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const context = INITIAL_EVALUATION_CONTEXTS[0].id;
  inputs.projectionsByContext[context] = { ...emptyMonthlyProjection, sources: {
    maintenance: { enabled: true, counted: '0', items: { 'oil-service': { enabled: false, rate: '0,' } } },
  } };
  const saved = writeCalculationFile(inputs, { calculationId, competence: null, exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  expect(readCalculationFile(saved.text)).toMatchObject({ status: 'preview', inputs });
  const raw = JSON.parse(saved.text);
  const source = raw.data.projectionsByContext[context].sources;
  source.maintenance.items.unknown = { enabled: true };
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  delete source.maintenance.items.unknown;
  source.ethanol = source.maintenance;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  delete source.ethanol;
  raw.header.schemaVersion = raw.header.exportVersion = 11;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  delete source.maintenance.items;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { schemaVersion: 11 },
    inputs: { projectionsByContext: { [context]: { sources: { maintenance: { enabled: true, counted: '0' } } } } } });
});

it('restaura adoção e sobreposição por contexto e abre v10 sem incorporar custos novos', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const context = INITIAL_EVALUATION_CONTEXTS[0].id;
  inputs.projectionsByContext[context] = { ...emptyMonthlyProjection, sources: {
    ethanol: { enabled: true, counted: '10,00' }, maintenance: { enabled: false, counted: '5,3' },
  } };
  const saved = writeCalculationFile(inputs, { calculationId, competence: '2026-12', exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  expect(readCalculationFile(saved.text)).toMatchObject({ status: 'preview', inputs });
  const prior = JSON.parse(saved.text);
  prior.header.schemaVersion = prior.header.exportVersion = 10;
  expect(readCalculationFile(JSON.stringify(prior)).status).toBe('unavailable');
  delete prior.data.projectionsByContext[context].sources;
  const opened = readCalculationFile(JSON.stringify(prior));
  expect(opened.status).toBe('preview');
  if (opened.status === 'preview') expect(opened.inputs.projectionsByContext[context].sources).toBeUndefined();
});

it('preserva entradas incompletas, metadados e valores fora do painel ativo em uma cópia independente', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const metadata = { calculationId, exportedAt, competence: '2026-12' };
  const context = INITIAL_EVALUATION_CONTEXTS[0].id;
  inputs.projectionsByContext[context] = { ...emptyMonthlyProjection, revenue: '1000,', taxMode: 'off', taxPercent: '5', totalDistanceKm: '240,5' };
  inputs.offer.returnsByContext[''] = { ...emptyReturnDraft, alreadyCountedCost: '0', monthlyEquivalentReturns: '0' };
  inputs.offer.returnsByContext[context] = { ...emptyReturnDraft, monthlyEquivalentReturns: '3,5' };
  inputs.fuel.blendsByCycle.highway = { percent: '30,5', volume: '', efficiency: '8' };
  const saved = writeCalculationFile(inputs, metadata);
  if (saved.status !== 'ready') throw Error(saved.reason);
  const opened = readCalculationFile(saved.text);
  if (opened.status !== 'preview') throw Error('Prévia completa esperada.');
  expect(opened.header).toMatchObject({ ...metadata, kind: 'calculation', schemaVersion: 16, exportVersion: 16 });
  expect(opened.inputs).toEqual(inputs);
  inputs.offer.returnsByContext[''] = emptyReturnDraft;
  expect(opened.inputs.offer.returnsByContext[''].alreadyCountedCost).toBe('0');
  expect(opened.inputs.offer.returnsByContext[''].monthlyEquivalentReturns).toBe('0');
  const invalid = JSON.parse(saved.text);
  const prior = JSON.parse(saved.text);
  prior.header.schemaVersion = prior.header.exportVersion = 7;
  expect(readCalculationFile(JSON.stringify(prior)).status).toBe('unavailable');
  delete prior.data.projectionsByContext[context].totalDistanceKm;
  expect(readCalculationFile(JSON.stringify(prior))).toMatchObject({ status: 'preview', header: { schemaVersion: 7 },
    inputs: { projectionsByContext: { [context]: { totalDistanceKm: '', revenue: '1000,', taxPercent: '5' } } } });
  prior.header.schemaVersion = prior.header.exportVersion = 8;
  expect(readCalculationFile(JSON.stringify(prior)).status).toBe('unavailable');
  delete invalid.data.offer.returnsByContext[context].monthlyEquivalentReturns;
  expect(readCalculationFile(JSON.stringify(invalid)).status).toBe('unavailable');
  expect(newCalculationDocument().calculationId).not.toBe(calculationId);
});

it('conserva origem e valor editado do licenciamento e abre despesas anteriores sem presumir origem', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const scenario = inputs.dashboardScenarioId;
  inputs.fixedExpensesByScenario[scenario] = [{ id: calculationId, name: 'Taxa revisada', referenceId: 'sp-licenciamento-2026',
    amount: '160,00', period: 'year', enabled: false, archived: true }];
  const saved = writeCalculationFile(inputs, { calculationId, competence: '2026-12', exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  expect(readCalculationFile(saved.text)).toMatchObject({ status: 'preview', inputs });
  const raw = JSON.parse(saved.text);
  const rows = raw.data.fixedExpensesByScenario[scenario];
  rows.push({ ...rows[0], id: newCalculationDocument().calculationId });
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  rows.pop();
  raw.header.schemaVersion = raw.header.exportVersion = 9;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { schemaVersion: 9 }, inputs });
  rows[0].referenceId = 'sp-ipva-yaris-xl-sedan-2019-2026';
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  raw.header.schemaVersion = raw.header.exportVersion = 10;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('preview');
  raw.header.schemaVersion = raw.header.exportVersion = 8;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  delete rows[0].referenceId;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { schemaVersion: 8 },
    inputs: { fixedExpensesByScenario: { [scenario]: rows } } });
});

it('identifica o legado como atualização parcial de manutenção, com competência original', () => {
  const header = createPlannerFileHeader(exportedAt, '2025-08');
  if (header.status !== 'compatible-header') throw Error(header.reason);
  const draft = newCalculationDocument().inputs.maintenance;
  const file = writeMaintenanceFile(header.header, draft, 4096);
  if (file.status !== 'ready') throw Error(file.reason);
  expect(readCalculationFile(file.text)).toEqual({ status: 'maintenance-only', header: header.header, maintenance: draft });
});

it('abre v6 com as premissas vazias e exige o cadastro no v7', () => {
  const { calculationId, inputs } = newCalculationDocument();
  const saved = writeCalculationFile(inputs, { calculationId, competence: null, exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  const raw = JSON.parse(saved.text);
  delete raw.data.projectionsByContext;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  raw.header.schemaVersion = raw.header.exportVersion = 6;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { schemaVersion: 6 }, inputs });
  raw.data.projectionsByContext = {};
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  expect(inspectCalculationInputs({ ...inputs, projectionsByContext: { desconhecido: emptyMonthlyProjection } }).status).toBe('unavailable');
});

it.each([2, 3, 4, 5])('preserva o retorno histórico no arquivo v%i e recusa campos estranhos ou ausentes', version => {
  const { inputs, calculationId } = newCalculationDocument();
  const metadata = { calculationId, exportedAt, competence: '2026-12' };
  const legacyReturn = {
    basis: 'time', distanceKm: '2', durationMinutes: '30', variableCostPerKm: '2,50',
    timeRatePerHour: '12', minimumCost: '', maximumCost: '5,50', alreadyCountedCost: '1,',
  };
  const header = { applicationId: 'jcem.pro-uber', kind: 'calculation', schemaVersion: version, exportVersion: version, ...metadata };
  const { fixedExpensesByScenario, usageExpensesByScenario, projectionsByContext, ...common } = inputs;
  expect(projectionsByContext).toEqual({});
  const data = {
    ...common,
    ...(version >= 3 && { fixedExpensesByScenario }),
    ...(version >= 4 && { usageExpensesByScenario }),
  };
  const open = (draft: Record<string, string>) => readCalculationFile(JSON.stringify({
    header, data: { ...data, offer: { ...data.offer, returnsByContext: { '': draft } } },
  }));
  const preview = open(legacyReturn);
  if (preview.status !== 'preview') throw Error('Esperada prévia do arquivo v' + version);
  expect(preview.header).toEqual(header);
  expect(preview.inputs.offer.returnsByContext['']).toEqual({ ...legacyReturn, monthlyEquivalentReturns: '' });
  expect(open({ ...legacyReturn, monthlyEquivalentReturns: '0' }).status).toBe('unavailable');
  const incomplete: Record<string, string> = { ...legacyReturn };
  delete incomplete.alreadyCountedCost;
  expect(open(incomplete).status).toBe('unavailable');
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
  delete raw.data.usageExpensesByScenario;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  raw.header.schemaVersion = raw.header.exportVersion = 3;
  delete raw.data.projectionsByContext;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { schemaVersion: 3 }, inputs });
  delete raw.data.fixedExpensesByScenario;
  expect(readCalculationFile(JSON.stringify(raw)).status).toBe('unavailable');
  raw.header.schemaVersion = raw.header.exportVersion = 2;
  expect(readCalculationFile(JSON.stringify(raw))).toMatchObject({ status: 'preview', header: { calculationId }, inputs: { ...inputs, fixedExpensesByScenario: {} } });
  for (const invalid of [{ [scenario]: [entry, entry] }, { desconhecido: [entry] }, { [scenario]: [{ ...entry, period: 'invalid' }] }]) {
    expect(inspectCalculationInputs({ ...inputs, fixedExpensesByScenario: invalid }).status).toBe('unavailable');
  }
});

it('preserva taxas e quantidades por unidade no v4 e recusa IDs compartilhados entre painéis', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const scenario = inputs.dashboardScenarioId;
  const row = { id: 'abcd5678-0000-4000-8000-123456789012', name: 'Uso', enabled: true, archived: false,
    unit: 'km', valuesByUnit: { km: { rate: '0,25', quantity: '10' }, hour: { rate: '', quantity: '1,' } } } as const;
  inputs.usageExpensesByScenario[scenario] = [row];
  const saved = writeCalculationFile(inputs, { calculationId, competence: null, exportedAt });
  if (saved.status !== 'ready') throw Error(saved.reason);
  const legacy = JSON.parse(saved.text);
  legacy.header.schemaVersion = legacy.header.exportVersion = 4;
  delete legacy.data.projectionsByContext;
  expect(readCalculationFile(JSON.stringify(legacy))).toMatchObject({ status: 'preview', header: { schemaVersion: 4 }, inputs });
  for (const invalid of [{ [scenario]: [row, row] }, { [scenario]: [{ ...row, valuesByUnit: { liter: { rate: '1', quantity: '2' } } }] }, { desconhecido: [row] }]) {
    expect(inspectCalculationInputs({ ...inputs, usageExpensesByScenario: invalid }).status).toBe('unavailable');
  }
  inputs.fixedExpensesByScenario[scenario] = [{ id: row.id.toUpperCase(), name: 'Mesmo ID', amount: '1', period: 'month', enabled: true, archived: false }];
  expect(inspectCalculationInputs(inputs).status).toBe('unavailable');
});

it('preserva a incidência e entradas alternativas no v5 e recusa parcelas incompatíveis com a versão', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const scenario = inputs.dashboardScenarioId;
  const percentage = { enabled: true, baseName: 'Contrato', baseAmount: '8400', rate: '1,25' };
  const fixed = { id: '12345678-0000-4000-8000-123456789012', name: 'Encargo', period: 'year', amount: '999', enabled: true, archived: false, percentage } as const;
  inputs.fixedExpensesByScenario[scenario] = [fixed];
  const saved = writeCalculationFile(inputs, { calculationId, exportedAt, competence: null });
  if (saved.status !== 'ready') throw Error(saved.reason);
  const invalid = JSON.parse(saved.text);
  invalid.header.schemaVersion = invalid.header.exportVersion = 5;
  delete invalid.data.projectionsByContext;
  expect(readCalculationFile(JSON.stringify(invalid))).toMatchObject({ status: 'preview', header: { schemaVersion: 5 }, inputs });
  invalid.header.schemaVersion = invalid.header.exportVersion = 4;
  expect(readCalculationFile(JSON.stringify(invalid)).status).toBe('unavailable');
  invalid.header.schemaVersion = invalid.header.exportVersion = 5;
  delete invalid.data.fixedExpensesByScenario[scenario][0].percentage.baseName;
  expect(readCalculationFile(JSON.stringify(invalid)).status).toBe('unavailable');
});

it('recusa versão desconhecida, ID inválido, arquivos grandes e perda silenciosa de campos', () => {
  const { inputs, calculationId } = newCalculationDocument();
  const metadata = { calculationId, exportedAt, competence: null };
  const saved = writeCalculationFile(inputs, metadata);
  if (saved.status !== 'ready') throw Error(saved.reason);
  const raw = JSON.parse(saved.text);
  const future = raw.header.schemaVersion + 1;
  for (const patch of [{ exportVersion: future }, { exportVersion: future, schemaVersion: future },
    { kind: 'other' }, { calculationId: '123' }, { extra: 1 }]) {
    expect(readCalculationFile(JSON.stringify({ ...raw, header: { ...raw.header, ...patch } })).status).toBe('unavailable');
  }
  expect(readCalculationFile('á'.repeat(maxCalculationFileBytes / 2 + 1)).status).toBe('unavailable');
  expect(inspectCalculationInputs({ ...inputs, maintenance: { ...inputs.maintenance, unexpected: true } }).status).toBe('unavailable');
  const invalidOffer = { ...inputs.offer, policiesByContext: [], flowByContext: { unknown: {} } };
  expect(inspectCalculationInputs({ ...inputs, offer: invalidOffer }).status).toBe('unavailable');
});
