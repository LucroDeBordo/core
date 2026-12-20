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
      case 'components/MonthlyProjection.tsx':
        usar("['tithe', 'Dízimo sobre o repasse'],","['tithe', 'Dízimo (10% quando ativo)'], ['pledge','Oferta / pacto'],")
        usar('Incluir dízimo de 10% sobre o repasse</label>',`Incluir dízimo de 10% sobre o repasse líquido</label>
      <small>Oferta / pacto · {draft.pledge ? draft.pledge.mode==='percent'?draft.pledge.value+'% do repasse':'R$ '+draft.pledge.value+' por mês':'desligada'}. Configure em Dízimo e outros ajustes.</small>`)
        return code
      case 'ui/leitura.tsx':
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
        usar('{kind,grid,document:', '{kind:parts.extras?P.versao:kind,extras:parts.extras,grid,document:')
        usar('const study=raw?.kind===kind','const extended=raw?.kind===P.versao; const study=extended||raw?.kind===kind')
        usar('Object.keys(raw).length!==3','Object.keys(raw).length!==(extended?4:3)')
        usar('return {...result,legacy:', 'if(extended&&!P.restaurar(result.inputs,raw.extras))return fail()\n  return {...result,legacy:')
        break
      default:return
    }
    return "import * as P from '../../docs/ux/pacto.ts'\n"+code
  }
}
