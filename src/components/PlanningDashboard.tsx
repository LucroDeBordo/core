/** MPL-2.0 · RCF §§7, 8 e 10 · FT-007.1. */
import type { InputState } from './input-state';
import { INITIAL_FINANCIAL_OBJECTIVES, INITIAL_FINANCIAL_PARAMETERS, INITIAL_WORK_SCHEDULES } from '../domain/defaults';
import { INITIAL_COST_REQUIREMENTS, INITIAL_EVALUATION_CONTEXTS, INITIAL_SCENARIOS } from '../domain/initial-scenarios';
import { resolveMonthlyProfitGoal } from '../domain/monthly-profit-goal';
import type { OperationalScenario } from '../domain/scenario';
import { formatAmount } from './format-amount';
import { ScenarioCostGaps } from './ScenarioCostGaps';
import { ScenarioFixedExpenses } from './ScenarioFixedExpenses';
import type { FixedExpensesByScenario, UsageExpensesByScenario } from '../calculation-inputs';
import { ScenarioUsageExpenses } from './ScenarioUsageExpenses';

const limits = { maxInputLength: 128, maxDigits: 256 };
const scenarios = INITIAL_SCENARIOS.filter(scenario => scenario.enabled);

type DashboardProps = Readonly<{ onSelectOfferContext: (id: string) => void }>;

function ScenarioGoals({ scenario, onSelectOfferContext }: DashboardProps & Readonly<{ scenario: OperationalScenario }>) {
  const contexts = INITIAL_EVALUATION_CONTEXTS.filter(context => context.scenarioId === scenario.id);
  const scope = { scenarioId: scenario.id, vehicleId: scenario.vehicleId };
  const columns = INITIAL_FINANCIAL_OBJECTIVES.map(objective => {
    const goal = resolveMonthlyProfitGoal(objective, INITIAL_FINANCIAL_PARAMETERS, scope, limits);
    return { objective, amount: goal.status === 'nominal' ? 'R$ ' + formatAmount(goal.value, 2) : goal.reason };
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
export function PlanningDashboard({ selection: [selected, setSelected], expenses, usageExpenses, competence, onSelectOfferContext }: DashboardProps & {
  selection: InputState<string>; expenses: InputState<FixedExpensesByScenario>;
  usageExpenses: InputState<UsageExpensesByScenario>; competence: string | null;
}) {
  const visible = selected === '' ? scenarios : scenarios.filter(s => s.id === selected);
  return (
    <section className="planning-dashboard" aria-labelledby="dashboard-title">
      <h2 id="dashboard-title">Metas por cenário</h2>
      <label htmlFor="dashboard-scenario">Cenário de planejamento</label>
      <select id="dashboard-scenario" value={selected} onChange={event => setSelected(event.currentTarget.value)}>
        {scenarios.map(scenario => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
        <option value="">Comparar todos os cenários</option>
      </select>
      <p>Metas mensais calculadas com a referência salarial de 2026. A apuração de lucro depende das receitas e da cobertura dos custos de cada contexto.</p>
      {visible.map(scenario => (
        <div key={scenario.id}>
          <ScenarioGoals scenario={scenario} onSelectOfferContext={onSelectOfferContext} />
          <ScenarioFixedExpenses scenario={scenario} state={expenses} />
          <ScenarioUsageExpenses scenario={scenario} state={usageExpenses} competence={competence} />
          <ScenarioCostGaps scenario={scenario} requirements={INITIAL_COST_REQUIREMENTS} />
        </div>
      ))}
    </section>
  );
}
