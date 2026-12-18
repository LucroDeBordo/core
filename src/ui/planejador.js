/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-034 · _RCF/evolucao.md
 */
/** Uma instância por página. O acesso libera a primeira projeção. */
export function montar(Motor){
/* MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/jcempro/uber · FT-018 · _RCF/prototipo-responsivo.md */

const el = id => document.getElementById(id);
const icone = Motor.icone;
const destinos = {resumo:"Resumo do mês", jornadas:"Comparar jornadas", custos:"Custos do mês", relatorio:"Relatório mensal"};
const destino = () => Object.hasOwn(destinos,location.hash.slice(1)) ? location.hash.slice(1) : "resumo";
let grade=Motor.defaults();
grade.cycle={km:"10",minutes:"30"};
const duracao=h=>String(h.value).replace(".",",");
const nomes = ["Combustível","Fixos e recorrentes","Variáveis","Dízimo","Extraordinárias","Encargos fixos","Imposto simulado","Manutenção vinculada","Retorno"];
const perfil = () => el("perfil").selectedIndex;
const jornada = () => el("horas").selectedIndex;
const objetivo = () => el("objetivo").selectedIndex;
const cenario = () => Motor.cenarios[perfil()];
const reais = valor => valor == null ? "Pendente" : "R$ " + valor;
const monetario = new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
const numero = texto => Number(String(texto).replaceAll(".","").replace(",","."));
const moeda = valor => monetario.format(Number(String(valor).replace(",",".")));
/** Nenhum texto carregado do arquivo é interpretado como marcação. */
const esc = x => String(x ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/** Localiza a identidade real sem depender da posição na lista de contextos. */
function contexto(j=jornada(),o=objetivo(),p=perfil()) {
  return Motor.contextos.find(c=>c.scenarioId===Motor.cenarios[p].id &&
    c.scheduleId===grade.hours[j].id &&
    c.objectiveId===grade.goals[o].id).id;
}
/** Cria uma projeção editável sem presumir despesas não cadastradas. */
function inicial() {
  return {...Motor.emptyMonthlyProjection,extraordinary:"0",fixedTaxes:"0",taxMode:"off",taxPercent:"0",
    sources:{ethanol:{enabled:true,counted:"0"}},excludedGroups:{fixed:true,usage:true,returns:true}};
}
/** Cenários fictícios separados por identidade, com o mesmo caso de referência a 6 h/dia. */
function amostra() {
  const doc=Motor.newCalculationDocument(), x=doc.inputs;
  doc.competence="2026-12";
  x.grid=grade;
  x.fuel.ethanol.price="4,00";
  x.dashboardScenarioId=Motor.cenarios[1].id;
  x.offer.contextId=contexto(1,1,1);
  const valores=[[[3020,118],[5460,239],[6580,312],[7700,374]],[[2560,125],[4820,250],[5940,335],[7060,412]],[[2110,137],[3950,267],[4830,370],[5710,455]]];
  Motor.cenarios.forEach((c,p)=>{
    x.fixedExpensesByScenario[c.id]=[["Seguro","275"],["Financiamento","550"],["Lavagem · Recorrente","105"],["Plano de dados · Recorrente","80"]]
      .map(([name,amount])=>({id:Motor.newPlannerId(),name,amount,period:"month",enabled:true,archived:false}));
    x.usageExpensesByScenario[c.id]=[{id:Motor.newPlannerId(),name:"Reserva de manutenção",unit:"km",
      valuesByUnit:{km:{rate:"0,30",quantity:["1400","1620","1750"][p]}},enabled:true,archived:false}];
    valores[p].forEach(([r,l],j)=>{
      for(const o of grade.goals.keys()) {
        const id=contexto(j,o,p);
        x.offer.flowByContext[id]={offers:"6",rating:"90",zone:"85",green:"65",occupancy:"75",
          pickup:"5",trip:"13",reposition:"4",other:"3",zoneBasis:"conditional",greenBasis:"conditional",
          zoneAssumption:"Exemplo fictício",greenAssumption:"Exemplo fictício",monthlyLostDays:"2",averageDriverPayout:""};
        x.projectionsByContext[id]={...inicial(),revenue:String(r),
        assumption:"Exemplo fictício de repasse mensal ao motorista",totalDistanceKm:String(l*68/10).replace(".",","),
        excludedGroups:{returns:true}};
      }
    });
  });
  return doc;
}
let analitico=false;
let doc, origem="Exemplo fictício", pendente=false;
const dados = () => doc.inputs;
const atual = () => dados().projectionsByContext[contexto()];
const mes = () => doc.competence ? new Intl.DateTimeFormat("pt-BR",{month:"long",year:"numeric"}).format(new Date(doc.competence+"-01T12:00:00")) : "Mês pendente";
const resumoContexto = () => `${cenario().name} · ${duracao(grade.hours[jornada()])} h/d · ${Motor.label(grade.goals[objetivo()].value)}`;
/** Mostra faltas e sobras com palavras, sem depender da cor. */
function situacao(saldo,sinal=numero(saldo)) {
  if(saldo==null) return "Meta pendente";
  if(sinal===0) return "Na meta";
  return (sinal>0?"Sobra ":"Falta ")+reais(saldo.replace("-",""));
}
/** Uma versão da seleção alimenta o cartão, as metas e o papel. */
function matriz(fonte=doc) {
  return grade.hours.map((_,j)=>grade.goals.map((_,o)=>Motor.projetar(fonte,perfil(),contexto(j,o))));
}
let resultados;
/** Mantém os números essenciais à vista, reservando a ajuda para a definição. */
function destaque(d) {
  const saldo = d.sinal;
  return `<section class="hero">
    <div class="scene">
      <div class="concept">${pendente ? "Prévia · Lucro líquido" : "Lucro líquido projetado"}
        <span class="hint">
          <button class="square" data-open="ajuda" aria-haspopup="dialog" aria-label="Entender o lucro líquido" aria-describedby="tip">${icone("CircleHelp")}</button>
          <span id="tip" role="tooltip">Repasse do mês menos custos e dízimo. Toque para ver a conta.</span>
        </span>
      </div>
      <strong class="profit">${reais(d.lucro)}</strong>
      <p class="balance ${saldo < 0 ? "low" : ""}">${icone(saldo < 0 ? "CircleMinus" : "CircleCheck")}${d.saldo==null ? "Verifique a referência salarial" : saldo === 0 ? "Meta atingida" : reais(d.saldo.replace("-","")) + (saldo < 0 ? " abaixo" : " acima") + " da meta"}</p>
      <p class="target">Meta de ${Motor.label(grade.goals[objetivo()].value)} · ${reais(d.meta)}</p>
    </div>
    <div class="stats">
      <div>${icone("TrendingUp")}Repasse<strong>${reais(d.receita)}</strong></div>
      <div>${icone("TrendingDown")}Custos<strong>${reais(d.total)}</strong></div>
      <div>${icone("Percent")}Margem<strong>${d.margem==null?"Indefinida":d.margem+"%"}</strong></div>
    </div>
  </section>`;
}


/** Compara cada objetivo com sua própria projeção, inclusive se faltar um dos pares. */
function comparacao(lista, resumo) {
  return `<section class="card comparison">
    <div class="row"><h2>${resumo?"Comparar jornadas":"Objetivos mensais"}</h2>
    ${resumo?'<a href="#jornadas">Ver detalhes '+icone("ArrowRight")+'</a>':acao("cenarios","Gerenciar","SlidersHorizontal","text")}</div>
    <p>Lucro para ${Motor.label(grade.goals[objetivo()].value)} e saldo por meta.</p>
    ${lista.map((par,j)=>`<button class="matrix" data-choice="${j}" aria-pressed="${j===jornada()}">
      <b>${icone(j===jornada()?"CircleCheck":"Clock3")}${duracao(grade.hours[j])} h/dia</b>
      <strong><small>Lucro líquido</small>${reais(par[objetivo()].lucro)}</strong>
      <span class="goal-list">${par.map((r,i)=>`<span class="${r.saldo==null?"":r.sinal>=0?"good":"bad"}"><small>${Motor.label(grade.goals[i].value)}</small>${r.status==="ready"?situacao(r.saldo,r.sinal):"Sem dados"}</span>`).join("")}</span>
    </button>`).join("")}
    ${resumo?"":"<p>Selecione a jornada e a meta no topo para editar suas premissas. Os custos cadastrados pertencem ao perfil.</p>"}</section>`;
}
/** Identifica as rubricas incluídas, sem confundir zero com exclusão. */
function parcelas(d) {
  const x=atual(),sem=x.excludedGroups||{};
  const inclui=[x.sources?.ethanol?.enabled,!sem.fixed,!sem.usage,x.titheEnabled,!sem.extraordinary,
    !sem.fixedTaxes,x.taxMode==="on",x.sources?.maintenance?.enabled,!sem.returns];
  return d.parcelas.map((valor,i)=>({nome:nomes[i],valor,i,incluida:inclui[i]}));
}
/** Mantém legenda e total legíveis quando não há deduções positivas. */
function custos(d) {
  let inicio=0;
  const itens=parcelas(d).filter(r=>r.incluida && numero(r.valor)>0);
  const arcos=itens.map(({valor,i})=>{
    const parte=100*numero(valor)/numero(d.total);
    const arco=`<circle pathLength="100" cx="60" cy="60" r="52" stroke="var(--c${i})"
      stroke-dasharray="${parte} ${100-parte}" stroke-dashoffset="${-inicio}"/>`;
    inicio+=parte;
    return arco;
  });
  return `<section class="card costs">
    <div class="row"><h2>Custos do mês</h2><a href="#custos">Editar ${icone("ArrowRight")}</a></div>
    <div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true">${arcos.join("")}</svg><div>Total<strong>${reais(d.total)}</strong></div></div>
    ${itens.map(({nome,valor,i})=>`<div class="item"><i style="background:var(--c${i})"></i>${nome}<b>${reais(valor)}</b></div>`).join("")}
    ${acao("incluir","Adicionar custo","Plus","secondary")}</section>`;
}
/** Acesso direto à fonte compartilhada por todos os perfis. */
function veiculo() {
  const e=dados().fuel.ethanol;
  return `<section class="card vehicle"><div class="row"><h2>${icone("CarFront")}Toyota Yaris</h2>
    ${acao("veiculo","Editar","Pencil","text")}</div><p>Etanol · ${esc(e.price||"—")} R$/L · ${esc(e.efficiency||"—")} km/L</p></section>`;
}
/** Composição impressa a partir do resultado confirmado, sem campos interativos. */
function relatorio(d) {
  const x=atual(),e=dados().fuel.ethanol;
  const linhas=parcelas(d);
  const extras=x.excludedGroups?.extraordinary?{}:x.extraordinaryByMonth?.[doc.competence]||{};
  return `<div class="letterhead">${icone("Route")}Planejador <small>${origem} · ${mes()}</small></div>
    <h2>Orçamento mensal</h2><p>${resumoContexto()} · S = ${moeda(grade.salary.amount)} (${grade.salary.month})</p>
    <div class="result">Lucro líquido projetado <strong>${reais(d.lucro)}</strong></div>
    <p>${d.margem==null?"Margem indefinida":'Margem de '+d.margem+'%'} sobre o repasse projetado ao motorista. ${analitico?"Meta · "+reais(d.meta)+" · "+situacao(d.saldo,d.sinal):""}</p>
    <div class="sheet-grid"><table><caption>Composição do resultado</caption><thead><tr><th>Item</th><th>Valor mensal</th></tr></thead>
      <tbody><tr><th scope="row">Repasse projetado</th><td>${reais(d.receita)}</td></tr>
      ${linhas.filter(r=>r.incluida).map(r=>`<tr><th scope="row">${r.nome}</th><td>${reais(r.valor)}</td></tr>`).join("")}
      <tr><th scope="row">Total de deduções</th><td>${reais(d.total)}</td></tr></tbody></table>
    <div id="limites-corrida"></div></div>
    <h3>Premissas da simulação</h3><p>${esc(x.assumption)} · ${esc(x.totalDistanceKm||"—")} km no mês.</p>
    ${x.sources?.ethanol?.enabled?`<p>Etanol a ${esc(e.price)} R$/L · Consumo de ${esc(e.efficiency)} km/L.</p>`:""}
    ${Object.entries(extras).filter(([,a])=>a.enabled).map(([key,a])=>`<p>${Motor.extraordinaryLabels[key]} · ${esc(a.basis)} · R$ ${esc(a.amount)} previstos, R$ ${esc(a.covered)} cobertos.</p>`).join("")}
    <p>Fora do cálculo · ${linhas.filter(r=>!r.incluida).map(r=>r.nome).join(", ")||"nenhum grupo"}.</p>
    <p class="note">Estimativas condicionais. Pendências podem alterar o lucro. Imposto simulado apenas para planejamento.</p>`;
}
/** Explica onde concluir o orçamento em vez de imprimir um valor desatualizado. */
function falta(d) {
  return `<section class="card missing">${icone("CircleAlert")}<h2>${d.status==="ready"?"Confirme a prévia":"Faltam dados"}</h2>
    <p>${esc(d.reason||"Execute o cálculo para liberar o relatório atualizado.")}</p>
    ${d.status==="ready"?acao("calcular","Calcular","Calculator","primary"):acao("config","Revisar dados","Pencil","primary")}</section>`;
}
/** Integra os destinos sem perder o perfil ao navegar. */
function mostrar() {
  const rota=destino(), painel=el("painel"), lista=pendente?matriz():resultados;
  const par=lista[jornada()],d=par[objetivo()], ok=d.status==="ready";
  document.querySelector("h1").textContent=destinos[rota];
  el("competencia").textContent=mes().replace(/^./,c=>c.toUpperCase());
  el("estado").textContent=pendente?"Prévia · Recalcular":ok?"Cálculo atualizado":"Dados pendentes";
  el("estado").classList.toggle("bad",pendente||!ok);
  sinalizar();
  document.querySelector(".demo").textContent=origem;
  document.querySelectorAll("nav a").forEach(a=>{
    if(a.hash==="#"+rota) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  painel.className=rota;
  const cartao=ok?destaque(d):falta(d);
  if(rota==="resumo") painel.innerHTML=cartao+(ok?custos(d):painelVazio())+comparacao(lista,true)+veiculo();
  if(rota==="jornadas") painel.innerHTML=comparacao(lista,false)+cartao+veiculo();
  if(rota==="custos") painel.innerHTML=listaCustos(d);
  if(rota==="relatorio") painel.innerHTML=pendente||!ok?falta(d):acao("analitico",analitico?"Ver síntese":"Ver detalhamento","ChartNoAxesCombined")+acao("imprimir","Imprimir ou salvar PDF","Printer","primary");
  el("folha").hidden=rota!=="relatorio"||pendente||!ok;
  el("folha").innerHTML=rota==="relatorio"&&!pendente&&ok?relatorio(d):"<p>Para imprimir, confira os dados, execute o cálculo e abra Relatório.</p>";
  if(rota==="relatorio"&&ok&&!pendente){
    const view={...doc,inputs:{...dados(),offer:{...dados().offer,contextId:contexto()}}};
    Motor.showGuide(el("limites-corrida"),view,analitico);
  }
  el("conta").textContent=ok?`${reais(d.receita)} − ${reais(d.total)} = ${reais(d.lucro)}.`:"";
  document.querySelector(".sr").textContent=resumoContexto()+". "+el("estado").textContent+". "+reais(d.lucro);
}

/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-022 · _RCF/cenarios.md
 */

let referencia;
/** Mantém a referência salva separada da consulta mais recente. */
async function consultarSalario(){
  const area=el("salario");
  area.setAttribute("aria-busy","true");
  area.textContent="Consultando salário mínimo…";
  try{
    referencia=await Motor.minimum();
    area.textContent="1S = "+moeda(referencia.amount)+" · BCB · "+referencia.month;
    area.title="Salário mínimo nacional · SGS 1619 · "+new Date(referencia.checked).toLocaleString("pt-BR");
  }catch{
    referencia=undefined;
    area.innerHTML='Salário mínimo sem atualização '+acao("tentar","Tentar de novo","Clock3","text");
  }finally{area.setAttribute("aria-busy","false")}
}
/** Reconstrói as opções, mantendo a combinação por identidade sempre que possível. */
function carregarGrade(){
  grade=dados().grid;
  Motor.activate(grade);
  const chosen=Motor.contextos.find(c=>c.id===dados().offer.contextId);
  for(const [id,items,key,format] of [["horas",grade.hours,"scheduleId",h=>duracao(h)+" h/dia"],
      ["objetivo",grade.goals,"objectiveId",g=>Motor.label(g.value)]]){
    const select=el(id);
    select.replaceChildren(...items.map(x=>new Option(format(x),x.id)));
    select.selectedIndex=chosen?items.findIndex(x=>x.id===chosen[key]):Math.min(1,items.length-1);
  }
}
const titulos={hours:"Jornadas",goals:"Metas de lucro líquido"};
/** Linhas editáveis com unidade explícita, prévia e ação de remoção por teclado. */
function linhaEixo(key,id,value=""){
  const hora=key==="hours";
  return `<div class="axis-row" data-key="${id}">
    <label><input inputmode="decimal" maxlength="8" id="v-${id}" aria-label="${hora?"Horas por dia":"Percentual do salário mínimo"}" value="${String(value).replace(".",",")}"><span>${hora?"h/d":"%"}</span></label>
    <span class="equiv"></span>
    <button type="button" data-remove aria-label="Excluir opção">${icone("X")}</button></div>`;
}
/** O formulário é um rascunho. Cancelar não altera nenhuma das coleções de entrada. */
function gerenciar(){
  const axes=Object.keys(titulos);
  const chosen=Motor.contextos.find(c=>c.id===contexto());
  const salary=grade.salary;
  const offer=referencia&&referencia.month===doc.competence&&referencia.month===Motor.currentMonth()&&salary.checked!==referencia.checked;
  const body=axes.map(key=>`<section class="axis" id="${key}"><div class="row"><h3>${titulos[key]}</h3>
    ${acao("add-"+key,"Adicionar","Plus","text")}</div>
    <small>${key==="hours"?"Define a capacidade de trabalho e o piso por hora.":"Percentual de um salário mínimo (S) após custos e provisões."}</small>
    <div class="options">${grade[key].map(x=>linhaEixo(key,x.id,x.value)).join("")}</div></section>`).join("")+
    `<p class="wage-note">1S = ${moeda(salary.amount)} · ${salary.month} · ${salary.checked?"BCB · SGS 1619":"Referência documental"}</p>`+
    (offer?liga("adotar","Usar o mínimo consultado",false,moeda(referencia.amount)+" · BCB · "+referencia.month+". Atualiza todas as metas."):"")+
    avancado('<p>Informe os dois valores ou deixe ambos em branco. O relatório mostra os pisos de repasse para esse ciclo.</p>'+
      campo("cycleKm","Km do ciclo",grade.cycle.km,"Some coleta, viagem e reposicionamento. O piso por km incide sobre a distância total.","decimal",true)+
      campo("cycleTime","Minutos do ciclo",grade.cycle.minutes,"Inclua espera e deslocamentos. Prevalece o maior dos pisos de tempo e distância.","decimal",true),"Ciclo de referência · opcional");
  const rows=k=>Array.from(el(k).querySelectorAll(".axis-row"));
  function preview(){
    const wage=el("adotar")?.checked?referencia:salary;
    for(const k of axes){
      const list=rows(k);
      el(k).querySelector("button").disabled=list.length>=12;
      list.forEach((row,i)=>{
        const n=Number(row.querySelector("input").value.replace(",","."));
        const remove=row.querySelector("button");
        remove.disabled=list.length===1;
        remove.setAttribute("aria-label","Remover opção "+(i+1)+" · "+titulos[k]);
        row.querySelector(".equiv").textContent=n>0&&Number.isFinite(n)?(k==="goals"?
          Motor.label(n).split(" · ")[1]+" · "+moeda(n*Number(wage.amount)/100):""):"—";
      });
    }
    const n=rows("hours").length*rows("goals").length;
    el("previa").textContent=n+(n===1?" cenário por perfil":" cenários por perfil")+" · "+n*Motor.cenarios.length+" no total";
  }
  function apply(){
    const next=structuredClone(grade);
    const removed=new Set();
    for(const k of axes){
      const ids=k==="hours"?Motor.hIds:Motor.gIds;
      const used=new Set(rows(k).map(row=>row.dataset.key));
      grade[k].filter(x=>!used.has(x.id)).forEach(x=>removed.add(x.id));
      const values=new Set();
      next[k]=rows(k).map(row=>{
        const input=row.querySelector("input"),value=numero(decimal(input.id,true,true,2));
        if(k==="hours"&&(value>24||value===3))erro(input.id,value===3?"A jornada de 3 h passou a 4 h.":"Limite de 24 horas por dia.");
        if(value>99999||values.has(value))erro(input.id,values.has(value)?"Esta opção já existe.":"Revise o percentual.");
        values.add(value);
        const id=ids.includes(row.dataset.key)?row.dataset.key:ids.find(id=>!used.has(id));
        used.add(id);
        return {id,value};
      });
    }
    const km=decimal("cycleKm",false,true,2),minutes=decimal("cycleTime",false,true,2);
    if(!!km!==!!minutes)erro(km?"cycleTime":"cycleKm","Preencha o ciclo completo ou deixe os dois campos em branco.");
    if([km,minutes].some(s=>s.split(",")[0].length>8))erro("cycleKm","Use até oito algarismos inteiros.");
    next.cycle={km,minutes};
    if(el("adotar")?.checked)next.salary=referencia;
    const drop=Motor.contextos.filter(c=>removed.has(c.scheduleId)||removed.has(c.objectiveId));
    const confirm=()=>{
      const x=dados(),o=x.offer;
      for(const c of drop)for(const map of [x.projectionsByContext,o.flowByContext,o.policiesByContext,o.territoriesByContext,o.returnsByContext])delete map[c.id];
      x.grid=next;
      const get=(rows,id)=>rows.find(r=>r.id===id&&!removed.has(id))?.id??rows[0].id;
      o.contextId=JSON.stringify([cenario().id,get(next.hours,chosen.scheduleId),get(next.goals,chosen.objectiveId)]);
      carregarGrade();
      editor.close();
      mudou();
    };
    if(drop.length)mensagem("Excluir combinações?",`<p>As entradas de ${drop.length} combinações, incluindo receita, demanda e política de oferta, serão removidas dos perfis. Os custos por perfil permanecem.</p>`,"Excluir e aplicar",confirm);
    else confirm();
  }
  painel("Gerenciar cenários","Jornadas e metas valem para todos os perfis.",body,apply,preview);
  let serial=0;
  for(const k of axes)el(k).onclick=e=>{
    const b=e.target.closest("button");
    if(!b||b.disabled)return;
    if(b.hasAttribute("data-remove")){
      b.closest(".axis-row").remove();
      rows(k).at(-1).querySelector("input").focus();
    }else{
      el(k).querySelector(".options").insertAdjacentHTML("beforeend",linhaEixo(k,"new-"+(++serial)));
      rows(k).at(-1).querySelector("input").focus();
    }
    rows(k).at(-1).querySelector("input").dispatchEvent(new Event("input",{bubbles:true}));
  };
}

/* MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/jcempro/uber · FT-018 · _RCF/prototipo-responsivo.md */

const editor=el("editor"), operacao=el("operacao");
let grupo="fixos", ocultar=false, temporizador;
const grupos={fixos:["ShieldCheck","Fixos"],variaveis:["Gauge","Variáveis"],recorrentes:["Repeat2","Recorrentes"]};
const periodos={day:"Diário",week:"Semanal",fortnight:"Quinzenal",month:"Mensal",bim:"Bimestral",tri:"Trimestral",sem:"Semestral",year:"Anual"};
// Períodos sem representação direta usam o múltiplo exato mais curto da v16.
const adaptar={fortnight:["month",2],bim:["year",6],tri:["year",4],sem:["year",2]};
const recorrencia=" · Recorrente";
const chave = g => g==="variaveis"?"usage":"fixed";
const colecao = g => chave(g)==="usage"?"usageExpensesByScenario":"fixedExpensesByScenario";
const linhas = g => dados()[colecao(g)][cenario().id]||[];
const pertence = (item,g) => item.unit ? g==="variaveis" :
  (item.name.endsWith(recorrencia)?"recorrentes":"fixos")===g;
const daAba = g => linhas(g).filter(r=>pertence(r,g));
/** Mantém texto e nome de controle juntos, inclusive para ícones compactos. */
function acao(id,texto,iconeId,classe="secondary",extra="") {
  return `<button type="button" class="${classe}" data-act="${id}" ${extra}>${icone(iconeId)}${texto}</button>`;
}
/** Mensagem não bloqueante, separada do aviso persistente de recálculo. */
function avisar(texto) {
  clearTimeout(temporizador);
  el("aviso").hidden=false;
  el("aviso").textContent=texto;
  temporizador=setTimeout(()=>el("aviso").hidden=true,5200);
}
/** Indicação redundante em texto junto à edição e ao último resultado. */
function sinalizar() {
  el("pendencia").hidden=!pendente;
  document.body.classList.toggle("pending",pendente);
  if(pendente) el("estado").textContent="Desatualizado";
}
/** Invalida inclusive o papel. Salvar entradas não confirma resultados. */
function mudou() {
  pendente=true;
  el('aviso').hidden=true;
  mostrar();
}
/** Diálogo auxiliar para confirmação, leitura, falha ou conclusão. */
function mensagem(titulo,corpo,rotulo,confirmar) {
  operacao.innerHTML=`<div class="row"><h2 id="opTitle">${titulo}</h2>${fechar()}</div>
    <div class="opBody">${corpo}</div><div class="actions">
    ${confirmar?acao("fechar","Cancelar","X"):""}
    <button class="primary" id="confirmar">${rotulo||"Entendi"}</button></div>`;
  el("confirmar").onclick=()=>{operacao.close(); confirmar?.()};
  if(!operacao.open) operacao.showModal();
  el("confirmar").focus();
}
/** Ação explícita em todas as camadas. */
function fechar() {
  return acao("fechar","","X","square",'aria-label="Fechar"');
}
/** Dica transitória com equivalente de leitura persistente por toque. */
function rotulo(id,nome,ajuda) {
  return `<div class="fieldName"><label for="${id}">${nome}</label>
    <span class="hint"><button type="button" class="square" data-help="${id}" aria-label="Ajuda sobre ${nome}" aria-describedby="tip-${id}">${icone("CircleHelp")}</button>
    <span role="tooltip" id="tip-${id}">${esc(ajuda)}</span></span></div>`;
}
/** Usa vírgula decimal no arquivo, com unidade no nome acessível do campo. */
function campo(id,nome,valor,ajuda,tipo="decimal",opcional=false) {
  const attrs=tipo==="decimal"?'type="text" inputmode="decimal" maxlength="128"':`type="${tipo}" maxlength="32768"`;
  return `<div class="campo">${rotulo(id,nome,ajuda)}<input id="${id}" name="${id}" ${attrs} value="${esc(valor)}"
    aria-describedby="tip-${id}" ${opcional?"":"required"}>${nome.includes("R$")?acao("converter","Usar % do mínimo","Calculator","wage-edit",'data-field="'+id+'"'):""}</div>`;
}
/** Seleção com pares de chave persistida e rótulo local. */
function escolha(id,nome,atual,opcoes,ajuda) {
  return `<div class="campo">${rotulo(id,nome,ajuda)}<select id="${id}" name="${id}">
    ${Object.entries(opcoes).map(([k,v])=>`<option value="${k}" ${k===atual?"selected":""}>${v}</option>`).join("")}</select></div>`;
}
/** Alternância com efeito explicado permanentemente, inclusive sem hover. */
function liga(id,nome,ligado,ajuda) {
  return `<label class="toggle"><span>${nome}<small>${ajuda}</small></span>
    <input type="checkbox" role="switch" name="${id}" id="${id}" ${ligado?"checked":""}></label>`;
}
/** Um disclosure nunca altera a inclusão da rubrica. */
function avancado(conteudo,nome="Opções avançadas") {
  return `<details class="advanced"><summary>${icone("SlidersHorizontal")}${nome}${icone("ChevronDown")}</summary>${conteudo}</details>`;
}
/** Monta o painel e mantém o rodapé de ações visível. */
function painel(titulo,sub,corpo,aplicar,prever,botao="Aplicar",voltar=false) {
  el('aviso').hidden=true;
  if(!pendente) el('estado').textContent=resultados[jornada()][objetivo()].status==='ready'?'Cálculo atualizado':'Dados pendentes';
  editor.innerHTML=`<form novalidate><div class="cap"><div class="row"><h2 id="edTitle">${titulo}</h2>${fechar()}</div>
    <p>${esc(sub)}</p><div id="mudanca" role="status" hidden>Resultados desatualizados para esta edição. Aplique e recalcule.</div></div>
    <div class="campos">${corpo}</div>
    ${aplicar?`<div class="base"><div id="previa" aria-live="polite"></div><div class="actions">
      ${acao(voltar?"config":"fechar",voltar?"Voltar":"Cancelar",voltar?"ArrowLeft":"X")}
      <button class="primary">${icone("Check")}${botao}</button></div></div>`:""}</form>`;
  const form=editor.querySelector("form");
  if(!editor.open) editor.showModal();
  editor.scrollTop=0;
  editor.querySelector(".square").focus({preventScroll:true});
  if(!aplicar) return;
  form.oninput=e=>{
    e.target.removeAttribute("aria-invalid");
    el("mudanca").hidden=false;
    const area=editor.querySelector('.campos');
    if(e.target.getBoundingClientRect().bottom>area.getBoundingClientRect().bottom-8) e.target.scrollIntoView({block:'center'});
    el("estado").textContent="Edição em curso";
    el("previa").classList.remove("bad");
    prever?.();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    try { aplicar(form) }
    catch(erro) {
      el("previa").textContent=erro.message;
      el("previa").classList.add("bad");
    }
  };
  prever?.();
}
editor.addEventListener("close",()=>{
  if(editor.open) return;
  el("estado").textContent=pendente?"Desatualizado":resultados[jornada()][objetivo()].status==="ready"?"Cálculo atualizado":"Dados pendentes";
});
/** Sinaliza o campo exato e revela seu grupo ao validar. */
function erro(id,texto) {
  const campo=el(id);
  campo.setAttribute("aria-invalid","true");
  const grupo=campo.closest("details");
  if(grupo) grupo.open=true;
  campo.focus();
  throw Error(texto);
}
/** Valida a escrita antes de construir o rascunho, sem converter vazio em zero. */
function decimal(id,obrigatorio=true,positivo=false,casas=6) {
  const v=el(id).value.trim().replace(".",",");
  if(!v&&!obrigatorio) return "";
  if(!/^\d+(,\d+)?$/.test(v)||(v.split(",")[1]||"").length>casas || (positivo&&numero(v)===0))
    erro(id,`${el(id).labels[0].innerText} · Use um valor ${positivo?"positivo":"não negativo"} com até ${casas} casas decimais.`);
  return v;
}
/** Conserva a representação do valor de origem sem multiplicação binária. */
function multiplo(texto,fator) {
  const [inteiro,frac=""]=texto.split(",");
  const produto=(BigInt(inteiro+frac)*BigInt(fator)).toString().padStart(frac.length+1,"0");
  return frac ? produto.slice(0,-frac.length)+","+produto.slice(-frac.length) : produto;
}
/** Decodifica só marcas coerentes com o valor normalizado, preservando nomes livres. */
function origemItem(r) {
  let name=r.name;
  if(!r.unit&&name.endsWith(recorrencia)) name=name.slice(0,-recorrencia.length);
  const marca=name.match(/ · (Quinzenal|Bimestral|Trimestral|Semestral) R\$ (\d+(?:,\d+)?)$/);
  if(marca) {
    const period=Object.keys(adaptar).find(k=>periodos[k]===marca[1]);
    const [unidade,fator]=adaptar[period];
    if(unidade===r.period && marca[2].length<=128 && multiplo(marca[2],fator)===r.amount)
      return {name:name.slice(0,marca.index),period,amount:marca[2]};
  }
  return {name,period:r.period,amount:r.amount};
}
/** Adapta a periodicidade na fronteira v16. Nenhum período adicional entra no motor. */
function porPeriodo(g,r,nome,valor,periodo) {
  const [period,fator]=adaptar[periodo]||[periodo,1];
  const name=nome+(fator>1?` · ${periodos[periodo]} R$ ${valor}`:"")+(g==="recorrentes"?recorrencia:"");
  return {...r,name,period,amount:fator>1?multiplo(valor,fator):valor};
}
/** Libera ou exclui grupos em orçamentos que ficaram sem itens. */
function ajustarGrupo(g,primeiro) {
  const haItens=linhas(g).some(r=>!r.archived);
  for(const c of Motor.contextos.filter(c=>c.scenarioId===cenario().id)) {
    const d=dados().projectionsByContext[c.id];
    if(!d) continue;
    d.excludedGroups??={};
    if(!haItens||primeiro) d.excludedGroups[chave(g)]=!haItens;
  }
}
/** Mostra a cobrança original e a incidência estimada por mês. */
function descricao(r) {
  const item=origemItem(r);
  if(r.unit) {
    const v=r.valuesByUnit[r.unit];
    return `${esc(v?.quantity)} × R$ ${esc(v?.rate)} / ${Motor.usageUnitNames[r.unit]}`;
  }
  if(r.percentage?.enabled) return `${esc(r.percentage.rate)}% de R$ ${esc(r.percentage.baseAmount)} · ${periodos[r.period]}`;
  return `${/^\d+(,\d{1,2})?$/.test(item.amount)?moeda(item.amount):"R$ "+esc(item.amount)} · ${periodos[item.period]}`;
}
/** Lista rubricas do perfil, mantendo disponíveis as pausadas e arquivadas. */
function listaCustos(d) {
  const rows=daAba(grupo);
  const ativas=rows.filter(r=>r.enabled&&!r.archived);
  const excluida=atual()?.excludedGroups?.[chave(grupo)];
  const visiveis=rows.filter(r=>!ocultar||ativas.includes(r));
  return `<section class="card ledger"><div class="row"><h2>Meus custos</h2>${acao("adicionar","Adicionar","Plus","primary")}</div>
    <div class="grupos">${Object.entries(grupos).map(([k,[i,n]])=>acao(k,n,i,"tab",`aria-pressed="${k===grupo}"`)).join("")}</div>
    <div class="row filtro"><small>${ativas.length} ativos · ${cenario().name}</small>
    ${acao("filtrar",ocultar?"Mostrar todos":"Só ativos","ListFilter","text",`aria-pressed="${ocultar}"`)}</div>
    ${excluida?'<p class="nota">Grupo excluído deste contexto. '+acao("opcoes","Rever inclusão","Settings2","text")+'</p>':""}
    ${visiveis.map(r=>`<div class="lancamento">
      <div><b>${esc(origemItem(r).name||"Sem nome")}</b><small>${descricao(r)}</small></div>
      <strong>${r.archived?"Arquivado":!r.enabled?"Inativo":excluida?"Excluído":reais(Motor.exibir(Motor.mensal(r,perfil(),doc.competence)))+" / mês"}</strong>
      <div class="rowControls">${r.archived?acao("restaurar","Restaurar","RotateCcw","text",`data-id="${esc(r.id)}"`):`
        <input type="checkbox" role="switch" aria-label="Ativar ${esc(origemItem(r).name)}" data-toggle="${esc(r.id)}" ${r.enabled?"checked":""}>
        ${acao("editar","","Pencil","square",`data-id="${esc(r.id)}" aria-label="Editar ${esc(origemItem(r).name)}"`)}
        ${acao("remover","","Trash2","square",`data-id="${esc(r.id)}" aria-label="Remover ${esc(origemItem(r).name)}"`)}`}</div></div>`).join("")||'<p class="empty">Nenhum item visível. Adicione um custo ou reveja o filtro.</p>'}
    ${avancado(`<p>Os fixos e recorrentes compartilham o grupo de despesas fixas no arquivo. Desligar o item mantém o cadastro. O filtro só muda esta lista.</p>${acao("opcoes","Grupos do cálculo","Settings2","text")}`)}
    </section><aside>${d.status==="ready"?custos(d).replace('href="#custos"','href="#resumo"').replace(">Editar ",">Resumo "):painelVazio()}${veiculo()}</aside>`;
}
/** Atalhos também disponíveis em uma projeção ainda vazia. */
function painelVazio() {
  return `<section class="card costs"><h2>Custos do perfil</h2><p>Inclua as despesas ou revise os grupos opcionais.</p>${acao("incluir","Adicionar custo","Plus","primary")}${acao("opcoes","Configurar grupos","Settings2")}</section>`;
}

/** Mantém os dados numéricos por unidade e só confirma a edição após validar a prévia. */
function editarItem(r) {
  const variavel=grupo==="variaveis";
  const base=r||{id:Motor.newPlannerId(),name:"",enabled:true,archived:false};
  const item=origemItem(base);
  const pc=base.percentage||{};
  const valores=structuredClone(base.valuesByUnit||{});
  let unidade=base.unit||"km";
  const campos=variavel?
    escolha("unidade","Unidade de cobrança",unidade,Motor.usageUnitNames,"Escolha a unidade da tarifa. O custo mensal é a tarifa multiplicada pelo uso mensal.")+
    campo("tarifa","Tarifa por unidade (R$)",valores[unidade]?.rate,"Preço de uma unidade. Para desgaste de R$ 0,12 por km, digite 0,12.")+
    campo("quantidade","Quantidade no mês",valores[unidade]?.quantity,"Uso mensal neste perfil. Exemplo: 1.200 km devem ser digitados como 1200. A quantidade é independente da distância da jornada."):
    escolha("periodo","Periodicidade",item.period||"month",periodos,"Escolha o intervalo real da cobrança. O padrão é mensal. O equivalente mensal será calculado para você.")+
    campo("valor","Valor por período (R$)",item.amount,"Digite o valor de uma cobrança, sem multiplicar. R$ 80 a cada 15 dias representam R$ 160 por mês.");
  const percentual=variavel?"":liga("percentual","Calcular por percentual",pc.enabled,"Substitui o valor direto por base × taxa no período.")+
    `<div id="basePc">${campo("baseNome","Nome da base",pc.baseName,"Indique a origem da base, por exemplo valor do veículo.","text")}
    ${campo("baseValor","Base (R$)",pc.baseAmount,"Valor sobre o qual a taxa incide.")}
    ${campo("taxa","Taxa por período (%)",pc.rate,"Digite 4 para aplicar 4% sobre a base.")}</div>`;
  /** A leitura da prévia não grava, nem move o foco em campos incompletos. */
  function ler(validar) {
    const valor=id=>validar?decimal(id):el(id).value.trim().replace(".",",");
    const name=el("nome").value.trim();
    if(validar&&!name) erro("nome","Dê um nome ao custo.");
    const linha={...base,name,enabled:el("ativo").checked};
    if(variavel) {
      const unit=el("unidade").value;
      return {...linha,unit,valuesByUnit:{...valores,[unit]:{rate:valor("tarifa"),quantity:valor("quantidade")}}};
    }
    const percentual=el("percentual").checked;
    const periodo=el("periodo").value;
    const montante=percentual?base.amount||"0":valor("valor");
    if(adaptar[periodo]&&!/^\d+(,\d+)?$/.test(montante)) return null;
    if(percentual&&adaptar[periodo]) {
      if(validar) erro("periodo","Para percentual, use um período diário, semanal, mensal ou anual.");
      return null;
    }
    if(percentual||base.percentage) {
      if(percentual&&!el("baseNome").value.trim()&&validar) erro("baseNome","Indique a origem da base.");
      linha.percentage=percentual?{enabled:true,baseName:el("baseNome").value,baseAmount:valor("baseValor"),rate:valor("taxa")}:{...pc,enabled:false};
    }
    return porPeriodo(grupo,linha,name,montante,periodo);
  }
  /** Mostra a fórmula no mesmo intervalo em que a pessoa paga. */
  function previa() {
    if(variavel&&el("unidade").value!==unidade) {
      valores[unidade]={rate:el("tarifa").value,quantity:el("quantidade").value};
      unidade=el("unidade").value;
      el("tarifa").value=valores[unidade]?.rate||"";
      el("quantidade").value=valores[unidade]?.quantity||"";
    }
    if(!variavel){
      el("basePc").hidden=!el("percentual").checked;
      el("valor").disabled=el("percentual").checked;
    }
    const item=ler(false);
    const m=item&&Motor.exibir(Motor.mensal(item,perfil(),doc.competence));
    const fator=variavel?"Tarifa × quantidade":({day:"30 dias",week:"30 ÷ 7 semanas",fortnight:"2 quinzenas",month:"1 mês",bim:"÷ 2 meses",tri:"÷ 3 meses",sem:"÷ 6 meses",year:"÷ 12 meses"})[el("periodo").value];
    el("previa").textContent=m?`${fator} · ${reais(m)}/mês${item.enabled?"":" (inativo)"}`:"Preencha os valores para ver o equivalente mensal.";
  }
  painel(r?"Editar custo":"Adicionar custo",grupos[grupo][1]+" · Todas as jornadas do perfil "+cenario().name,
    campo("nome","Nome do custo",item.name,"Use uma descrição fácil de reconhecer. Não repita um gasto já coberto.","text")+
    campos+avancado(percentual+liga("ativo","Incluir no cálculo",base.enabled,"Desative para guardar sem somar.")),()=>{
      const item=ler(true);
      if(!item) return;
      const m=Motor.mensal(item,perfil(),doc.competence);
      if(m.status!=="ready") throw Error(m.reason);
      const arr=dados()[colecao(grupo)][cenario().id]??=[];
      const primeiro=!arr.some(r=>!r.archived);
      arr[r?arr.indexOf(r):arr.length]=item;
      ajustarGrupo(grupo,primeiro);
      ocultar=false;
      editor.close(); mudou();
    },previa);
  if(variavel&&r?.referenceId) el("unidade").disabled=true;
  if(pc.enabled) editor.querySelector("details").open=true;
}
/** Menu de entrada sem trocar a rota principal. */
function configuracoes() {
  const atalhos=[
    ["dados","Banknote","Jornada e receita","Mês, repasse, distância e origem"],
    ["veiculo","Fuel","Veículo e combustível","Preço, consumo e tanque"],
    ["opcoes","SlidersHorizontal","Dízimo e outros ajustes","Despesas, impostos e grupos opcionais"],
    ["retorno","Route","Retorno sem passageiro","Distância, tempo e custo adicional"],
    ["incluir","Plus","Adicionar custo","Fixo, por uso ou recorrente"],
    ["finance","ShieldCheck","Reservas e provisões","Fundo, INSS, proteção e tributos"],
    ["budget","SlidersHorizontal","Orçamento completo","Metas, coberturas, referências e eventos"],
    ["offer","Route","Avaliar corrida","Faixas, destino, nota e retorno"],
    ["flow","Calculator","Demanda e jornada","Ofertas, ciclo e dias perdidos"],
    ["fuel","Fuel","Comparar combustíveis","Ciclos, preços e misturas"],
    ["maintenance","Settings2","Manutenção","Perfil e fundamento da provisão"],
    ["files","Download","Cálculos salvos","Abrir ou salvar neste navegador"],
    ["sobre","CircleHelp","Sobre","Autoria, repositório e licenças"]
  ];
  painel("Editar dados",resumoContexto(),atalhos.map(([a,i,t,d])=>
    acao(a,`<span>${t}<small>${d}</small></span>${icone("ChevronRight")}`,i,"atalho")).join("")+
    avancado(liga("tema","Tema escuro",document.body.classList.contains("dark"),"Altera só a aparência.")+
    escolha("paleta","Identidade visual",document.documentElement.dataset.paleta||"mata",{mata:"Mata · verde",iris:"Íris · índigo"},"Troca a paleta nesta página. Não altera os valores do cálculo.")+
    liga("movimento","Reduzir movimento",document.body.classList.contains("quiet"),"Respeita também a preferência do dispositivo."),"Aparência"));
  el("paleta").onchange=e=>document.documentElement.dataset.paleta=e.target.value;
  el("tema").onchange=e=>document.body.classList.toggle("dark",e.target.checked);
  el("movimento").onchange=e=>document.body.classList.toggle("quiet",e.target.checked);
}
/** Somente campos expressamente agrupados podem ser copiados para as demais metas. */
function aplicarContexto(modificar) {
  const ids=[contexto()];
  if(el("ambas")?.checked) grade.goals.forEach((_,i)=>{if(i!==objetivo()) ids.push(contexto(jornada(),i))});
  const novos=ids.map(id=>{
    const r=structuredClone(dados().projectionsByContext[id]||inicial());
    modificar(r);
    return r;
  });
  ids.forEach((id,i)=>dados().projectionsByContext[id]=novos[i]);
}
/** Diferencia a hipótese de amostra do orçamento sem valores informados. */
function editarDados(novo=false) {
  const x=novo?inicial():atual()||inicial();
  const padrao=novo?new Date().toLocaleDateString("sv-SE").slice(0,7):doc.competence;
  const campos=campo("mes","Mês de referência",padrao,"Competência de todo o arquivo. Metas precisam de referência salarial válida para esse ano.","month")+
    campo("receita","Repasse mensal (R$)",x.revenue,"Valor previsto para o motorista após retenções da plataforma, antes dos seus custos. Não é a tarifa do passageiro.")+
    campo("km","Distância no mês (km)",x.totalDistanceKm,"Some embarque, viagem e deslocamentos vazios. O consumo em litros usa essa distância dividida pela eficiência.")+
    campo("fonte","Como estimou o repasse?",x.assumption,"Descreva a origem da estimativa. Exemplo: média dos últimos três extratos.","text")+
    (novo?campo("novoPreco","Preço do etanol (R$/L)","","Informe o preço local por litro. A eficiência inicial é 6,8 km/L, editável em Veículo."):"")+
    avancado(liga("ambas","Usar em todas as metas",novo,"Copia repasse, distância e justificativa desta jornada, preservando as demais configurações.")+
    liga("incluirEtanol","Incluir combustível",!!x.sources?.ethanol?.enabled,"O custo estimado é distância ÷ consumo × preço."));
  painel(novo?"Novo cálculo":"Jornada e receita",novo?cenario().name+" · 6 h/d · 100% · 1S":resumoContexto(),
    (novo?'<p class="nota">Novo orçamento sem despesas cadastradas. Ao criar, o rascunho atual será substituído. Salve o JSON se quiser mantê-lo.</p>':"")+
    campos,()=>{
      const competencia=el("mes").value;
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) erro("mes","Escolha um mês válido.");
      const revenue=decimal("receita"),totalDistanceKm=decimal("km"),assumption=el("fonte").value.trim();
      if(!assumption) erro("fonte","Descreva como estimou o repasse.");
      if(novo) {
        const preco=decimal("novoPreco",el("incluirEtanol").checked,true);
        doc=Motor.newCalculationDocument();
        dados().grid=Motor.defaults();
        if(referencia?.month===competencia) dados().grid.salary=referencia;
        carregarGrade();
        el("horas").selectedIndex=el("objetivo").selectedIndex=1;
        dados().fuel.ethanol.price=preco;
        dados().dashboardScenarioId=cenario().id;
        dados().offer.contextId=contexto();
        origem="Rascunho";
      }
      doc.competence=competencia;
      aplicarContexto(r=>{
        Object.assign(r,{revenue,totalDistanceKm,assumption});
        r.sources??={};
        r.sources.ethanol={counted:"0",...r.sources.ethanol,enabled:el("incluirEtanol").checked};
      });
      editor.close(); mudou();
      if(novo) location.hash="resumo";
    },()=>el("previa").textContent=novo?"Depois de criar, adicione custos e configure os opcionais.":"A competência é comum a todo o arquivo.",novo?"Criar cálculo":"Aplicar",!novo);
}
/** A fonte de etanol é única no contrato v16. */
function editarVeiculo() {
  const e=dados().fuel.ethanol;
  painel("Veículo e combustível","Toyota Yaris · Compartilhado por todos os perfis",
    campo("preco","Preço do etanol (R$/L)",e.price,"Preço por litro do abastecimento. Sem cotação automática. A amostra usa R$ 4,00.")+
    campo("consumo","Consumo (km/L)",e.efficiency,"Quantos quilômetros percorre com um litro. A referência é 6,8. Maior eficiência reduz o custo por km.")+
    avancado(campo("tanque","Tanque utilizável (L)",e.usableLitres,"Opcional. Ajuda a estimar autonomia. Não muda a despesa mensal.","decimal",true)),()=>{
      const price=decimal("preco",true,true),efficiency=decimal("consumo",true,true),usableLitres=decimal("tanque",false,true);
      dados().fuel.ethanol={price,efficiency,usableLitres};
      editor.close(); mudou();
    },()=>{
      const custo=Number(el("preco").value.replace(",","."))/Number(el("consumo").value.replace(",","."));
      el("previa").textContent=Number.isFinite(custo)&&custo>0?moeda(custo)+"/km · "+moeda(custo*numero(atual()?.totalDistanceKm||"0"))+" antes de abatimentos":"Informe preço e consumo positivos.";
    },"Aplicar",true);
}

/** Mantém valores de grupos excluídos para que possam ser reativados. */
function opcoes() {
  const x=atual()||inicial(), ex=x.excludedGroups||{};
  const nomesGrupos={fixed:"Fixos e recorrentes",usage:"Variáveis",extraordinary:"Despesas extraordinárias",fixedTaxes:"Encargos fixos",returns:"Retorno sem passageiro"};
  const controles=Object.entries(nomesGrupos).map(([k,v])=>liga(k,v,!ex[k],"Inclui este grupo só no contexto selecionado.")).join("");
  painel("Dízimo e outros ajustes",resumoContexto(),
    liga("dizimo","Incluir dízimo de 10%",x.titheEnabled,"Incide sobre o repasse antes das despesas. Ativo por padrão.")+
    liga("tributo","Simular imposto",x.taxMode==="on","Percentual hipotético do repasse. Desativado no novo cálculo.")+
    campo("aliquota","Alíquota simulada (%)",x.taxPercent||"0","De 0 a 100. O exemplo não apura imposto legal.")+
    campo("extra","Outras despesas do mês (R$)",x.extraordinary,"Parcela avulsa fora dos itens já cadastrados. Padrão de R$ 0.")+
    campo("encargo","Encargos fixos adicionais (R$)",x.fixedTaxes,"Adicione somente a parte ainda não incluída em outras rubricas. Padrão de R$ 0.")+
    avancado(controles,"Grupos incluídos")+
    avancado(liga("etanol","Incluir combustível",x.sources?.ethanol?.enabled,"Usa distância e preço do etanol.")+
      campo("contado","Combustível já coberto (R$)",x.sources?.ethanol?.counted||"0","Parcela já computada em outro item, descontada uma única vez.")+
      liga("manut","Provisão histórica",x.sources?.maintenance?.enabled,"Habilite só com hipótese adotada. Evite somar com uma reserva manual.")+
      campo("coberto","Manutenção já coberta (R$)",x.sources?.maintenance?.counted||"0","Reduz a provisão pelo valor já lançado.")+
      campo("motivo","Motivo da adoção",dados().maintenance.reason,"Ao ativar, justifique a hipótese de manutenção compartilhada pelo veículo.","text",true)),
    ()=>{
      const taxPercent=decimal("aliquota",el("tributo").checked);
      if(numero(taxPercent)>100) erro("aliquota","O percentual máximo é 100.");
      const extraordinary=decimal("extra",el("extraordinary").checked);
      const fixedTaxes=decimal("encargo",el("fixedTaxes").checked);
      const etanol=decimal("contado",el("etanol").checked), manut=decimal("coberto",el("manut").checked);
      const motivo=el("motivo").value.trim();
      if(el("manut").checked&&!motivo) erro("motivo","Descreva a origem da provisão.");
      aplicarContexto(r=>{
        Object.assign(r,{titheEnabled:el("dizimo").checked,taxPercent,taxMode:el("tributo").checked?"on":"off",extraordinary,fixedTaxes});
        r.excludedGroups=Object.fromEntries(Object.keys(nomesGrupos).map(k=>[k,!el(k).checked]));
        r.sources={ethanol:{enabled:el("etanol").checked,counted:etanol},
          maintenance:{...r.sources?.maintenance,enabled:el("manut").checked,counted:manut}};
      });
      if(el("manut").checked) Object.assign(dados().maintenance,{adopted:true,reason:motivo});
      editor.close(); mudou();
    },()=>{
      el("aliquota").disabled=!el("tributo").checked;
      el("extra").disabled=!el("extraordinary").checked;
      el("encargo").disabled=!el("fixedTaxes").checked;
      el("previa").textContent=el("dizimo").checked?
        (x.revenue?"Dízimo previsto · "+moeda(numero(x.revenue)*0.1):"Informe o repasse para prever o dízimo."):"Dízimo fora do cálculo.";
    },"Aplicar",true);
}
/** Separa o custo do trecho vazio de parcelas anteriormente apropriadas. */
function retorno() {
  const r=dados().offer.returnsByContext[contexto()]||Motor.emptyReturnDraft;
  painel("Retorno sem passageiro",resumoContexto(),
    liga("volta","Incluir retorno",!!atual()&&!atual().excludedGroups?.returns,"Considere apenas o trecho adicional sem passageiro.")+
    escolha("base","Base de cobrança",r.basis,{distance:"Por km",time:"Por hora"},"Escolha uma só base para evitar duplicação.")+
    campo("n","Retornos no mês",r.monthlyEquivalentReturns,"Quantidade estimada de trechos equivalentes no mês.")+
    campo("dist","Distância por retorno (km)",r.distanceKm,"Informe só o deslocamento vazio.")+
    campo("minutos","Duração por retorno (min)",r.durationMinutes,"Usada ao cobrar por hora. Não inclua o tempo da corrida.")+
    campo("porKm","Tarifa (R$/km)",r.variableCostPerKm,"Custo adicional por quilômetro de retorno.")+
    campo("porHora","Tarifa (R$/h)",r.timeRatePerHour,"Multiplicada pelos minutos divididos por 60.")+
    avancado(campo("abatido","Já coberto por retorno (R$)",r.alreadyCountedCost,"Opcional. Desconta o valor já calculado em outro grupo.","decimal",true)),()=>{
      const on=el("volta").checked, basis=el("base").value;
      const obj={...r,basis,monthlyEquivalentReturns:decimal("n",on),distanceKm:decimal("dist",on),
        durationMinutes:decimal("minutos",on),variableCostPerKm:decimal("porKm",on&&basis==="distance"),
        timeRatePerHour:decimal("porHora",on&&basis==="time"),alreadyCountedCost:decimal("abatido",false)};
      dados().offer.returnsByContext[contexto()]=obj;
      aplicarContexto(x=>{x.excludedGroups={...x.excludedGroups,returns:!on}});
      editor.close(); mudou();
    },()=>{
      el("porKm").disabled=el("base").value!=="distance";
      el("porHora").disabled=!el("porKm").disabled;
      el("previa").textContent="Apenas para esta jornada e objetivo.";
    },"Aplicar",true);
}
/** O download usa o envelope versionado, sem gravar no acervo. */
function serializar() {
  return Motor.writeCalculationFile(dados(),{calculationId:doc.calculationId,competence:doc.competence,exportedAt:new Date().toISOString()});
}
/** Não presume que o navegador concluiu o download. */
function salvar() {
  const arq=serializar();
  if(arq.status!=="ready") return mensagem("Não foi possível salvar",esc(arq.reason));
  const a=document.createElement("a");
  a.download=`planejador-calculo-${doc.competence||"rascunho"}-${doc.calculationId.slice(0,8)}.json`;
  a.href=URL.createObjectURL(new Blob([arq.text],{type:"application/json"}));
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  avisar("Download JSON solicitado. Confira os arquivos do navegador.");
}
/** Inspeciona antes da confirmação. Cancelar mantém arquivo e projeção anteriores. */
el("arquivo").onchange=async e=>{
  const arquivo=e.target.files[0];
  e.target.value="";
  if(!arquivo) return;
  try {
    if(arquivo.size>Motor.maxCalculationFileBytes) throw Error("O arquivo excede 8 MiB.");
    const texto=new TextDecoder("utf-8",{fatal:true}).decode(await arquivo.arrayBuffer());
    const r=Motor.readCalculationFile(texto);
    if(r.status==="unavailable") throw Error(r.reason);
    const parcial=r.status==="maintenance-only";
    mensagem("Abrir cálculo",`<b>${esc(arquivo.name)}</b><p>Versão ${r.header.schemaVersion} · ${r.header.competence||"Mês pendente"}</p>
      <p>${r.legacy?"Migração de 3 h para 4 h. Revise a receita e recalcule. ":""}${parcial?"Arquivo parcial. Substituir apenas a configuração de manutenção?":
        Object.keys(r.inputs.projectionsByContext).length+" contextos. Substituir o rascunho atual? Salve antes se quiser guardá-lo."}</p>`,"Confirmar abertura",()=>{
        if(parcial) dados().maintenance=r.maintenance;
        else {
          doc={calculationId:r.header.calculationId,competence:r.header.competence,inputs:r.inputs};
          carregarGrade();
          const c=Motor.contextos.find(x=>x.id===dados().offer.contextId && x.scenarioId===dados().dashboardScenarioId)
            ||Motor.contextos.find(x=>x.scenarioId===dados().dashboardScenarioId&&dados().projectionsByContext[x.id]);
          el("perfil").selectedIndex=Math.max(0,Motor.cenarios.findIndex(s=>s.id===dados().dashboardScenarioId));
          if(c) {
            el("horas").selectedIndex=grade.hours.findIndex(x=>x.id===c.scheduleId);
            el("objetivo").selectedIndex=grade.goals.findIndex(x=>x.id===c.objectiveId);
          }
          origem="Arquivo";
        }
        mudou(); location.hash="resumo";
      });
  } catch(erro) { mensagem("Arquivo não aberto",esc(erro.message)+" O cálculo atual foi preservado.") }
};
/** Processa o cenário em etapas. Ceder o controle entre etapas permite cancelar.
 * O percentual avança exclusivamente ao concluir uma etapa, sem estimar tempo. */
async function calcular() {
  const novas=[];
  const etapas=["Validar o arquivo",...grade.hours.map(h=>"Projetar "+duracao(h)+" h/dia"),"Conferir o resultado"];
  operacao.innerHTML=`<div class="running"><span class="stamp">${icone("Calculator")}</span>
    <h2 id="opTitle">Calculando seu mês</h2><p>${resumoContexto()}</p>
    <div class="row"><b id="etapa" role="status"></b><strong id="porcento">0%</strong></div>
    <progress value="0" max="${etapas.length}" aria-label="Etapas concluídas"></progress>
    <ol>${etapas.map(t=>`<li>${icone("Check")}${t}</li>`).join("")}</ol>
    <small>Execução local · Etapas concluídas</small>
    ${acao("fechar","Cancelar cálculo","X","secondary")}</div>`;
  const painel=operacao.firstElementChild;
  operacao.showModal();
  const barra=painel.querySelector("progress");
  const itens=painel.querySelectorAll("li");
  let cancelado=false;
  operacao.addEventListener("close",()=>{cancelado=true},{once:true});
  try {
    for(let n=0;n<etapas.length;n++) {
      el("etapa").textContent=etapas[n];
      itens[n].className="working";
      await new Promise(resolve=>setTimeout(resolve,32));
      if(cancelado||!operacao.open||!painel.isConnected) return;
      if(n===0) {
        const validado=serializar();
        if(validado.status!=="ready") throw Error(validado.reason);
      } else if(n<etapas.length-1) novas.push(grade.goals.map((_,o)=>Motor.projetar(doc,perfil(),contexto(n-1,o))));
      else {
        const d=novas[jornada()][objetivo()];
        if(d.status!=="ready") throw Error(d.reason);
      }
      itens[n].className="done";
      barra.value=n+1;
      el("porcento").textContent=Math.round((n+1)*100/etapas.length)+"%";
    }
    resultados=novas; pendente=false; mostrar();
    operacao.close();
    avisar("Cálculo atualizado. Relatório disponível.");
  } catch(erro) {
    operacao.close();
    mensagem("Revise os dados",esc(erro.message),"Editar dados",configuracoes);
  }
}
/** Encaminha apenas ações conhecidas a partir do controle acionado. */
document.addEventListener("click",evento=>{
  const b=evento.target.closest("button");
  if(!b) {
    if(evento.target.matches("dialog:not(#entrada)")){
      const r=evento.target.getBoundingClientRect();
      if(evento.clientX<r.left||evento.clientX>r.right||evento.clientY<r.top||evento.clientY>r.bottom) evento.target.close();
    }
    return;
  }
  if(["sobre","privacidade"].includes(b.dataset.act)){
    Motor.about(el("creditos"));
    const sobre=el("about-screen");
    if(!el("privacidade-estudo"))sobre.querySelector("h3").before(el("info-estudo").content.cloneNode(true));
    el("privacidade-estudo").open=b.dataset.act==="privacidade";
    sobre.scrollTop=0;
    return;
  }
  if(!doc||document.body.classList.contains("bloqueado"))return;
  if(b.matches(".close")||b.dataset.act==="fechar") return b.closest("dialog").close();
  if(b.dataset.open==="ajuda"){b.parentElement.classList.add("dismissed");return el("ajuda").showModal()}
  if(b.dataset.help){
    b.parentElement.classList.add("dismissed");
    el("guia").innerHTML=`<div class="row"><h2 id="dicaTitle">${esc(el(b.dataset.help).labels[0].textContent)}</h2>${fechar()}</div><p>${esc(el("tip-"+b.dataset.help).textContent)}</p>`;
    return el("guia").showModal();
  }
  if(b.dataset.choice!==undefined){
    el("horas").selectedIndex=Number(b.dataset.choice);
    selecionar();document.querySelector('[data-choice][aria-pressed="true"]').focus();
    return;
  }
  const a=b.dataset.act;
  if(!a) return;
  const r=linhas(grupo).find(item=>item.id===b.dataset.id);
  if(Object.hasOwn(grupos,a)){
    grupo=a;
    if(editor.open) editarItem();
    else {mostrar();document.querySelector(".tab[aria-pressed=true]").focus()}
    return;
  }
  if(["finance","budget","offer","flow","fuel","maintenance","files"].includes(a))return ferramentas(a);
  if(a==="converter")return converterValor(b.dataset.field);
  switch(a){
    case "cenarios":return gerenciar();
    case "tentar":return consultarSalario();
    case "config":return configuracoes();
    case "dados":return editarDados();
    case "veiculo":return editarVeiculo();
    case "opcoes":return opcoes();
    case "retorno":return retorno();
    case "novo":return editarDados(true);
    case "abrir":return el("arquivo").click();
    case "salvar":return salvar();
    case "calcular":return calcular();
    case "analitico":analitico=!analitico;mostrar();el("painel").querySelector("button").focus();return;
    case "imprimir":return window.print();
    case "incluir":return painel("Adicionar custo",cenario().name+" · Escolha a forma de cobrança",
      Object.entries(grupos).map(([k,[i,n]],j)=>acao(k,`<span>${n}<small>${["Seguro, aluguel, financiamento","Km, hora, viagem ou evento","Assinaturas, limpeza, telefone"][j]}</small></span>${icone("ChevronRight")}`,i,"atalho")).join(""));
    case "adicionar":return editarItem();
    case "editar":return editarItem(r);
    case "filtrar":ocultar=!ocultar;mostrar();return;
    case "restaurar":{
      const vazio=!linhas(grupo).some(i=>!i.archived);
      r.archived=false; ajustarGrupo(grupo,vazio); mudou();return;
    }
    case "remover":return mensagem("Remover custo?",`<b>${esc(origemItem(r).name)}</b><p>O custo sairá de todas as jornadas deste perfil. Confira se o compromisso ainda existe e se há uma reserva vinculada. Você poderá restaurá-lo na lista.</p>`,"Remover",()=>{
      r.archived=true; ajustarGrupo(grupo,false); mudou();
    });
  }
});
document.addEventListener("change",e=>{
  const id=e.target.dataset.toggle;
  if(!id) return;
  linhas(grupo).find(r=>r.id===id).enabled=e.target.checked;
  mudou();
  document.querySelector(`[data-toggle="${CSS.escape(id)}"]`)?.focus();
});
/** Selecionar um contexto já calculado não invalida suas entradas. */
function selecionar() {
  dados().dashboardScenarioId=cenario().id;
  dados().offer.contextId=contexto();
  el("aviso").hidden=true;
  if(!pendente) resultados=matriz();
  mostrar();
}
el("perfil").onchange=el("horas").onchange=el("objetivo").onchange=selecionar;
window.onhashchange=()=>{
  if(!doc)return;
  if(document.body.classList.contains('tools')){
    history.replaceState(null,'',document.querySelector('nav a[aria-current]')?.hash||'#resumo');
    return;
  }
  el("aviso").hidden=true;
  mostrar();
  document.querySelector("h1").focus({preventScroll:true});
  window.scrollTo(0,0);
};

/** Evita manter dicas abertas ao sair pelo teclado. */
function dispensar() {
  document.querySelectorAll(".hint").forEach(h=>h.classList.add("dismissed"));
}
for(const d of [el("ajuda"),el("guia")]) d.onclose=dispensar;
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape") return;
  // Escape dispensa primeiro a dica de foco, preservando a edição no diálogo.
  const dica=editor.querySelector(".hint:not(.dismissed):is(:hover,:focus-within) [role=tooltip]");
  if(editor.open&&!el("guia").open&&dica?.getClientRects().length) e.preventDefault();
  dispensar();
});
for(const evento of ["pointerenter","focusin"]) {
  document.addEventListener(evento,e=>{
    if(e.target.matches?.(".hint, .hint button")) e.target.closest(".hint").classList.remove("dismissed");
  },true);
}
document.addEventListener("focusin",e=>{
  if(!e.target.closest("main")) return;
  const nav=document.querySelector("nav").getBoundingClientRect();
  if(nav.top>innerHeight/2&&e.target.getBoundingClientRect().bottom>nav.top-6)
    e.target.scrollIntoView({block:"center"});
});
/** O estudo só cria o exemplo e consulta o BCB após o aceite desta sessão. */
function iniciarPlanejador(){
  doc=amostra();
  Motor.iniciarManutencao(doc);
  resultados=matriz();
  mostrar();
  consultarSalario();
}

/** Reserva o mesmo documento para as ferramentas completas e o resumo. */
function ferramentas(destino) {
  editor.close();
  const host=el("oficina");
  host.hidden=false;
  document.body.classList.add("tools");
  window.scrollTo(0,0);
  Motor.openTools(host,doc,destino,(valor,alterado)=>{
    host.hidden=true;
    document.body.classList.remove("tools");
    if(alterado){
      doc=valor;
      carregarGrade();
      const c=Motor.contextos.find(x=>x.id===dados().offer.contextId);
      const grupo=dados().dashboardScenarioId||c?.scenarioId;
      el("perfil").selectedIndex=Math.max(0,Motor.cenarios.findIndex(s=>s.id===grupo));
      if(c&&c.scenarioId===grupo){
        el("horas").selectedIndex=grade.hours.findIndex(x=>x.id===c.scheduleId);
        el("objetivo").selectedIndex=grade.goals.findIndex(x=>x.id===c.objectiveId);
      }
      mudou();
    }else {Motor.activate(grade);mostrar();}
    window.scrollTo(0,0);
    document.querySelector(".quick-tools button").focus({preventScroll:true});
  });
  host.querySelector("button").focus();
}
/** A conversão só altera o campo depois da confirmação explícita. */
function converterValor(id) {
  const dialog=el("converter"),field=el(id);
  const dispose=Motor.convert(el("conversao"),valor=>{
    field.value=valor;
    field.dispatchEvent(new Event("input",{bubbles:true}));
    dialog.close();
    field.focus();
  });
  dialog.addEventListener("close",dispose,{once:true});
  dialog.showModal();
}

return {iniciarPlanejador, avisar, mensagem};
}
