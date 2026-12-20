import type { Semana } from '../ui/semana'
import * as P from '../ui/pacto'
import {previewScheduledFlow} from './scheduled-flow'
/** MPL-2.0 · FT-012/014 · RCF §§7.2 e 8.2. */
import { calculateBudgetFinancialRates, type BudgetFinancialRateContext } from '../domain/budget-financial-rates';
import type { ExactRational } from '../domain/exact';
import type { CalendarParameterBinding } from '../domain/calendar-parameters';
import { resolveScheduleForContext } from './scheduled-flow';
import { formatAmount } from './format-amount';

const periods = [
  ['perConnectedHour', 'Hora conectada'], ['perWorkingDay', 'Dia trabalhado'], ['perWeek', 'Semana'],
  ['perMonth', 'Mês'], ['perYear', 'Ano'],
] as const;
type Props = {
  week?: Semana; contextId: string; monthlyLostDays: string;
  value: { revenue: ExactRational; plannedTotalCost: ExactRational; netProfit: ExactRational };
};

export function ProjectionPeriods({ week,contextId, monthlyLostDays, value }: Props) {
  if(week){
    const dias=P.contarSemana(week).efetivos
    const horas=previewScheduledFlow(contextId,{status:"unavailable",reason:""},monthlyLostDays,week)?.month.hours
    if(horas?.status!=="ready")return <p>Confira a duração da jornada.</p>
    const por=(n:number,d=1)=>({numerator:String(n),denominator:String(d)})
    const fatores=[por(Number(horas.value.denominator),Number(horas.value.numerator)),por(1,dias),por(week.days.length,dias),por(1),por(12)]
    return <div className="projection-periods"><table><caption>Semana de trabalho · {dias} dias em {week.month} · {formatAmount(horas.value,2)} h</caption>
      <thead><tr><th>Período</th><th>Repasse</th><th>Deduções</th><th>Lucro</th></tr></thead>
      <tbody>{periods.map(([k,label],i)=><tr key={k}><th>{label}</th>{[value.revenue,value.plannedTotalCost,value.netProfit].map((v,j)=>
        <td key={j}>{formatAmount({numerator:String(BigInt(v.numerator)*BigInt(fatores[i].numerator)),denominator:String(BigInt(v.denominator)*BigInt(fatores[i].denominator))},2)}</td>)}</tr>)}</tbody>
      </table><p>Semana típica sem folgas extras. Ano equivalente a 12 meses iguais. Valores em R$.</p></div>
  }
  const schedule = resolveScheduleForContext(contextId, monthlyLostDays);
  if (!schedule) return <p>Selecione um contexto com calendário orçamentário para comparar os períodos.</p>;
  function parameter(field: CalendarParameterBinding['field']) {
    const entry = schedule?.bindings.find(binding => binding.field === field)?.resolution;
    return entry?.status === 'ready' ? entry.value : null;
  }
  const calendar: BudgetFinancialRateContext = {
    kind: 'budget', daysPerWeek: parameter('daysPerWeek'), daysPerMonth: parameter('daysPerMonth'),
    monthsPerYear: parameter('monthsPerYear'), hoursPerWorkingDay: parameter('hoursPerWorkingDay'),
    lostWorkingDaysPerMonth: schedule.lossPeriod?.status === 'ready' ? parameter('lostWorkingDaysPerMonth') : null,
  };
  const columns = [value.revenue, value.plannedTotalCost, value.netProfit].map(amount =>
    calculateBudgetFinancialRates({ amount, currency: 'BRL', sourceBasis: 'budget-calendar-period',
      sourcePeriod: 'month', calendar }, { maxInputLength: 128, maxDigits: 256 }));
  return <div className="projection-periods">
    <table>
      <caption>Equivalentes do orçamento mensal (R$)</caption>
      <thead><tr><th scope="col">Período</th><th scope="col">Repasse</th>
        <th scope="col">Custo total</th><th scope="col">Lucro líquido</th></tr></thead>
      <tbody>{periods.map(([key, label]) => <tr key={key} data-period={key}><th scope="row">{label}</th>
        {columns.map((rates, index) => {
          const metric = rates.status === 'conditional' ? rates[key] : rates;
          return <td key={index}>{metric.status === 'ready' ? formatAmount(metric.value, 2) : 'Indisponível'}</td>;
        })}</tr>)}</tbody>
    </table>
    <p>Semana e ano expressam o equivalente do orçamento deste mês. Dia e hora usam a jornada do contexto e os dias de trabalho perdidos.</p>
    {schedule.status === 'ready' ? <p>Disponibilidade mensal estimada · {formatAmount(schedule.value.effectiveWorkingDaysPerMonth, 2)} dias
      {' '}e {formatAmount(schedule.value.connectedHoursPerMonth, 2)} horas conectadas.
      {schedule.value.connectedHoursPerMonth.numerator === '0' && ' Com zero horas disponíveis, o valor por hora fica indefinido.'}</p>
      : <p>{schedule.calculation?.reason ?? (!monthlyLostDays.trim()
        ? 'Informe os dias de trabalho perdidos por mês para calcular os valores por dia e hora.' : 'Revise a jornada e os dias perdidos deste contexto.')}</p>}
    <a href="#flow-monthlyLostDays" onClick={() => {
      const panel = document.getElementById('flow-monthlyLostDays')?.closest('details');
      if (panel) panel.open = true;
    }}>Revisar dias de trabalho perdidos</a>
  </div>;
}
