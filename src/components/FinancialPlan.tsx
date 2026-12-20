/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-020 · _RCF/gestao.md
 */
import type { Allocation } from './RideReport'
import { useEffect, useState, type ReactNode } from 'react'
import { combined, currentMonth, evaluate, minimum, money, numberOf, sources, type Plan, type Reference } from '../domain/management'
import { cenarios, projetar } from './plan-snapshot'
import { offerContexts } from './offer-context'
import type { CalculationDocument } from '../calculation-file'

const choices = {none:'Fora da simulação', pf:'Pessoa física · IRPF mensal', mei:'MEI comum',cargo:'MEI caminhoneiro',sn:'Simples Nacional',real:'Lucro real',presumed:'Lucro presumido',manual:'Personalizado · IR informado'}
const cover = {life:'Seguro de vida',accident:'Acidentes pessoais',pension:'Aposentadoria',risk:'Imprevisto específico'}
const guidance = {
  life:'Compare o capital contratado com dívidas e dependentes. Informe só o prêmio adicional.',
  accident:'Verifique exclusões, atividade profissional e invalidez já coberta no seguro de vida.',
  pension:'Separe a meta de longo prazo do caixa emergencial. Considere o prazo e o benefício previdenciário esperado.',
  risk:'Exemplo de risco distinto é a franquia de um equipamento essencial. Divida a lacuna pelo prazo. Não repita manutenção, seguro ou fundo.'
}
function source(id:keyof typeof sources, text:string) {
  return <a target="_blank" rel="noreferrer" href={sources[id]}>{text} ↗</a>
}

/** Mantém separadas as referências verificadas online e a alternativa documental. */
export function useWage() {
  const [ref,setRef]=useState<Reference>()
  const [notice,say]=useState('')
  const [busy,setBusy]=useState(false)
  const valid=ref?.month===currentMonth()
  const wage=valid?ref?.amount:undefined
  async function read(){
    setBusy(true)
    say('Consultando o Banco Central…')
    try {setRef(await minimum());say('Consulta concluída.')}
    catch {say('Sem confirmação do mês pelo BCB. Use reais ou a referência documental identificada abaixo.')}
    finally {setBusy(false)}
  }
  const controls=<div className="minimum-guide">
    <strong>Salário mínimo nacional</strong>
    <p>{wage&&ref?<>{money(numberOf(wage,'mínimo'))} · {ref.month} · {ref.checked?'BCB, consultado em '+new Date(ref.checked).toLocaleString('pt-BR'):'Referência documental de 2026 · sem consulta ao vivo'}</>:'Sem valor selecionado. 50% equivale a meio salário e 100% a um salário.'}</p>
    <button type="button" disabled={busy} onClick={read}>Consultar mínimo atual</button>{' '}
    {currentMonth().startsWith('2026-')&&<button type="button" disabled={busy} onClick={()=>{say('Referência offline selecionada.');setRef({month:currentMonth(),amount:'1621.00',checked:''})}}>Usar R$ 1.621,00 de 2026</button>}
    <small role="status">{notice}</small>
    <small>A consulta não envia o orçamento. {source('bcb','BCB · SGS 1619')} · {source('inss','Tabela do INSS')}</small>
  </div>
  return {wage,controls}
}

/** Conversão explícita para campos do orçamento que armazenam reais nominais. */
export function SalaryTool({apply}:{apply:(value:string)=>void}){
  const {wage,controls}=useWage()
  const [brl,setBrl]=useState('')
  const [share,setShare]=useState('')
  let result
  try{result=combined(brl,share,wage,'valor')}catch{/* Aguardar entrada válida. */}
  const amount=result?.toFixed(2).replace('.',',')
  return <div className="finance conversion">{controls}
    <label>Parte em reais<input inputMode="decimal" value={brl} onChange={e=>setBrl(e.target.value)} /></label>
    <label>Parte em % do mínimo<input inputMode="decimal" value={share} onChange={e=>setShare(e.target.value)} /></label>
    <small>O valor adotado fica fixo em reais. Exemplo de composição para 2026: R$ 100 + 50% = R$ 910,50.</small>
    <button type="button" disabled={!amount} onClick={()=>amount&&apply(amount)}>{amount?'Usar R$ '+amount:'Informe um valor válido'}</button>
  </div>
}

/** Simulação livre ou ligada à projeção atual. Nunca grava sugestões como despesas. */
export function FinancialPlan({active,allocate}:{active:CalculationDocument;allocate?:(value:Allocation|undefined)=>void}){
  const [p,set]=useState<Plan>({})
  const {wage,controls}=useWage()
  const [reviewed,review]=useState('')
  const [message,say]=useState('')
  const put=(key:string,value:string)=>{set(prev=>({...prev,[key]:value}));review('')}
  const context=offerContexts.find(c=>c.id===active.inputs.offer.contextId)
  const selected=active.inputs.dashboardScenarioId
  const linked=p.source==='budget'
  const snapshot=linked&&context&&(!selected||selected===context.scenarioId)
    ?projetar(active,cenarios.findIndex(c=>c.id===context.scenarioId),context.id):null
  const month=linked?active.competence||'':p.month||''
  const values=linked&&snapshot?.status==='ready'?{...p,month,
    costs:snapshot.total.replaceAll('.',''),revenue:snapshot.receita.replaceAll('.',''),costsPct:'',revenuePct:''}:p
  const stamp=JSON.stringify([p,wage,linked?active:null])
  const yes=(key:string)=>p[key]==='yes'
  const toggle=(key:string,label:string)=><label className="finance-switch"><input type="checkbox" checked={yes(key)} onChange={e=>put(key,e.target.checked?'yes':'no')}/>{label}</label>
  function select(key:string,label:string,options:Record<string,string>){
    return <label>{label}<select value={p[key]||''} onChange={e=>put(key,e.target.value)}>
      <option value="">Selecionar…</option>
      {Object.entries(options).map(([id,title])=><option key={id} value={id}>{title}</option>)}
    </select></label>
  }
  function input(key:string,label:string,hint?:ReactNode,kind='decimal'){
    return <label>{label}<input value={p[key]||''} type={kind==='month'?'month':'text'} inputMode={kind==='decimal'?'decimal':undefined}
      maxLength={kind==='text'?160:16} onChange={e=>put(key,e.target.value)}/>{hint&&<small>{hint}</small>}</label>
  }
  function amount(key:string,label:string,hint?:ReactNode) {
    let preview=''
    if(p[key+'Pct']) try { preview=money(combined(p[key],p[key+'Pct'],wage,label)) }
      catch {preview='Confira o valor e o mínimo selecionado.'}
    return <div className="finance-value">{input(key,label+' (R$)')}
      <details open={p[key+'Pct']?true:undefined}><summary>+ % do mínimo</summary>
        {input(key+'Pct',label+' (% do mínimo)')}<output>{preview}</output>
      </details>{hint&&<small>{hint}</small>}</div>
  }
  const mei=['mei','cargo'].includes(p.regime)
  const ir=['manual','pf','real','presumed'].includes(p.regime)
  let result, reason=''
  try {
    if(!['budget','free'].includes(p.source)) throw Error('Escolha a origem dos valores para começar.')
    if(linked&&snapshot?.status!=='ready') throw Error('Selecione um contexto com projeção completa no orçamento ou use valores independentes.')
    result=evaluate(values,wage)
  } catch(e) {reason=(e as Error).message}
  const ready=Boolean(result&&stamp===reviewed)
  const uncovered=result?.exposure
  const include=linked&&ready&&yes('report')
  const amountToAdd=include?result!.total.plus(combined(values.commitments,values.commitmentsPct,wage,'compromissos')).toFixed(2):''
  const allocationStamp=include?JSON.stringify(active):''
  const outstanding=include?result!.exposure.toFixed(2):''
  useEffect(()=>{
    allocate?.(allocationStamp?{stamp:allocationStamp,amount:amountToAdd,exposure:outstanding}:undefined)
  },[allocate,allocationStamp,amountToAdd,outstanding])
  const names=context?[...(active.inputs.fixedExpensesByScenario[context.scenarioId]||[]),...(active.inputs.usageExpensesByScenario[context.scenarioId]||[])].filter(r=>r.enabled&&!r.archived).map(r=>r.name):[]
  const detail=(title:string,content:ReactNode)=><details className="finance-block"><summary>{title}</summary><div>{content}</div></details>
  return <section className="finance" id="gestao" aria-labelledby="finance-title">
    <p className="finance-eyebrow">Planejamento mensal · Opcional</p>
    <h2 id="finance-title" tabIndex={-1}>Reservas e provisões</h2>
    <p>Quanto fica disponível depois de proteger o caixa? Simule sem alterar o orçamento. Reserva é dinheiro separado, não uma despesa paga.</p>
    {controls}
    {select('source','Origem dos valores',{free:'Qualquer atividade · informar valores',budget:'Usar o orçamento selecionado'})}
    {linked?<div className="finance-note">{context?.label||'Contexto pendente'} · {month||'Mês pendente'}
      {snapshot?.status==='ready'&&<><p>Repasse R$ {snapshot.receita} · custos R$ {snapshot.total} · encargos R$ {snapshot.parcelas[5]} e imposto simulado R$ {snapshot.parcelas[6]} já no total.</p>
        <p>Cadastros ativos para conferir, sujeitos às exclusões do orçamento: {names.join(', ')||'nenhum'}.</p></>}</div>:
      <>{input('month','Competência',undefined,'month')}
      {amount('revenue','Receita disponível','Use o que entra no caixa após retenções. A base fiscal é informada separadamente.')}
      {amount('costs','Custos do mês','Inclua despesas operacionais e provisões já lançadas uma única vez.')}</>}
    {amount('commitments','Compromissos adicionais','Parcelas a vencer ainda fora dos custos. Informe 0 se não houver.')}
    {p.source==='budget'&&snapshot?.status==='ready'&&<small>Revise os parâmetros antes de adicionar um tributo já presente na projeção. Para retirar uma provisão, desative a opção e confira a cobertura restante.</small>}
    {detail('01 · Tributos e imposto de renda',<>
      {select('regime','Tratamento tributário',choices)}
      <small>Brasil · 2026. Confirme o enquadramento, as bases e as retenções com a contabilidade. A simulação não apura todos os tributos nem substitui a declaração.</small>
      {p.regime==='none'&&<p className="finance-warn">Sem tributos calculados. A sobra pode estar superestimada. A opção personalizada permite provisionar o IR.</p>}
      {p.regime==='pf'&&<>
        {amount('income','Rendimento tributável mensal','Antes de deduções. Não presuma que o faturamento ou o repasse seja integralmente tributável.')}
        {select('deduction','Dedução exclusiva',{simple:'Simplificada · R$ 607,20',legal:'Deduções legais informadas'})}
        {p.deduction==='legal'&&amount('deduct','Total dedutível legal')}
        <p>Compare as deduções sem somá-las. Incidência ordinária mensal. Múltiplas fontes, ajuste anual, altas rendas, dividendos e rendimentos especiais exigem revisão. {source('s1','Tabela progressiva e redução')}</p>
        <small>Até R$ 5.000 de rendimento, redução limitada a R$ 312,89. Até R$ 7.350, redução de R$ 978,62 menos 0,133145 × rendimento. Acima, sem redução. Limite pelo imposto calculado.</small>
      </>}
      {mei&&<>
        {select('incidence','Incidência confirmada',{iss:'ISS · R$ 5',icms:'ICMS · R$ 1',both:'Ambos · R$ 6',neither:'Nenhum dos dois'})}
        <p>DAS com {p.regime==='cargo'?'12% do mínimo apenas para transportador autônomo de cargas enquadrado':'5% do mínimo'} + incidências. {source('mei','PGMEI')}</p>
      </>}
      {p.regime==='sn'&&<>
        {amount('base','Receita mensal segregada')}
        {input('effective','Alíquota efetiva aplicável (%)','Receita × taxa efetiva. Em regra, (RBT12 × alíquota nominal − parcela a deduzir) ÷ RBT12. Confira anexo, fator R, retenções e exceções no PGDAS-D.')}
        <p>Simule uma faixa de receita homogênea. IRPJ já integrado ao DAS. Avalie separadamente eventual IR pessoal. {source('sn','Simples Nacional')}</p>
      </>}
      {['real','presumed'].includes(p.regime)&&<>
        {amount('base','Base fiscal do período já apurada','Use o lucro fiscal ajustado ou a base presumida apurada por atividade. Não use faturamento bruto.')}
        {input('span','Meses do período','Trimestre completo = 3. IRPJ geral de 15% + 10% sobre o excedente de R$ 20 mil por mês. Divida o total pelos meses.')}
        <p>Confira CSLL, tributos sobre consumo e regras especiais à parte. {source('pj','IRPJ')}</p>
      </>}
      {p.regime==='manual'&&amount('manual','IR mensal estimado antes de retenções')}
      {ir&&<>
        {amount('irCovered','IR retido ou já coberto','Somente a parte deste imposto que já reduziu o caixa. Informe 0 se não houver.')}
        {select('mode','Provisão do IR restante',{full:'Integral',hybrid:'Híbrida · separar em duas partes',skip:'Simular sem descontar o restante'})}
        {p.mode==='hybrid'&&<>{input('direct','Provisão direta (%)')}{input('buffer','Reserva sobre o restante (%)','Exemplo: 50% direto e 50% do restante cobrem 75% do total.')}</>}
        {p.mode&&p.mode!=='full'&&<p className="finance-warn">Há risco de faltar dinheiro na cobrança, com juros e multa em caso de atraso. Separar dinheiro não quita o imposto. Compare com a opção integral.</p>}
      </>}
      {toggle('additional','Incluir outros tributos apurados')}
      {yes('additional')&&amount('other','Outros tributos mensais brutos','Exclua IR tratado acima e o que já integra o DAS.')}
      {(mei||p.regime==='sn'||yes('additional'))&&amount('taxCovered','Parte já coberta destes tributos','Registre 0 se nada estiver no orçamento.')}
    </>)}
    {detail('02 · INSS, seguros e aposentadoria',<>
      {select('social','Contribuição previdenciária',{none:mei?'Já no DAS':'Sem contribuição adicional',simple:'Individual simplificado · 11%',normal:'Individual normal · 20%',custom:'Valor informado'})}
      <p>O simplificado usa um mínimo para quem trabalha por conta própria e atende às condições do plano, com limitações previdenciárias. Para retenção por empresa, emprego ou múltiplos vínculos, use o valor apurado. {source('inss','INSS')}</p>
      {p.social==='normal'&&amount('socialBase','Salário de contribuição','R$ 1.621,00 a R$ 8.475,55 em 2026.')}
      {p.social==='custom'&&amount('socialAmount','INSS devido')}
      {p.social&&p.social!=='none'&&amount('socialCovered','INSS já coberto','Informe 0 se não houver.')}
      {Object.entries(cover).map(([key,title])=><div key={key}>{toggle(key+'On',title)}
        <small>{guidance[key as keyof typeof guidance]}</small>
        {yes(key+'On')&&<>{key==='risk'&&input('reason','Justificativa da cobertura adicional',undefined,'text')}{amount(key,title+' · adicional mensal')}</>}
      </div>)}
      {source('seg','Coberturas e limites · SUSEP')}
    </>)}
    {detail('03 · Fundo de continuidade',<>
      {toggle('fund','Planejar fundo de reserva')}
      <p>Considere sazonalidade e tempo para recuperar a receita. A {source('res','CVM')} sugere 6 a 12 meses para finanças pessoais. Para o negócio, simule o prazo adequado ao risco e priorize liquidez.</p>
      {yes('fund')&&<>
        {amount('essential','Parcela essencial dos custos e compromissos','O que ainda vence se a receita parar. Não será deduzido novamente.')}
        {input('duration','Meses de cobertura')}{amount('saved','Fundo já disponível')}{input('deadline','Prazo para formar o fundo (meses)')}
        <small>Meta = essenciais × cobertura. A falta dividida pelo prazo fica limitada à sobra após demais provisões e exposição de IR.</small>
        {toggle('override','Escolher outro aporte mensal')}{yes('override')&&amount('deposit','Aporte escolhido')}
      </>}
    </>)}
    <div className="finance-summary" aria-live="polite">
      {reason&&<p>{reason}</p>}
      {result&&<>
        <h3>{ready?'Simulação revisada':'Prévia · confira as coberturas'}</h3>
        {result.notes.map(note=><p key={note}>{note}</p>)}
        {yes('fund')&&<p>Meta {money(result.target)} · faltam {money(result.gap)}. Para atingir o prazo, {money(result.ideal)}/mês. Sugestão pelo caixa: {money(result.suggested)}/mês.</p>}
        <dl>{([['Saldo antes das provisões',result.before],...result.rows,['Total a separar',result.total]] as typeof result.rows)
          .map(([name,v])=><div key={name}><dt>{name}</dt><dd>{money(v)}</dd></div>)}</dl>
        {ir&&<p className={uncovered?.gt(0)?'finance-warn':''}>IR descoberto {money(result.exposure)} · saldo com cobertura integral {money(result.free.minus(result.exposure))}. Provisão não comprova pagamento ou conformidade fiscal.</p>}
        {p.regime==='none'&&<p>Tributos fora da simulação, exceto adicionais informados.</p>}
        {linked&&allocate&&toggle('report','Comparar no relatório com estes aportes e compromissos após a revisão')}
        <label className="finance-switch"><input type="checkbox" checked={!!ready} onChange={e=>review(e.target.checked?stamp:'')}/>Conferi incidência, retenções e despesas para evitar duplicidade.</label>
        {ready?<strong>{result.free.lt(0)?'Falta no caixa':'Saldo livre simulado'} · {money(result.free.abs())}</strong>:<small>Confira antes de exibir o saldo. Ao alterar dados, revise novamente.</small>}
        {result.free.lt(0)&&<p>Revise o prazo, compromissos e aportes opcionais. Não trate obrigações como dispensadas.</p>}
      </>}
    </div>
    {detail('Guardar ou recuperar o plano',<>
      <p>As hipóteses ficam nesta sessão. O arquivo gerencial é separado do cálculo v16. Ao reabrir, confira o orçamento vinculado e selecione novamente o mínimo.</p>
      <button type="button" onClick={()=>{
        const link=document.createElement('a')
        link.href=URL.createObjectURL(new Blob([JSON.stringify({format:'gestao-1',fields:p,month,wage})],{type:'application/json'}))
        link.download='plano-gerencial.json'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),1500)
      }}>Salvar plano</button>
      <label>Abrir plano<input type="file" accept=".json" onChange={async e=>{
        const file=e.target.files?.[0]
        e.target.value=''
        if(!file)return
        try{
          if(file.size>32000)throw Error()
          const parsed=JSON.parse(await file.text())
          const data=parsed.fields
          if(parsed.format!=='gestao-1'||!data||typeof data!=='object'||Array.isArray(data)||
            !Object.entries(data).every(([k,v])=>/^[a-z][a-zA-Z]{0,32}$/.test(k)&&typeof v==='string'&&v.length<=160))throw Error()
          if(window.confirm('Substituir o plano atual? Confira o mês e a origem dos valores antes de usar.')){
            set(data);review('');say('Plano aberto. Confira os valores e o mínimo antes de usar.')
          }
        }catch{say('Plano inválido. As entradas foram mantidas.')}
      }}/></label><p role="status">{message}</p>
    </>)}
  </section>
}

/** Atalho de composição reutilizado em lançamentos nominais. */
export function SalaryEntry({apply,label,tip}:{apply:(value:string)=>void;label:string;tip:string}){
  const [open,show]=useState(false)
  return <details className="salary-entry" open={open} onToggle={e=>show(e.currentTarget.open)}>
    <summary>{label} · usar % do mínimo</summary>
    <small>{tip}</small>
    {open&&<SalaryTool apply={v=>{apply(v);show(false)}}/>}
  </details>
}
