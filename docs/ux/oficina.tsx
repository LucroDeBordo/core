/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-020 · _RCF/gestao.md
 */
import {About,openAbout} from '../../src/components/About'
import {createRoot, type Root} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {useRef,useState} from 'react'
import {MaintenancePreview} from '../../src/App'
import {PlanningDashboard} from '../../src/components/PlanningDashboard'
import {OfferFlowProjection} from '../../src/components/OfferFlowProjection'
import {OfferSimulator} from '../../src/components/OfferSimulator'
import {EthanolPreview} from '../../src/components/EthanolPreview'
import {FuelComparison} from '../../src/components/FuelComparison'
import {CalculationFileImport} from '../../src/components/CalculationFileImport'
import {maxCalculationFileBytes} from '../../src/calculation-file'
import {SavedCalculations} from '../../src/components/SavedCalculations'
import {FinancialPlan,SalaryTool} from '../../src/components/FinancialPlan'
import {RideReport,type Allocation} from './leitura'
import {activate,type Grid} from './catalogo'
import {inputField} from '../../src/components/input-state'
import type {CalculationDocument} from '../../src/calculation-file'
export * from './modelo'

/** O prefixo separa a coleção de demonstração mesmo em uma origem compartilhada. */
const prefix='estudo-ft020:'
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
function glyph(name:string){
  return <svg className="icon" aria-hidden="true"><use href={'#'+name}/></svg>
}
type Exit=(doc:CalculationDocument,changed:boolean)=>void
let area:Root|undefined, report:Root|undefined, allocation:Allocation|undefined
let version=0
let enter:(doc:CalculationDocument,page:Page)=>void

/** Os editores compartilham o rascunho da demonstração, com aplicação explícita ao sair. */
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
          operating={{ethanol:fuel[0].ethanol,maintenance:maintenance[0]}} projections={inputField(fields,'projectionsByContext')}
          usageExpenses={inputField(fields,'usageExpensesByScenario')} competence={active.competence} offer={offer[0]} onSelectOfferContext={setContext}/>
      </>}
      {page==='offer'&&<OfferSimulator state={offer} competence={active.competence}/>}
      {page==='flow'&&<OfferFlowProjection state={inputField(offer,'flowByContext')} contextId={offer[0].contextId}/>}
      {page==='fuel'&&<><EthanolPreview state={inputField(fuel,'ethanol')}/><FuelComparison state={fuel}/></>}
      {page==='maintenance'&&<MaintenancePreview draft={maintenance[0]} legacySession={false} notice="" edit={change=>maintenance[1](prev=>({...prev,...change}))}/>}
      <div hidden={page!=='files'}>
        <h2>Cálculos neste navegador</h2>
        <p>Acervo exclusivo do protótipo. Novo, Abrir e Salvar JSON ficam na barra principal. O plano gerencial tem arquivo próprio em Reservas. Na abertura de arquivos antigos, a jornada de 3 h passa a 4 h. Recalcule após aplicar.</p>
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

/** Um diálogo para os dois pontos de entrada do estudo. */
let credits:Root|undefined
export function about(host:HTMLElement) {
  if(!credits){
    credits=createRoot(host)
    flushSync(()=>credits!.render(<About study/>))
  }
  openAbout()
}
