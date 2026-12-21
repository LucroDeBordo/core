/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-020 · _RCF/gestao.md
 */
import {glyph} from '../assets/icons'
export {icone} from '../assets/icons'
import {About,openAbout} from '../components/About'
import {createRoot, type Root} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {useRef,useState} from 'react'
import {loadMaintenanceEditor,useMaintenanceEditor,MaintenancePreview} from '../App'
import {PlanningDashboard} from '../components/PlanningDashboard'
import {OfferFlowProjection} from '../components/OfferFlowProjection'
import {OfferSimulator} from '../components/OfferSimulator'
import {EthanolPreview} from '../components/EthanolPreview'
import {FuelComparison} from '../components/FuelComparison'
import {CalculationFileImport} from '../components/CalculationFileImport'
import {maxCalculationFileBytes} from '../calculation-file'
import {SavedCalculations} from '../components/SavedCalculations'
import {FinancialPlan,SalaryTool} from '../components/FinancialPlan'
import {RideReport,type Allocation} from './leitura'
import {activate,type Grid} from './catalogo'
import {inputField} from '../components/input-state'
import type {CalculationDocument} from '../calculation-file'
export * from './modelo'

/** Com acesso livre o acervo mantém exatamente as chaves do produto anterior. */
let prefix=''
let legacy:ReturnType<typeof loadMaintenanceEditor>
let legacyId=''
/** Executado após o aceite. Não abrir acervo anônimo em sessão autenticada. */
export function escopo(id:string){prefix=id?'planejador:'+id+':':''}
export function iniciarManutencao(doc:CalculationDocument){
  legacyId=prefix?'':doc.calculationId
  legacy=prefix?{draft:doc.inputs.maintenance,stored:undefined,notice:''}:loadMaintenanceEditor(doc.inputs.maintenance)
  doc.inputs.maintenance=legacy.draft
}
const catalog:Storage & {keys:()=>string[]}={
  get length(){return this.keys().length},
  keys:()=>Object.keys(localStorage).filter(k=>k.startsWith(prefix)),
  getItem:key=>localStorage.getItem(prefix+key),
  setItem:(key,value)=>localStorage.setItem(prefix+key,value),
  removeItem:key=>localStorage.removeItem(prefix+key),
  key(index){return this.keys()[index]?.slice(prefix.length)??null},
  clear(){throw Error('Limpeza em massa indisponível')}
}
const pages={finance:'Reservas',budget:'Orçamento',offer:'Oferta',flow:'Demanda',fuel:'Combustíveis',maintenance:'Manutenção',files:'Arquivos'}
type Page=keyof typeof pages
const destinations:Record<Page,[string,string]>={
  finance:['ShieldCheck','Fundo, proteção e impostos'],
  budget:['Wallet','Receitas, despesas e metas'],
  offer:['Route','Repasse, destino e retorno'],
  flow:['ChartNoAxesCombined','Capacidade e jornadas'],
  fuel:['Fuel','Consumo, preços e mistura'],
  maintenance:['Settings','Perfil e custo por km'],
  files:['FolderOpen','Abrir e salvar neste navegador']
}

type Exit=(doc:CalculationDocument,changed:boolean)=>void
let area:Root|undefined, report:Root|undefined, allocation:Allocation|undefined
let version=0
let enter:(doc:CalculationDocument,page:Page)=>void

/** Os editores compartilham o rascunho ativo, com aplicação explícita ao sair. */
function Workspace({initial,start,exit}:{initial:CalculationDocument;start:Page;exit:Exit}){
  const state=useState(initial),[active,update]=state
  const [original,remember]=useState(initial)
  const [page,move]=useState<Page>(start)
  const chooser=useRef<HTMLDialogElement>(null)
  const fields=inputField(state,'inputs')
  const fuel=inputField(fields,'fuel')
  const offer=inputField(fields,'offer')
  const [,setContext]=inputField(offer,'contextId')
  enter=(next,dest)=>{activate((next.inputs as typeof next.inputs & {grid:Grid}).grid);update(next);remember(next);move(dest)}
  const changed=active!==original
  /** A confirmação de abertura substitui o catálogo antes de renderizar o orçamento. */
  function load(next:CalculationDocument){
    activate((next.inputs as typeof next.inputs & {grid:Grid}).grid)
    update(next)
  }
  const maintenance=inputField(fields,'maintenance')
  const editor=useMaintenanceEditor(legacy,maintenance,active.calculationId===legacyId)
  function change(dest:Page){
    move(dest);window.scrollTo(0,0)
  }
  return <>
    <div className="dock">
      <div className="tool-head">
        <button className="go-back" type="button" aria-label={changed?'Descartar e voltar':'Voltar'} onClick={()=>{
          if(!changed||confirm('Descartar alterações do orçamento?'))exit(original,false)
        }}>{glyph('ArrowLeft')}<span>Voltar</span></button>
        <button className="current-tool" type="button" aria-haspopup="dialog" aria-label={'Trocar ferramenta · '+pages[page]}
          onClick={()=>chooser.current?.showModal()}>{glyph(destinations[page][0])}{pages[page]}{glyph('ChevronDown')}</button>
        {changed?<button className="commit-tool" aria-label="Aplicar e voltar" onClick={()=>exit(active,true)}>{glyph('Check')}<span>Aplicar</span></button>:<span/>}
      </div>
      <nav aria-label="Ferramentas do cálculo">{Object.entries(pages).map(([k,title])=>
        <button key={k} aria-pressed={k===page} onClick={()=>change(k as Page)}>{glyph(destinations[k as Page][0])}{title}</button>)}</nav>
      <dialog className="tool-sheet" ref={chooser} aria-labelledby="tool-heading">
        <div><h2 id="tool-heading">Ferramentas</h2>
        <button type="button" aria-label="Fechar ferramentas" onClick={()=>chooser.current?.close()}>{glyph('X')}</button></div>
        {Object.entries(pages).map(([key,title])=>{
          const [icon,hint]=destinations[key as Page]
          return <button key={key} type="button" aria-pressed={key===page} onClick={()=>{
            chooser.current?.close()
            change(key as Page)
          }}>{glyph(icon)}<span>{title}<small>{hint}</small></span>{glyph(key===page?'Check':'ChevronRight')}</button>
        })}
      </dialog>
      {changed&&<p role="status">Resultados desatualizados · prévia em edição. Aplique e recalcule.</p>}
    </div>
    <div className="surface" onClick={e=>{
      const anchor=(e.target as HTMLElement).closest('a')
      if(anchor?.getAttribute('href')==='#simulador-oferta'){e.preventDefault();change('offer')}
    }}>
      <div hidden={page!=='finance'}><FinancialPlan key={active.calculationId} active={active} allocate={setAllocation}/></div>
      {page==='budget'&&<>
        <label>Mês de referência<input type="month" value={active.competence||''} onChange={e=>update({...active,competence:e.target.value||null})}/></label>
        <PlanningDashboard selection={inputField(fields,'dashboardScenarioId')} expenses={inputField(fields,'fixedExpensesByScenario')}
          operating={{ethanol:fuel[0].ethanol,maintenance:maintenance[0],veiculo:active.inputs.veiculo}} projections={inputField(fields,'projectionsByContext')}
          usageExpenses={inputField(fields,'usageExpensesByScenario')} competence={active.competence} offer={offer[0]} onSelectOfferContext={setContext}/>
      </>}
      {page==='offer'&&<OfferSimulator state={offer} competence={active.competence}/>}
      {page==='flow'&&<OfferFlowProjection week={active.inputs.projectionsByContext[offer[0].contextId]?.week} state={inputField(offer,'flowByContext')} contextId={offer[0].contextId}/>}
      {page==='fuel'&&<>{active.inputs.veiculo&&<p>Comparação independente. Para alterar a energia do orçamento, edite o veículo no Resumo.</p>}<EthanolPreview state={inputField(fuel,'ethanol')}/><FuelComparison state={fuel}/></>}
      {page==='maintenance'&&<MaintenancePreview {...editor}/>}
      <div hidden={page!=='files'}>
        <h2>Cálculos neste navegador</h2>
        <p>Novo, Abrir e Salvar JSON ficam na barra principal. O plano gerencial tem arquivo próprio em Reservas. Na abertura de arquivos antigos, a jornada de 3 h passa a 4 h. Recalcule após aplicar.</p>
        <details><summary>Importar com prévia detalhada e opção de desfazer</summary>
          <CalculationFileImport active={active} maxBytes={maxCalculationFileBytes} onImport={load}/>
        </details>
        <SavedCalculations active={active} storage={catalog} onOpen={load}/>
      </div>
    </div>
  </>
}
function setAllocation(next:Allocation|undefined){allocation=next}

/** A raiz persiste para manter hipóteses gerenciais na sessão. */
export function openTools(host:HTMLElement,active:CalculationDocument,start:Page,exit:Exit){
  if(!area){
    area=createRoot(host)
    flushSync(()=>area!.render(<Workspace initial={active} start={start} exit={exit}/>))
  }else flushSync(()=>enter(active,start))
}
export function showGuide(host:HTMLElement,active:CalculationDocument,details=false){
  report?.unmount()
  report=createRoot(host)
  flushSync(()=>report!.render(<RideReport key={++version} active={active} allocation={allocation} details={details} compact/>))
}
export function convert(host:HTMLElement,apply:(v:string)=>void){
  const root=createRoot(host)
  root.render(<SalaryTool apply={apply}/>)
  return ()=>root.unmount()
}

/** Um diálogo para os dois pontos de entrada do planejador. */
let credits:Root|undefined
export function about(host:HTMLElement) {
  if(!credits){
    credits=createRoot(host)
    flushSync(()=>credits!.render(<About/>))
  }
  openAbout()
}
