/** MPL-2.0 · RCF §§8.1 e 10 · FT-007.2. */
import type { CostRequirement } from '../domain/cost-requirement';
import type { OperationalScenario } from '../domain/scenario';
import { matchParameterScope } from '../domain/scope-match';
import type { FixedExpensesByScenario } from '../calculation-inputs';
import { fixedReferenceStatus } from './fixed-reference-status';

type Props = Readonly<{
  scenario: Pick<OperationalScenario, 'id' | 'name' | 'vehicleId'>;
  requirements: readonly CostRequirement[];
  fixedBudget?: { rows: FixedExpensesByScenario[string]; calendarId: string; competence: string | null };
}>;

/** Mostra as pendências declaradas no cadastro antes da apuração financeira. */
export function ScenarioCostGaps({ scenario, requirements, fixedBudget }: Props) {
  const groups = new Map<string, CostRequirement[]>();
  const context = { scenarioId: scenario.id, vehicleId: scenario.vehicleId };
  let pending = 0;
  let unknownScope = 0;
  for (const requirement of requirements) {
    if (requirement.status !== 'unverified') continue;
    const match = matchParameterScope(requirement.provenance?.scope, context);
    if (match.status === 'unavailable') {
      unknownScope++;
      continue;
    }
    if (match.status === 'outside-scope') continue;
    const items = groups.get(requirement.reason);
    if (items) items.push(requirement);
    else groups.set(requirement.reason, [requirement]);
    pending++;
  }

  function handleFixedExpenseLinkClick(e: React.MouseEvent<HTMLAnchorElement>) {
    const details = document.getElementById('fixed-expenses-' + scenario.id);
    if (details instanceof HTMLDetailsElement) {
      e.preventDefault();
      details.open = true;
      details.querySelector('summary')?.focus();
    }
  }

  return (
    <details>
      <summary>{scenario.name} · Rubricas a verificar ({pending})</summary>
      {unknownScope > 0 && <p>Rubricas com escopo indeterminado no cadastro: {unknownScope}. Revise o vínculo antes da apuração.</p>}
      {pending === 0 && <p>Nenhuma rubrica de incidência pendente foi identificada no escopo selecionado. A cobertura financeira depende da apuração dos custos.</p>}
      {Array.from(groups, ([reason, items]) => (
        <div key={reason}>
          <p>{reason}</p>
          <ul>
            {items.map(item => {
              const status = fixedBudget && fixedReferenceStatus(item.category, fixedBudget.rows, fixedBudget.calendarId, fixedBudget.competence);
              return <li key={item.id}>{item.name}{status && <> · {status}{' '}
                <a href={'#fixed-expenses-' + scenario.id} onClick={handleFixedExpenseLinkClick}
                  aria-label={'Editar despesas fixas de ' + scenario.name + ' · ' + item.name}>Editar despesas fixas</a>
              </>}</li>;
            })}
          </ul>
        </div>
      ))}
    </details>
  );
}
