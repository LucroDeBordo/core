import type { Semana } from '../ui/semana'
import type { Pacto } from '../ui/pacto'
import * as P from '../ui/pacto'
/** MPL-2.0 · FT-012/014/016 · RCF §8.2. */
import { calculateFinancialProjection } from '../domain/financial-result';
import { INITIAL_FINANCIAL_OBJECTIVES, INITIAL_FINANCIAL_PARAMETERS } from '../domain/defaults';
import { INITIAL_EVALUATION_CONTEXTS, INITIAL_SCENARIOS } from '../domain/initial-scenarios';
import { resolveMonthlyProfitGoal } from '../domain/monthly-profit-goal';
import { resolveNumericParameter } from '../domain/numeric-parameter';
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { NUMERIC_RULES } from '../domain/validation';
import { parseSimulationInput } from './simulation-input';
import { calculateOperatingCost } from '../domain/operating-cost';
import { monthlyExtraordinaryCost, type ExtraordinaryItems } from './extraordinary-costs';

export type BudgetMaintenanceItems = Record<string, { enabled: boolean; rate?: string }>;
type BudgetSource = { enabled: boolean; counted: string };
export const budgetGroupLabels = {
  fixed: 'Despesas fixas cadastradas', usage: 'Despesas variáveis cadastradas', returns: 'Retorno sem passageiro',
  extraordinary: 'Despesas extraordinárias', fixedTaxes: 'Encargos fixos adicionais',
} as const;
export type BudgetGroup = keyof typeof budgetGroupLabels;
export type MonthlyProjectionDraft = Readonly<{
  week?: Semana;
  pledge?: Pacto;
  sources?: { ethanol?: BudgetSource; maintenance?: BudgetSource & { items?: BudgetMaintenanceItems } };
  excludedGroups?: Partial<Record<BudgetGroup, boolean>>;
  extraordinaryByMonth?: Record<string, ExtraordinaryItems>;
  revenue: string; assumption: string; extraordinary: string; fixedTaxes: string; totalDistanceKm: string;
  titheEnabled: boolean; taxMode: '' | 'off' | 'on'; taxPercent: string;
}>;
export const emptyMonthlyProjection: MonthlyProjectionDraft = {
  revenue: '', assumption: '', extraordinary: '', fixedTaxes: '', totalDistanceKm: '',
  titheEnabled: true, taxMode: '', taxPercent: '',
};
const limits = { maxInputLength: 128, maxDigits: 256 };
const { read, arithmetic } = planningArithmetic(limits);
const zero = { status: 'ready', value: { numerator: '0', denominator: '1' } } as const;
const hundred = { status: 'ready', value: { numerator: '100', denominator: '1' } } as const;
const pending = (reason: string) => ({ status: 'unavailable', reason }) as const;
const amount = (text: string, label: string) => read(parseSimulationInput(text), NUMERIC_RULES.nonNegative, label);

/** A exclusão vale apenas na projeção do contexto e preserva o lançamento no cadastro. */
export function budgetGroupAmount(draft: MonthlyProjectionDraft, key: BudgetGroup, value: Metric): Metric {
  return draft.excludedGroups?.[key] ? zero : value;
}

function extraordinaryForMonth(draft: MonthlyProjectionDraft, competence: string | null) {
  return budgetGroupAmount(draft, 'extraordinary', monthlyExtraordinaryCost(draft.extraordinary,
    competence ? draft.extraordinaryByMonth?.[competence] : undefined));
}

function monthlyGoal(contextId: string, competence: string): Metric {
  const context = INITIAL_EVALUATION_CONTEXTS.find(entry => entry.id === contextId);
  const objective = INITIAL_FINANCIAL_OBJECTIVES.find(entry => entry.id === context?.objectiveId);
  const scenario = INITIAL_SCENARIOS.find(entry => entry.id === context?.scenarioId);
  if (!scenario || !objective) return pending('Confira o cenário e a meta do contexto.');
  const goal = resolveMonthlyProfitGoal(objective, INITIAL_FINANCIAL_PARAMETERS,
    { scenarioId: scenario.id, vehicleId: scenario.vehicleId }, limits);
  if (goal.status !== 'nominal') return goal;
  const definition = objective.definition;
  if (definition.kind === 'salary-fraction') {
    const salary = goal.inputs.find(input => input.parameterId === definition.salaryParameterId);
    if (!salary?.competence || (salary.competence !== competence && salary.competence !== competence.slice(0, 4))) {
      return pending('Verifique a referência salarial para o mês selecionado.');
    }
  }
  return { status: 'ready', value: goal.value };
}

function projectedRevenue(draft: MonthlyProjectionDraft): Metric {
  return draft.assumption.trim() ? amount(draft.revenue, 'Repasse mensal') : pending('Descreva como estimou o repasse mensal.');
}

export function projectMonth(contextId: string, competence: string | null, draft: MonthlyProjectionDraft,
  fixed: Metric, usage: Metric, returns: Metric) {
  if (!contextId || !competence) return pending('Selecione o contexto e informe o mês de referência.');
  const revenue = projectedRevenue(draft);
  if (revenue.status !== 'ready') return revenue;
  if (fixed.status !== 'ready') return fixed;
  const variable = arithmetic('add', usage, returns);
  if (variable.status !== 'ready') return variable;
  const extraordinary = extraordinaryForMonth(draft, competence);
  if (extraordinary.status !== 'ready') return extraordinary;
  const fixedTaxes = budgetGroupAmount(draft, 'fixedTaxes', amount(draft.fixedTaxes, 'Encargos fixos adicionais'));
  if (fixedTaxes.status !== 'ready') return fixedTaxes;
  if (!draft.taxMode) return pending('Escolha se deseja simular imposto sobre o repasse.');
  const taxPercent = draft.taxMode === 'on'
    ? read(parseSimulationInput(draft.taxPercent), { ...NUMERIC_RULES.nonNegative, maximum: '100' }, 'Alíquota simulada')
    : zero;
  const taxRate = arithmetic('divide', taxPercent, hundred);
  if (taxRate.status !== 'ready') return taxRate;
  const tithe = draft.titheEnabled
    ? resolveNumericParameter('finance-tithe-rate', 'ratio', INITIAL_FINANCIAL_PARAMETERS, limits) : zero;
  if (tithe.status !== 'ready') return pending('Referência do dízimo indisponível.');
  const base = calculateFinancialProjection({ kind: 'projection', contextId, period: 'month',
    creditedRevenue: revenue.value, fixedCosts: fixed.value, usageCosts: variable.value,
    extraordinaryCosts: extraordinary.value, fixedTaxes: fixedTaxes.value, titheRate: tithe.value,
    revenueTaxRate: taxRate.value }, limits);
  if(base.status!=='ready')return base
  const projection=P.aplicarPacto(base,draft.pledge,revenue,arithmetic)
  if(projection.status!=='ready')return projection;
  const goal = monthlyGoal(contextId, competence);
  const gap = arithmetic('subtract', { status: 'ready', value: projection.value.netProfit }, goal);
  return { ...projection, goal, gap, taxRate:taxRate.value, titheRate:tithe.value, value: { ...projection.value, revenue: revenue.value,
    extraordinary: extraordinary.value, fixedTaxes: fixedTaxes.value } };
}

export function projectedKilometerCosts(competence: string | null, draft: MonthlyProjectionDraft,
  fixed: Metric, usage: Metric, returns: Metric, projection: ReturnType<typeof projectMonth>) {
  const distance = competence
    ? read(parseSimulationInput(draft.totalDistanceKm ?? ''), NUMERIC_RULES.positive, 'Distância mensal total (km)')
    : pending('Informe o mês de referência do cálculo.');
  if (distance.status !== 'ready') return distance;
  const ready = (value: typeof distance.value) => ({ status: 'ready', value }) as const;
  const divide = (metric: Metric) => arithmetic('divide', metric, distance);
  const variable = arithmetic('add', usage, returns);
  function operating(): Metric {
    if (projection.status === 'ready') return ready(projection.value.operatingCost);
    if (fixed.status !== 'ready') return fixed;
    if (variable.status !== 'ready') return variable;
    const extraordinary = extraordinaryForMonth(draft, competence);
    if (extraordinary.status !== 'ready') return extraordinary;
    const fixedTaxes = budgetGroupAmount(draft, 'fixedTaxes', amount(draft.fixedTaxes, 'Encargos fixos adicionais'));
    if (fixedTaxes.status !== 'ready') return fixedTaxes;
    return calculateOperatingCost({ fixedCosts: fixed.value, usageCosts: variable.value,
      extraordinaryCosts: extraordinary.value, fixedTaxes: fixedTaxes.value }, limits);
  }
  return { status: 'ready', distance: distance.value, variable: divide(variable), operating: divide(operating()),
    revenue: divide(projection.status === 'ready' ? ready(projection.value.revenue) : projectedRevenue(draft)),
    net: projection.status === 'ready' ? divide(ready(projection.value.netProfit)) : projection,
    planned: projection.status === 'ready' ? divide(ready(projection.value.plannedTotalCost)) : projection } as const;
}
