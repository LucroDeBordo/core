/** MPL-2.0 · JeanCarloEM · github.com/LucroDeBordo/core · RCF §4.2 · FT-016. */
import * as v from 'valibot';
import type { CalculationInputs } from './calculation-inputs';
import { INITIAL_EVALUATION_CONTEXTS, INITIAL_SCENARIOS } from './domain/initial-scenarios';
import { inspectReturnDrafts } from './components/return-drafts';
import { inspectMaintenanceDraft, MAX_MAINTENANCE_DRAFT_LENGTH } from './components/maintenance-draft';
import { maxSimulationTextLength } from './components/simulation-input';
import { fields, isRecord } from './json-fields';
import { usageRateUnits } from './domain/usage-cost';
import { MAINTENANCE_RATE_REFERENCES } from './domain/defaults';
import { licensingReference, ipvaReference } from './components/fixed-expense-references';
import { pirassunungaToll, usageCategories } from './components/usage-expense-references';
import { extraordinaryCategories } from './components/extraordinary-costs';
import { contractExpenseCategories } from './components/contract-expenses';
import { budgetGroupLabels } from './components/monthly-projection';

function sparseMap<T extends v.GenericSchema>(ids: readonly string[], item: T) {
  const allowed = new Set(ids);
  return v.pipe(v.custom<Record<string, unknown>>(value => isRecord(value) && Object.keys(value).every(key => allowed.has(key))),
    v.record(v.string(), item));
}

const numeric = v.pipe(v.string(), v.maxLength(maxSimulationTextLength));
const text = v.pipe(v.string(), v.maxLength(MAX_MAINTENANCE_DRAFT_LENGTH));
const contexts = ['', ...INITIAL_EVALUATION_CONTEXTS.map(entry => entry.id)];
const scenarios = ['', ...INITIAL_SCENARIOS.filter(entry => entry.enabled).map(entry => entry.id)];
const fixedFields = {
  id: v.pipe(v.string(), v.uuid()), name: text, amount: numeric,
  period: v.picklist(['day', 'week', 'month', 'year']), enabled: v.boolean(), archived: v.boolean(),
};
const percentage = fields({ enabled: v.boolean(), baseName: text, baseAmount: numeric, rate: numeric });
const fixedExpenses = v.strictObject({ ...fixedFields, percentage: v.optional(percentage),
  category: v.optional(v.picklist(contractExpenseCategories)),
  referenceId: v.optional(v.picklist([licensingReference.id, ipvaReference.id])) });
const usageUnits = Object.keys(usageRateUnits) as (keyof typeof usageRateUnits)[];
const usageExpense = v.strictObject({
  id: v.pipe(v.string(), v.uuid()), name: text, enabled: v.boolean(), archived: v.boolean(), unit: v.picklist(usageUnits),
  referenceId: v.optional(v.literal(pirassunungaToll.id)),
  category: v.optional(v.picklist(usageCategories)),
  valuesByUnit: sparseMap(usageUnits, fields({ rate: numeric, quantity: numeric })),
});
const cycles = ['urban', 'highway', 'mixed'] as const;
const trial = fields({ price: numeric, efficiency: numeric });
const band = fields({ badBelow: numeric, goodFrom: numeric });
const basis = v.picklist(['conditional', 'marginal']);
const policy = fields({
  bounds: fields({ payoutPerKm: band, payoutPerHour: band }), ratingBounds: band, profitFloor: numeric,
  caps: fields({ pickupKm: numeric, pickupMinutes: numeric, tripKm: numeric, tripMinutes: numeric }),
  disabledCaps: fields({ pickupKm: v.boolean(), pickupMinutes: v.boolean(), tripKm: v.boolean(), tripMinutes: v.boolean() }),
});
const flowFields = {
  offers: numeric, rating: numeric, zone: numeric, green: numeric, occupancy: numeric,
  pickup: numeric, trip: numeric, reposition: numeric, other: numeric, monthlyLostDays: numeric,
  zoneBasis: basis, greenBasis: basis, zoneAssumption: text, greenAssumption: text,
};
const legacyFlows = sparseMap(contexts, v.pipe(fields(flowFields),
  v.transform(draft => ({ ...draft, averageDriverPayout: '' }))));
const flow = fields({ ...flowFields, averageDriverPayout: numeric });

const projectionFields = {
  revenue: numeric, assumption: text, extraordinary: numeric, fixedTaxes: numeric,
  titheEnabled: v.boolean(), taxMode: v.picklist(['', 'off', 'on']), taxPercent: numeric,
};
const legacyProjections = sparseMap(contexts.filter(Boolean), v.pipe(fields(projectionFields),
  v.transform(draft => ({ ...draft, totalDistanceKm: '' }))));
const schema = fields({
  projectionsByContext: sparseMap(contexts.filter(Boolean), v.strictObject({ ...projectionFields, totalDistanceKm: numeric,
    excludedGroups: v.optional(sparseMap(Object.keys(budgetGroupLabels), v.boolean())),
    extraordinaryByMonth: v.optional(v.pipe(
      v.custom<Record<string, unknown>>(value => isRecord(value) && Object.keys(value).every(month => /^(?!0000)\d{4}-(?:0[1-9]|1[0-2])$/u.test(month))),
      v.record(v.string(), sparseMap(extraordinaryCategories, fields({ enabled: v.boolean(), amount: numeric, covered: numeric, basis: text }))),
    )),
    sources: v.optional(v.strictObject({
      ethanol: v.optional(fields({ enabled: v.boolean(), counted: numeric })),
      maintenance: v.optional(v.strictObject({ enabled: v.boolean(), counted: numeric,
        items: v.optional(sparseMap(MAINTENANCE_RATE_REFERENCES.map(row => row.id),
          v.strictObject({ enabled: v.boolean(), rate: v.optional(numeric) }))),
      })),
    })),
  })),
  dashboardScenarioId: v.picklist(scenarios),
  fixedExpensesByScenario: sparseMap(scenarios.filter(Boolean), v.array(fixedExpenses)),
  usageExpensesByScenario: sparseMap(scenarios.filter(Boolean), v.array(usageExpense)),
  maintenance: fields({ profile: v.string(), adopted: v.boolean(), reason: text, kilometers: text }),
  fuel: fields({
    ethanol: fields({ price: numeric, efficiency: numeric, usableLitres: numeric }),
    cycle: v.picklist(['', ...cycles]),
    trialsByCycle: sparseMap(cycles, fields({ ethanol: trial, gasoline: trial })),
    blendsByCycle: sparseMap(cycles, fields({ percent: numeric, efficiency: numeric, volume: numeric })),
  }),
  offer: fields({
    contextId: v.picklist(contexts),
    card: fields({ driverPayout: numeric, rotaProCostPerKm: numeric, pickupKm: numeric, pickupMinutes: numeric, tripKm: numeric, tripMinutes: numeric }),
    rating: numeric, destination: text,
    territoriesByContext: sparseMap(contexts, v.picklist(['unchecked', 'inside', 'outside'])),
    policiesByContext: sparseMap(contexts, policy),
    returnsByContext: v.unknown(),
    flowByContext: sparseMap(contexts, flow),
  }),
});

/** Valida os campos da versão declarada antes de converter cada rascunho para o contrato ativo. */
export function inspectCalculationInputs(input: unknown, sourceVersion = 16):
  | { status: 'ready'; inputs: CalculationInputs }
  | { status: 'unavailable'; reason: string } {
  if (sourceVersion < 7 && isRecord(input)) {
    if (Object.hasOwn(input, 'projectionsByContext')) {
      return { status: 'unavailable', reason: 'A versão informada não comporta projeções mensais por contexto.' };
    }
    input = { ...input, projectionsByContext: {} };
  } else if (sourceVersion === 7 && isRecord(input)) {
    const legacy = v.safeParse(legacyProjections, input.projectionsByContext);
    if (!legacy.success) return { status: 'unavailable', reason: 'As premissas mensais são incompatíveis com a versão 7.' };
    input = { ...input, projectionsByContext: legacy.output };
  }
  // A versão anterior não conhecia o repasse por viagem. Ausência não autoriza presumir zero.
  if (sourceVersion < 16 && isRecord(input) && isRecord(input.offer)) {
    const legacy = v.safeParse(legacyFlows, input.offer.flowByContext);
    if (!legacy.success) return { status: 'unavailable', reason: 'Premissas de demanda incompatíveis com a versão informada.' };
    input = { ...input, offer: { ...input.offer, flowByContext: legacy.output } };
  }
  const parsed = v.safeParse(schema, input);
  if (!parsed.success) {
    const path = v.getDotPath(parsed.issues[0]);
    return { status: 'unavailable', reason: 'Estrutura, campo ou referência incompatível no cálculo' + (path ? ': ' + path : '') + '.' };
  }
  const raw = parsed.output;
  if (sourceVersion < 15 && Object.values(raw.projectionsByContext).some(draft => draft.extraordinaryByMonth !== undefined)) {
    return { status: 'unavailable', reason: 'Despesas extraordinárias detalhadas por competência exigem a versão 15.' };
  }
  if (sourceVersion < 14 && Object.values(raw.projectionsByContext).some(draft => draft.excludedGroups !== undefined)) {
    return { status: 'unavailable', reason: 'Esta versão do cálculo não comporta a exclusão de grupos por contexto.' };
  }
  if (sourceVersion < 12 && Object.values(raw.projectionsByContext).some(draft => draft.sources?.maintenance?.items !== undefined)) {
    return { status: 'unavailable', reason: 'As escolhas individuais de manutenção exigem a versão 12 do cálculo.' };
  }
  if (sourceVersion < 11 && Object.values(raw.projectionsByContext).some(draft => draft.sources !== undefined)) {
    return { status: 'unavailable', reason: 'A versão informada não comporta vínculos de combustível e manutenção.' };
  }
  const ids = new Set<string>();
  for (const group of [raw.fixedExpensesByScenario, raw.usageExpensesByScenario]) {
    for (const rows of Object.values(group)) {
      const references = new Set<string>();
      for (const row of rows) {
        if ('category' in row && row.category) {
          if (sourceVersion < ('valuesByUnit' in row ? 15 : 13) || row.referenceId || references.has(row.category)) {
            return { status: 'unavailable', reason: 'Categoria de despesa incompatível ou repetida no cenário.' };
          }
          references.add(row.category);
        }
        if ('valuesByUnit' in row) {
          if (sourceVersion < 15 && (row.unit === 'event' || Object.hasOwn(row.valuesByUnit, 'event'))) {
            return { status: 'unavailable', reason: 'O lançamento por ocorrência exige a versão 15.' };
          }
          if (sourceVersion < 13 && (row.referenceId || row.unit === 'passage' || Object.hasOwn(row.valuesByUnit, 'passage'))) {
            return { status: 'unavailable', reason: 'O lançamento por passagem e a referência de pedágio exigem a versão 13.' };
          }
          if (row.referenceId && row.unit !== pirassunungaToll.unit) {
            return { status: 'unavailable', reason: 'A tarifa de pedágio referenciada é cobrada por passagem.' };
          }
        }
        if ('referenceId' in row && row.referenceId) {
          if (sourceVersion < 9) return { status: 'unavailable', reason: 'Esta versão não comporta referências de despesas fixas.' };
          if (sourceVersion === 9 && row.referenceId !== licensingReference.id)
            return { status: 'unavailable', reason: 'A versão 9 admite apenas a referência de licenciamento.' };
          if (references.has(row.referenceId)) return { status: 'unavailable', reason: 'Referência de despesa repetida no cenário.' };
          references.add(row.referenceId);
        }
        if (sourceVersion < 5 && 'percentage' in row) {
          return { status: 'unavailable', reason: 'A versão informada não comporta despesas percentuais.' };
        }
        const id = row.id.toLowerCase();
        if (ids.has(id)) return { status: 'unavailable', reason: 'Identificação de despesa repetida no cálculo.' };
        ids.add(id);
      }
    }
  }
  const maintenance = inspectMaintenanceDraft({ ...raw.maintenance, schemaVersion: 1 });
  if (maintenance.status === 'unavailable') return maintenance;
  const returns = inspectReturnDrafts(raw.offer.returnsByContext, contexts, sourceVersion);
  if (returns.status === 'unavailable') return returns;
  return { status: 'ready', inputs: {
    ...raw, maintenance: maintenance.draft, offer: { ...raw.offer, returnsByContext: returns.drafts },
  } };
}
