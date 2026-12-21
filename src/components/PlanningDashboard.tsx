import * as P from '../ui/pacto'
/** MPL-2.0 · RCF §§7, 8 e 10 · FT-007.1. */
import type { ReactNode } from 'react';
import type { InputState } from './input-state';
import { INITIAL_FINANCIAL_OBJECTIVES, INITIAL_FINANCIAL_PARAMETERS, INITIAL_WORK_SCHEDULES } from '../domain/defaults';
import { INITIAL_COST_REQUIREMENTS, INITIAL_EVALUATION_CONTEXTS, INITIAL_SCENARIOS } from '../domain/initial-scenarios';
import { resolveMonthlyProfitGoal } from '../domain/monthly-profit-goal';
import type { OperationalScenario } from '../domain/scenario';
import { formatAmount } from './format-amount';
import { ScenarioCostGaps } from './ScenarioCostGaps';
import { ScenarioFixedExpenses } from './ScenarioFixedExpenses';
import type { CalculationInputs, FixedExpensesByScenario, UsageExpensesByScenario } from '../calculation-inputs';
import { offerContexts } from './offer-context';
import { MonthlyProjection } from './MonthlyProjection';
import { BudgetExpenseBreakdown } from './BudgetExpenseBreakdown';
import { monthlyDraftReturnExpense } from './return-projection';
import { ScenarioUsageExpenses } from './ScenarioUsageExpenses';
import { ScenarioExpenseOverview, type ContextReturn } from './ScenarioExpenseOverview';
import { monthlyFixedExpenseSubtotal } from './fixed-expenses';
import { monthlyUsageExpenseSubtotal } from './usage-expense-draft';
import { monthlySourceCost, type OperatingInputs } from './monthly-source-costs';
import { incluirVeiculo, regrasCarro } from '../ui/veiculo';
import { budgetGroupAmount, emptyMonthlyProjection } from './monthly-projection';
import { planningArithmetic } from '../domain/planning-arithmetic';

const limits = { maxInputLength: 128, maxDigits: 256 };
const scenarios = INITIAL_SCENARIOS.filter(scenario => scenario.enabled);

type DashboardProps = Readonly<{ report?: ReactNode; onSelectOfferContext: (id: string) => void }>;

function ScenarioExpenses({ report, scenario, expenses, usageExpenses, competence, contextReturn, contextId, projections, monthlyLostDays, operating }: {
  report?: ReactNode; scenario: OperationalScenario; expenses: InputState<FixedExpensesByScenario>;
  usageExpenses: InputState<UsageExpensesByScenario>; competence: string | null;
  contextReturn?: ContextReturn;
  contextId?: string; projections: InputState<CalculationInputs['projectionsByContext']>;
  monthlyLostDays: string;
  operating: OperatingInputs;
}) {
  const fixedRows = (expenses[0][scenario.id] ?? []).filter(row => !row.archived);
  const usageRows = (usageExpenses[0][scenario.id] ?? []).filter(row => !row.archived).map(r=>P.porDistancia(r,(contextId ? projections[0][contextId]?.totalDistanceKm : undefined)??''));
  const fixed = monthlyFixedExpenseSubtotal(fixedRows, scenario.calendarId, limits);
  const usage = monthlyUsageExpenseSubtotal(usageRows, scenario.id, competence, limits);
  const draft = (contextReturn && contextId && projections[0][contextId]) || emptyMonthlyProjection;
  const {fixo:includedFixed,variavel:includedUsage,combustivel:ethanol,parcelasVeiculo}=incluirVeiculo(
    operating.veiculo,competence,draft,scenario.calendarId,budgetGroupAmount(draft,'fixed',fixed),budgetGroupAmount(draft,'usage',usage),
    monthlySourceCost('ethanol',scenario.id,draft,operating),fixedRows,usageRows);
  const includedReturn = contextReturn && { ...contextReturn, monthly: budgetGroupAmount(draft, 'returns', contextReturn.monthly) };
  const maintenance = monthlySourceCost('maintenance', scenario.id, draft, operating);
  const { arithmetic } = planningArithmetic(limits);
  const linked = arithmetic('add', ethanol, maintenance);
  const allUsage = arithmetic('add', includedUsage, linked);
  function openEditor(group: 'fixed' | 'usage' | 'return') {
    if (group === 'return') {
      const field = document.getElementById('offer-return-monthlyEquivalentReturns');
      const details = field?.closest('details');
      if (details) details.open = true;
      field?.focus();
      return;
    }
    const panel = document.getElementById(group + '-expenses-' + scenario.id);
    if (panel instanceof HTMLDetailsElement) {
      panel.open = true;
      panel.querySelector('summary')?.focus();
      panel.scrollIntoView({ block: 'nearest' });
    }
  }
  return <>
    <ScenarioExpenseOverview scenarioName={scenario.name} competence={competence} fixed={includedFixed} usage={includedUsage}
      excludedGroups={draft.excludedGroups} guided={!!operating.veiculo}
      linked={operating.veiculo || draft.sources?.ethanol?.enabled || draft.sources?.maintenance?.enabled ? linked : undefined}
      contextReturn={includedReturn} onEdit={openEditor}>
      {includedReturn && <BudgetExpenseBreakdown parcelasVeiculo={parcelasVeiculo} scenario={scenario} competence={competence}
        fixedRows={draft.excludedGroups?.fixed ? [] : fixedRows} usageRows={draft.excludedGroups?.usage ? [] : usageRows} />}
      {contextId && includedReturn && <MonthlyProjection contextId={contextId} competence={competence}
        state={projections} fixed={includedFixed} usage={allUsage} returns={includedReturn.monthly} monthlyLostDays={monthlyLostDays}
        vehicle={operating.veiculo?.modelo} sourceCosts={{ ethanol, maintenance }} maintenanceProfile={operating.maintenance.profile} />}
      {includedReturn && report}
    </ScenarioExpenseOverview>
    <ScenarioFixedExpenses scenario={scenario} state={expenses} monthly={fixed} competence={competence} guided={!!operating.veiculo} />
    <ScenarioUsageExpenses distance={draft.totalDistanceKm} scenario={scenario} state={usageExpenses} monthly={usage} competence={competence} />
  </>;
}

function ScenarioGoals({ scenario, onSelectOfferContext }: DashboardProps & Readonly<{ scenario: OperationalScenario }>) {
  const contexts = INITIAL_EVALUATION_CONTEXTS.filter(context => context.scenarioId === scenario.id);
  const scope = { scenarioId: scenario.id, vehicleId: scenario.vehicleId };
  const columns = INITIAL_FINANCIAL_OBJECTIVES.map(objective => {
    const goal = resolveMonthlyProfitGoal(objective, INITIAL_FINANCIAL_PARAMETERS, scope, limits);
    return { objective, amount: goal.status === 'nominal' ? 'R$\u00a0' + formatAmount(goal.value, 2) : goal.reason };
  });
  return (
    <table>
      <caption>{scenario.name} · Metas mensais de lucro</caption>
      <thead><tr><th scope="col">Jornada</th>
        {columns.map(({ objective }) => <th key={objective.id} scope="col">{objective.name}</th>)}
      </tr></thead>
      <tbody>{INITIAL_WORK_SCHEDULES.map(schedule => (
        <tr key={schedule.id}>
          <th scope="row">{schedule.name}</th>
          {columns.map(({ objective, amount }) => {
            const context = contexts.find(item => item.scheduleId === schedule.id && item.objectiveId === objective.id);
            return <td key={objective.id} data-context={context?.id}>{context ? <>
              {amount}<br />
              <a href="#simulador-oferta" aria-label={['Simular oferta', scenario.name, schedule.name, objective.name].join(' · ')}
                onClick={() => onSelectOfferContext(context.id)}>Simular oferta</a>
            </> : 'Contexto indisponível'}</td>;
          })}
        </tr>
      ))}</tbody>
    </table>
  );
}

/** Primeira visão da matriz, com as metas dos cadastros de referência. */
export function PlanningDashboard({ report, selection: [selected, setSelected], expenses, usageExpenses, projections, competence, offer, operating, onSelectOfferContext }: DashboardProps & {
  selection: InputState<string>; expenses: InputState<FixedExpensesByScenario>;
  usageExpenses: InputState<UsageExpensesByScenario>; competence: string | null;
  projections: InputState<CalculationInputs['projectionsByContext']>;
  offer: Pick<CalculationInputs['offer'], 'contextId' | 'returnsByContext' | 'flowByContext'>;
  operating: OperatingInputs;
}) {
  const visible = selected === '' ? scenarios : scenarios.filter(s => s.id === selected);
  const context = offerContexts.find(entry => entry.id === offer.contextId);
  const draft = context && offer.returnsByContext[context.id];
  const monthly = draft ? monthlyDraftReturnExpense(draft, limits)
    : { status: 'unavailable', reason: 'Informe a previsão de retornos deste contexto.' } as const;
  return (
    <section className="planning-dashboard" aria-labelledby="dashboard-title">
      <h2 id="dashboard-title" tabIndex={-1}>Metas por cenário</h2>
      <label htmlFor="dashboard-scenario">Cenário de planejamento</label>
      <select id="dashboard-scenario" value={selected} onChange={event => setSelected(event.currentTarget.value)}>
        {scenarios.map(scenario => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
        <option value="">Comparar todos os cenários</option>
      </select>
      <label htmlFor="budget-context">Contexto do orçamento mensal</label>
      <select id="budget-context" value={context && (!selected || context.scenarioId === selected) ? context.id : ''}
        onChange={event => onSelectOfferContext(event.currentTarget.value)}>
        <option value="">Selecione a jornada e a meta</option>
        {offerContexts.filter(entry => !selected || entry.scenarioId === selected).map(entry =>
          <option key={entry.id} value={entry.id}>{entry.label}</option>)}
      </select>
      <p>Metas mensais calculadas com a referência salarial de 2026. A apuração de lucro depende das receitas e da cobertura dos custos de cada contexto.</p>
      {visible.map(scenario => (
        <div key={scenario.id}>
          <ScenarioGoals scenario={scenario} onSelectOfferContext={onSelectOfferContext} />
          <ScenarioExpenses report={report} scenario={scenario} expenses={expenses} usageExpenses={usageExpenses} competence={competence} operating={operating}
            projections={projections} contextId={context?.id}
            monthlyLostDays={offer.flowByContext[offer.contextId]?.monthlyLostDays ?? ''}
            contextReturn={context?.scenarioId === scenario.id ? { label: context.label, monthly } : undefined} />
          <ScenarioCostGaps scenario={scenario} requirements={operating.veiculo?INITIAL_COST_REQUIREMENTS.filter(
            item=>!regrasCarro.categoriasAtendidas.includes(item.category)&&!(item.category==='cvt-preventive'&&operating.veiculo?.tipo==='eletrico')):INITIAL_COST_REQUIREMENTS}
            fixedBudget={{ rows: expenses[0][scenario.id] ?? [], calendarId: scenario.calendarId, competence }} />
        </div>
      ))}
    </section>
  );
}
