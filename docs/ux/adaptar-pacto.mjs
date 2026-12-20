/** MPL-2.0 · FT-043 · _RCF/dizimo.md · Somente no build de docs/ux. */
import {normalizePath} from 'vite'
import {resolve} from 'node:path'
export default {
  name:'pacto-do-estudo',enforce:'pre',
  transform(source,id){
    const file=normalizePath(id).slice(normalizePath(resolve('src')).length+1)
    if(!normalizePath(id).startsWith(normalizePath(resolve('src'))+'/'))return
    let code=source.replaceAll('\r\n','\n')
    const usar=(antes,depois)=>{
      if(code.split(antes).length!==2)throw Error('Revise '+file+' · '+antes)
      code=code.replace(antes,()=>depois)
    }
    switch(file){
      case 'components/monthly-projection.ts':
        usar('const projection = calculateFinancialProjection','const base = calculateFinancialProjection')
        usar("if (projection.status !== 'ready') return projection;",`if(base.status!=='ready')return base
  const projection=P.aplicarPacto(base,draft.pledge,revenue,arithmetic)
  if(projection.status!=='ready')return projection;`)
        break
      case 'components/plan-snapshot.ts':
        usar('if (!d || !c)',"if(d?.week&&d.week.month!==mes)return {status:'unavailable',reason:'Revise a semana de trabalho para o mês selecionado.'}; if (!d || !c)")
        usar('perfil: number, id: string)', 'perfil: number, id: string,lote?)')
        usar('monthlyFixedExpenseSubtotal(fixos,c.calendarId,limites)',"P.subtotal(lote,'fixed:'+c.id,()=>monthlyFixedExpenseSubtotal(fixos,c.calendarId,limites))")
        usar('monthlyUsageExpenseSubtotal(uso,c.id,mes,limites)',`P.subtotal(lote,JSON.stringify([c.id,d.totalDistanceKm]),()=>
    monthlyUsageExpenseSubtotal(uso.map(r=>P.porDistancia(r,d.totalDistanceKm)),c.id,mes,limites))`)
        usar('exibir(volta)]','exibir(volta),formatAmount(v.pledge,2)]')
        break
      case 'components/PlanningDashboard.tsx':
        usar('const usageRows = (usageExpenses[0][scenario.id] ?? []).filter(row => !row.archived);',
          "const usageRows = (usageExpenses[0][scenario.id] ?? []).filter(row => !row.archived).map(r=>P.porDistancia(r,projections[0][contextId]?.totalDistanceKm??''));")
        usar('<ScenarioUsageExpenses scenario=', '<ScenarioUsageExpenses distance={draft.totalDistanceKm} scenario=')
        break
      case 'components/ScenarioUsageExpenses.tsx':
        usar('ScenarioUsageExpenses({ scenario,','ScenarioUsageExpenses({ distance, scenario,')
        usar('const values = row.valuesByUnit[row.unit];','const values = P.porDistancia(row,distance).valuesByUnit[row.unit];')
        usar('disabled={row.referenceId === pirassunungaToll.id}', 'disabled={!!row.byDistance||row.referenceId === pirassunungaToll.id}')
        usar('Quantidade no mês ({units[row.unit]})<input','{row.byDistance?"Km da jornada · edite o vínculo em Custos":"Quantidade no mês ("+units[row.unit]+")"}<input readOnly={!!row.byDistance}')
        break
      case 'ui/catalogo.ts':
        usar("times.filter(p=>p.category!=='schedule')",
          "times.filter(p=>p.category!=='schedule').map(p=>p.id==='time-workdays-week'?{...p,input:{status:'provided',value:String(P.diasPadrao.length)}}:p)")
        break
      case 'components/scheduled-flow.ts':
        usar('rate: Metric, lossText: string)', 'rate: Metric, lossText: string,week?)')
        usar('  const hoursFor =',`  if(week){
    const dias=P.contarSemana(week).efetivos
    const projetar=(n:number)=>period(arithmetic('multiply',dailyHours,ready({numerator:String(n),denominator:'1'})))
    return {day:period(dailyHours),week:projetar(week.days.length),month:projetar(dias),year:projetar(dias*12)}
  }
  const hoursFor =`)
        break
      case 'ui/oficina.tsx':
        usar('<OfferFlowProjection state=', '<OfferFlowProjection week={active.inputs.projectionsByContext[offer[0].contextId]?.week} state=')
        return code
      case 'components/OfferFlowProjection.tsx':
        usar('OfferFlowProjection({ contextId,', 'OfferFlowProjection({ week, contextId,')
        usar('result.executablePerHour, draft.monthlyLostDays);','result.executablePerHour, draft.monthlyLostDays,week);')
        usar('<label>Dias de trabalho perdidos por mês (hipótese)',`{week?<p>Semana de trabalho · {week.days.length} dias por semana, {P.contarSemana(week).efetivos} dias em {week.month}. Folgas já descontadas no mês. Ajuste em Jornadas.</p>:<><label>Dias de trabalho perdidos por mês (hipótese)`)
        usar('equivalentes do calendário orçamentário. As viagens','equivalentes do calendário orçamentário.</p></>}\n        <p>{week?"Semana típica sem folgas extras. Ano equivalente a 12 meses iguais. ":""}As viagens')
        break
      case 'components/ProjectionPeriods.tsx':
        usar('ProjectionPeriods({ contextId,','ProjectionPeriods({ week,contextId,')
        usar('  const schedule = resolveScheduleForContext',`  if(week){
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
  const schedule = resolveScheduleForContext`)
        code="import {previewScheduledFlow} from './scheduled-flow'\n"+code
        break
      case 'components/MonthlyProjection.tsx':
        usar('    setMonthly(previous => ({ ...previous, [contextId]: { ...(previous[contextId] ?? emptyMonthlyProjection), ...change } }));',
          `    setMonthly(previous=>{
      const next={...(previous[contextId]??emptyMonthlyProjection),...change}
      if('revenue' in change||'totalDistanceKm' in change)delete next.week
      return {...previous,[contextId]:next}
    });`)
        usar('<label>Como estimou o repasse mensal?',`{draft.week&&<p>A edição direta de repasse ou distância desvincula a semana. Para ajustar os dias, use Jornadas.</p>}
      <label>Como estimou o repasse mensal?`)
        usar('<ProjectionPeriods contextId=', '<ProjectionPeriods week={draft.week} contextId=')
        usar("['tithe', 'Dízimo sobre o repasse'],","['tithe', 'Dízimo (10% quando ativo)'], ['pledge','Oferta / pacto'],")
        usar('Incluir dízimo de 10% sobre o repasse</label>',`Incluir dízimo de 10% sobre o repasse líquido</label>
      <small>Oferta / pacto · {draft.pledge ? draft.pledge.mode==='percent'?draft.pledge.value+'% do repasse':'R$ '+draft.pledge.value+' por mês':'desligada'}. Configure em Dízimo e outros ajustes.</small>`)
        return code
      case 'ui/leitura.tsx':
        usar('executablePerHour,flow.monthlyLostDays)?.month','executablePerHour,flow.monthlyLostDays,active.inputs.projectionsByContext[id].week)?.month')
        usar('<ProjectionPeriods contextId=', '<ProjectionPeriods week={draft.week} contextId=')
        usar('usageRows={usage}', 'usageRows={usage.map(r=>P.porDistancia(r,draft.totalDistanceKm))}')
        usar('new D(1).minus(exact(titheRate)).minus(exact(taxRate))','exact(value.remainingRevenueFactor)')
        usar('current.cost.plus(current.extra),','current.cost.plus(current.extra).plus(exact(value.pledgeFixed)),')
        usar('<p>Repasse mensal = (custos + meta)',"{limits&&<p>Repasse mensal = (custos{exact(value.pledgeFixed).gt(0)?' + oferta fixa':''} + meta)")
        usar('Abaixo do equilíbrio, vermelho.</p>','Abaixo do equilíbrio, vermelho.</p>}')
        break
      case 'ui/arquivo.ts':
        usar('const result=base.writeCalculationFile(fields,metadata)',`const parts=P.separar(fields)
  if(!parts)return fail()
  const result=base.writeCalculationFile(parts.copy,metadata)`)
        usar('{kind,grid,document:', '{kind:parts.extras?.weeks?P.comSemana:parts.extras?P.versao:kind,extras:parts.extras,grid,document:')
        usar('const study=raw?.kind===kind','const extended=raw?.kind===P.versao||raw?.kind===P.comSemana; const study=extended||raw?.kind===kind')
        usar('Object.keys(raw).length!==3','Object.keys(raw).length!==(extended?4:3)')
        usar('return {...result,legacy:', 'if(extended&&!P.restaurar(result.inputs,raw.extras,raw.kind===P.comSemana))return fail()\n  return {...result,legacy:')
        break
      default:return
    }
    return "import * as P from '../../docs/ux/pacto.ts'\n"+code
  }
}
