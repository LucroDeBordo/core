/**
 * @license MPL-2.0
 * Origem: repositório github.com/LucroDeBordo/core.
 * @author JeanCarloEM <jeancarlo@jeancarloem.com>
 * @see {@link https://www.mozilla.org/MPL/2.0/}
 * @see RCF§2, RCF§10
 */

import { useRef, useState, type JSX } from 'react';
import { safeParse } from 'valibot';
import { fileDateFields } from './domain/planner-file-header';
import { RideReport, type Allocation } from './components/RideReport';
import { FinancialPlan } from './components/FinancialPlan';
import { AppShell } from './components/AppShell';
import { PlanningDashboard } from './components/PlanningDashboard';
import { OfferFlowProjection } from './components/OfferFlowProjection';
import { OfferSimulator } from './components/OfferSimulator';
import { EthanolPreview } from './components/EthanolPreview';
import { FuelComparison } from './components/FuelComparison';
import { CalculationFileActions } from './components/CalculationFileActions';
import { newCalculationDocument, type CalculationDocument } from './calculation-file';
import { maintenancePreview } from './components/maintenance-preview';
import { decodeMaintenanceDraft, encodeMaintenanceDraft, type MaintenanceDraft } from './components/maintenance-draft';
import { INITIAL_PROFILE_REFERENCES } from './domain/defaults';
import { inputField, type InputState } from './components/input-state';

const draftKey = 'jcem.pro-uber:maintenance-preview';
const sessionOnly = 'As alterações desta sessão ficam apenas nesta aba.';

export function loadMaintenanceEditor(emptyDraft: MaintenanceDraft): { draft: MaintenanceDraft; stored: string | null | undefined; notice: string } {
  if (typeof window === 'undefined') return { draft: emptyDraft, stored: undefined, notice: '' };
  try {
    const stored = window.localStorage.getItem(draftKey);
    const result = decodeMaintenanceDraft(stored);
    if (result.status === 'unavailable') {
      return { draft: emptyDraft, stored: undefined, notice: result.reason + ' ' + sessionOnly };
    }
    return { draft: result.status === 'ready' ? result.draft : emptyDraft, stored, notice: '' };
  } catch {
    return { draft: emptyDraft, stored: undefined, notice: 'Armazenamento local indisponível. ' + sessionOnly };
  }
}

export function useMaintenanceEditor(initial: ReturnType<typeof loadMaintenanceEditor>, [draft, setDraft]: InputState<MaintenanceDraft>, legacySession: boolean) {
  const [notice, setNotice] = useState(initial.notice);
  const lastStored = useRef(initial.stored);

  function edit(change: Partial<MaintenanceDraft>) {
    const next = { ...draft, ...change };
    setDraft(next);
    if (!legacySession || lastStored.current === undefined) return;

    function save() {
      if (lastStored.current === undefined) return;
      const encoded = encodeMaintenanceDraft(next);
      if (encoded.status === 'unavailable') {
        setNotice(encoded.reason + ' ' + sessionOnly);
        return;
      }
      const storage = window.localStorage;
      if (storage.getItem(draftKey) !== lastStored.current) {
        lastStored.current = undefined;
        setNotice('O rascunho local mudou em outra aba ou foi removido. ' + sessionOnly);
        return;
      }
      storage.setItem(draftKey, encoded.text);
      lastStored.current = encoded.text;
      setNotice('');
    }

    const failed = () => setNotice('Não foi possível salvar o rascunho neste navegador. ' + sessionOnly);
    try {
      // Serializa edições entre abas onde Web Locks está disponível.
      if (window.navigator.locks) void window.navigator.locks.request(draftKey, save).catch(failed);
      else save();
    } catch {
      failed();
    }
  }

  return { draft, edit, notice: legacySession ? notice : '', legacySession };
}

export function MaintenancePreview({ draft, edit, notice, legacySession }: ReturnType<typeof useMaintenanceEditor>): JSX.Element {
  const { adopted, profile, reason, kilometers } = draft;
  const preview = maintenancePreview(profile, adopted, reason, kilometers);
  const pendingField = preview.status === 'pending' ? preview.field : null;
  return (
    <section className="maintenance-preview" aria-labelledby="maintenance-title">
      <h2 id="maintenance-title" tabIndex={-1}>Provisão de manutenção</h2>
      <label>
        <input type="checkbox" checked={adopted} onChange={event => edit({ adopted: event.target.checked })} />
        {' '}Simular a hipótese histórica de manutenção
      </label>
      {adopted && (
        <div className="maintenance-fields">
          <label htmlFor="maintenance-profile">Perfil</label>
          <select id="maintenance-profile" value={profile} onChange={event => {
            const selected = INITIAL_PROFILE_REFERENCES.find(option => option.id === event.target.value);
            if (selected) edit({ profile: selected.id });
          }}>
            {INITIAL_PROFILE_REFERENCES.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
          <label htmlFor="maintenance-reason">Fundamento da hipótese</label>
          <input id="maintenance-reason" value={reason} onChange={event => edit({ reason: event.target.value })}
            required aria-invalid={pendingField === 'reason'} aria-describedby={pendingField === 'reason' ? 'maintenance-status' : undefined} />
          <label htmlFor="maintenance-km">Distância total (km)</label>
          <input id="maintenance-km" inputMode="decimal" value={kilometers} onChange={event => edit({ kilometers: event.target.value })}
            required aria-invalid={pendingField === 'kilometers'}
            aria-describedby={pendingField === 'kilometers' ? 'maintenance-km-hint maintenance-status' : 'maintenance-km-hint'} />
          <small id="maintenance-km-hint">Use vírgula para decimais, por exemplo 100,5.</small>
        </div>
      )}
      <div id="maintenance-status" role="status" aria-atomic="true">
        {preview.status === 'pending' && preview.message}
        {preview.status === 'projected' && (
          <dl>
            <dt>Provisão por quilômetro</dt><dd>{preview.rate}</dd>
            <dt>Provisão estimada para a distância</dt><dd>{preview.total}</dd>
          </dl>
        )}
      </div>
      <small>{legacySession ? 'O rascunho usa o armazenamento deste navegador. Limpar os dados do site apaga a cópia local.'
        : 'A manutenção faz parte do cálculo aberto. Salve no navegador ou exporte para guardar as alterações.'}</small>
      <div role="status" aria-atomic="true">{notice}</div>
    </section>
  );
}

/**
 * Mantém o estado inicial explícito até haver cálculo válido,
 * sem apresentar valores financeiros fictícios.
 */
function App(): JSX.Element {
  const [initial] = useState(() => {
    const active = newCalculationDocument();
    const maintenance = loadMaintenanceEditor(active.inputs.maintenance);
    active.inputs.maintenance = maintenance.draft;
    return { active, maintenance };
  });
  const [allocation,allocate]=useState<Allocation>();
  const documentState = useState(initial.active);
  const [active, setActive] = documentState;
  const [competence, setCompetence] = inputField(documentState, 'competence');
  const state = inputField(documentState, 'inputs');
  const editor = useMaintenanceEditor(initial.maintenance, inputField(state, 'maintenance'), active.calculationId === initial.active.calculationId);
  function applyDocument(next: CalculationDocument) {
    if (next.calculationId === active.calculationId && next.inputs.maintenance !== active.inputs.maintenance) editor.edit(next.inputs.maintenance);
    setActive(next);
  }
  const fuel = inputField(state, 'fuel');
  const offer = inputField(state, 'offer');
  const [offerContext, setOfferContext] = inputField(offer, 'contextId');
  return (
    <AppShell actions={<>
      <a href="#simulador-oferta">Simular oferta</a>
      <CalculationFileActions active={active} onImport={applyDocument} />
    </>}>
      <h1>Planejamento financeiro</h1>
      <nav aria-label="Seções do planejamento" className="planning-sections">
        <a href="#gestao">Reservas e provisões</a>
        <a href="#dashboard-title">Orçamento e metas</a>
        <a href="#simulador-oferta">Avaliar oferta</a>
        <a href="#flow-title">Demanda e jornada</a>
        <a href="#ethanol-title">Simular etanol</a>
        <a href="#fuel-comparison-title">Comparar combustíveis</a>
        <a href="#maintenance-title">Manutenção</a>
      </nav>
      <div className="calculation-competence">
        <label htmlFor="calculation-competence">Mês de referência do cálculo</label>
        <input id="calculation-competence" type="month" max="9999-12" value={competence ?? ''}
          aria-describedby="calculation-competence-hint" onChange={event => {
            const month = safeParse(fileDateFields.competence, event.currentTarget.value || null);
            if (month.success) setCompetence(month.output);
          }} />
        <small id="calculation-competence-hint">Escolha o mês do orçamento. Você pode deixar este campo em branco enquanto simula.</small>
      </div>
      <PlanningDashboard report={<RideReport key={active.inputs.offer.contextId} active={active} allocation={allocation}/>} selection={inputField(state, 'dashboardScenarioId')} expenses={inputField(state, 'fixedExpensesByScenario')}
        operating={{ ethanol: fuel[0].ethanol, maintenance: active.inputs.maintenance }}
        projections={inputField(state, 'projectionsByContext')}
        usageExpenses={inputField(state, 'usageExpensesByScenario')} competence={active.competence}
        offer={offer[0]} onSelectOfferContext={setOfferContext} />
      <FinancialPlan allocate={allocate} key={active.calculationId} active={active} />
      <OfferSimulator state={offer} competence={active.competence} />
      <OfferFlowProjection contextId={offerContext} state={inputField(offer, 'flowByContext')} />
      <EthanolPreview state={inputField(fuel, 'ethanol')} />
      <FuelComparison state={fuel} />
      <MaintenancePreview {...editor} />
    </AppShell>
  );
}

export default App;
