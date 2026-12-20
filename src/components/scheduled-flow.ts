import type { Semana } from '../ui/semana'
import * as P from '../ui/pacto'
/** MPL-2.0 · RCF §7 · FT-004.6. */
import type { ExactLimits, ExactRational } from '../domain/exact';
import { INITIAL_CALENDARS, INITIAL_TIME_PARAMETERS, INITIAL_WORK_SCHEDULES } from '../domain/defaults';
import { INITIAL_EVALUATION_CONTEXTS, INITIAL_SCENARIOS } from '../domain/initial-scenarios';
import { resolveConfiguredBudgetCalendar } from '../domain/calendar-parameters';
import type { NumericParameter } from '../domain/model';
import { planningArithmetic, type Metric } from '../domain/planning-arithmetic';
import { maxSimulationTextLength, parseSimulationInput } from './simulation-input';

const limits: ExactLimits = { maxDigits: 256, maxInputLength: maxSimulationTextLength };
const ready = (value: ExactRational): Metric => ({ status: 'ready', value });

/** Aplica a jornada cadastrada e a hipótese mensal deste rascunho ao calendário orçamentário. */
export function resolveScheduleForContext(contextId: string, lossText: string) {
  const context = INITIAL_EVALUATION_CONTEXTS.find(item => item.id === contextId);
  const scenario = INITIAL_SCENARIOS.find(item => item.id === context?.scenarioId);
  const schedule = INITIAL_WORK_SCHEDULES.find(item => item.id === context?.scheduleId);
  const calendar = INITIAL_CALENDARS.find(item => item.id === scenario?.calendarId);
  if (!schedule || calendar?.kind !== 'budget') return null;

  const loss = parseSimulationInput(lossText);
  const hasHypothesis = loss.status !== 'not-provided';
  const parameters: readonly NumericParameter[] = hasHypothesis ? INITIAL_TIME_PARAMETERS.map(parameter =>
    parameter.id === calendar.lostDaysParameterId ? { ...parameter, input: loss, provenance: {
      ...parameter.provenance, kind: 'illustrative-hypothesis', source: 'Dias perdidos por mês informados na projeção do contexto.',
      reliability: 'conditional',
    } } : parameter) : INITIAL_TIME_PARAMETERS;
  return resolveConfiguredBudgetCalendar(hasHypothesis ? { ...calendar, lostDaysPeriod: 'month' } : calendar, schedule, parameters, limits);
}

export function previewScheduledFlow(contextId: string, rate: Metric, lossText: string,week?:Semana) {
  const resolved = resolveScheduleForContext(contextId, lossText);
  if (!resolved) return null;
  const day = resolved.bindings.find(item => item.field === 'hoursPerWorkingDay')?.resolution;
  const dailyHours: Metric = day?.status === 'ready' ? ready(day.value) : {
    status: 'unavailable', reason: 'Duração da jornada indisponível.',
  };
  const { arithmetic } = planningArithmetic(limits);
  const period = (hours: Metric) => ({ hours, trips: arithmetic('multiply', hours, rate) });
  if(week){
    const dias=P.contarSemana(week).efetivos
    const projetar=(n:number)=>period(arithmetic('multiply',dailyHours,ready({numerator:String(n),denominator:'1'})))
    return {day:period(dailyHours),week:projetar(week.days.length),month:projetar(dias),year:projetar(dias*12)}
  }
  const hoursFor = (key: 'connectedHoursPerWeek' | 'connectedHoursPerMonth' | 'connectedHoursPerYear'): Metric => {
    if (resolved.status === 'ready') return ready(resolved.value[key]);
    const reason = resolved.calculation?.reason ?? (!lossText.trim()
      ? 'Informe os dias de trabalho perdidos por mês, inclusive zero quando aplicável.' : resolved.reason);
    return { status: 'unavailable', reason };
  };
  return { day: period(dailyHours), week: period(hoursFor('connectedHoursPerWeek')),
    month: period(hoursFor('connectedHoursPerMonth')), year: period(hoursFor('connectedHoursPerYear')) };
}
