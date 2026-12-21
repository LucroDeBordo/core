import * as P from '../ui/pacto'
/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md
 */
import {currentMonth} from '../domain/management'
import * as base from '../calculation-file'
import * as v from 'valibot'
import {defaults,hIds,gIds,type Grid} from './catalogo'
import {INITIAL_SCENARIOS,INITIAL_EVALUATION_CONTEXTS} from '../domain/initial-scenarios'
export * from '../calculation-file'
import {carroValido,regrasCarro} from './veiculo'
const comVeiculo='planejador-veiculo-1'
const kind='planejador-cenarios-1'
const fail=()=>({status:'unavailable',reason:'Confira versão, jornadas, metas e vínculos do documento. O cálculo atual foi preservado.'} as const)
const axis=(ids:string[],hours:boolean)=>v.pipe(v.array(v.strictObject({
  id:v.picklist(ids),value:v.pipe(v.number(),v.finite(),v.minValue(0.01),v.maxValue(hours?24:99999),
    v.check(x=>Number(x.toFixed(2))===x&&(!hours||x!==3)))
})),v.minLength(1),v.maxLength(ids.length),v.check(rows=>new Set(rows.map(x=>x.id)).size===rows.length&&new Set(rows.map(x=>x.value)).size===rows.length))
const decimal=v.pipe(v.string(),v.regex(/^\d{1,8}(,\d{1,2})?$/),v.check(x=>Number(x.replace(',','.'))>0))
const schema=v.strictObject({kmFora:v.optional(v.pipe(v.string(),v.check(regrasCarro.kmForaValido))),
  hours:axis(hIds,true),goals:axis(gIds,false),
  cycle:v.union([v.strictObject({km:v.literal(''),minutes:v.literal('')}),v.strictObject({km:decimal,minutes:decimal})]),
  salary:v.union([v.strictObject({month:v.literal('2026'),amount:v.literal('1621.00'),checked:v.literal('')}),
    v.strictObject({month:v.pipe(v.string(),v.regex(/^\d{4}-(0[1-9]|1[0-2])$/)),amount:v.pipe(v.string(),v.regex(/^[1-9]\d{0,7}(\.\d{1,2})?$/)),checked:v.pipe(v.string(),v.isoTimestamp())})])})
type Draft=base.CalculationDocument['inputs']&{grid?:Grid}
/** A referência de um arquivo não alimenta o cache do BCB. Aceitar só instantes coerentes. */
function dated(grid:Grid){
  if(!grid.salary.checked)return true
  const t=new Date(grid.salary.checked)
  return Number.isFinite(t.getTime())&&t.getTime()<=Date.now()&&t.toISOString()===grid.salary.checked&&currentMonth(t)===grid.salary.month
}
const fits=(text:string)=>new TextEncoder().encode(text).length<=base.maxCalculationFileBytes
/** Protege as relações de todas as coleções, inclusive as que não estão na tela. */
function related(input:Draft,grid:Grid,legacy=false){
  const ids=new Set(legacy?INITIAL_EVALUATION_CONTEXTS.map(c=>c.id):INITIAL_SCENARIOS.flatMap(p=>
    grid.hours.flatMap(h=>grid.goals.map(g=>JSON.stringify([p.id,h.id,g.id])))))
  const o=input.offer
  return (!o.contextId||ids.has(o.contextId))&&[input.projectionsByContext,o.flowByContext,o.returnsByContext,o.territoriesByContext,o.policiesByContext]
    .every(map=>Object.keys(map).every(k=>!k||ids.has(k)))
}
function fontesValidas(input:Draft){
  return Object.values(input.projectionsByContext).every(d=>!d.sources?.ethanol?.enabled)&&
    Object.values(input.fixedExpensesByScenario).every(rows=>rows.every(row=>!row.referenceId&&row.category!=='insurance'))
}
/** Envelope versionado do catálogo. A grade nunca é gravada em um arquivo rotulado como v16. */
export function writeCalculationFile(input:Draft,metadata:Parameters<typeof base.writeCalculationFile>[1]){
  const {grid,veiculo,...fields}=input
  if(veiculo!==undefined&&(!carroValido(veiculo,metadata.competence)||!fontesValidas(input)))return fail()
  if(!v.is(schema,grid)||!dated(grid)||!related(input,grid))return fail()
  const parts=P.separar(fields)
  if(!parts)return fail()
  const result=base.writeCalculationFile(parts.copy,metadata)
  if(result.status!=='ready')return result
  const text=JSON.stringify({veiculo,kind:veiculo?comVeiculo:parts.extras?.weeks?P.comSemana:parts.extras?P.versao:kind,extras:parts.extras??(veiculo?null:undefined),grid,document:JSON.parse(result.text)})
  return fits(text)?{status:'ready' as const,text}:fail()
}
/** A v16 conserva as chaves históricas. A duração curta passa a 4 h, sem copiar receitas para novos contextos. */
export function readCalculationFile(text:string){
  if(!fits(text))return fail()
  let raw
  try{raw=JSON.parse(text)}catch{return fail()}
  const guiado=raw?.kind===comVeiculo
  if(guiado&&(!Object.hasOwn(raw,'extras')||!carroValido(raw.veiculo,raw.document?.header?.competence)))return fail()
  const extended=guiado||raw?.kind===P.versao||raw?.kind===P.comSemana; const study=extended||raw?.kind===kind||raw?.kind==='estudo-cenarios-1'
  if(study&&(Object.keys(raw).length!==(guiado?5:extended?4:3)||raw.document?.header?.schemaVersion!==16))return fail()
  const result=base.readCalculationFile(study?JSON.stringify(raw.document):text)
  if(result.status!=='preview')return result
  const grid=v.safeParse(schema,study?raw.grid:defaults())
  if(!grid.success||!dated(grid.output)||!related(result.inputs,grid.output,!study))return fail()
  if(extended&&!(guiado&&raw.extras===null)&&!P.restaurar(result.inputs,raw.extras,guiado?!!raw.extras?.weeks:raw.kind===P.comSemana))return fail()
  if(guiado){
    if(!fontesValidas(result.inputs))return fail()
    result.inputs.veiculo=raw.veiculo
  }
  return {...result,legacy:!study,inputs:{...result.inputs,grid:grid.output}}
}
