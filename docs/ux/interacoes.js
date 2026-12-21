/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";
const el = id => document.getElementById(id);
const icone = Motor.icone;
const destinos = {resumo:"Viabilidade do negócio", jornadas:"Comparar jornadas", custos:"Custos do mês", relatorio:"Relatório mensal"};
const destino = () => Object.hasOwn(destinos,location.hash.slice(1)) ? location.hash.slice(1) : "resumo";
let grade=Motor.defaults();
grade.cycle={km:"10",minutes:"30"};
const duracao=h=>String(h.value).replace(".",",");
const nomes = ["Combustível","Fixos e recorrentes","Variáveis","Dízimo (10%)","Extraordinárias","Encargos fixos","Imposto simulado","Manutenção vinculada","Retorno","Oferta / pacto"];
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
function amostra(soCustos=false) {
  const doc=Motor.newCalculationDocument(), x=doc.inputs;
  doc.competence="2026-12";
  x.grid=grade;
  x.fuel.ethanol.price="4,00";
  x.dashboardScenarioId=Motor.cenarios[1].id;
  if(!soCustos)x.offer.contextId=contexto(1,1,1);
  const valores=[[[3020,118],[5460,239],[6580,312],[7700,374]],[[2560,125],[4820,250],[5940,335],[7060,412]],[[2110,137],[3950,267],[4830,370],[5710,455]]];
  Motor.cenarios.forEach((c,p)=>{
    x.fixedExpensesByScenario[c.id]=[["Seguro","275"],["Financiamento","550"],["Lavagem · Recorrente","105"],["Plano de dados · Recorrente","80"]]
      .map(([name,amount])=>({id:Motor.newPlannerId(),name,amount,period:"month",enabled:true,archived:false}));
    x.usageExpensesByScenario[c.id]=[{id:Motor.newPlannerId(),name:"Reserva de manutenção",unit:"km",
      valuesByUnit:{km:{rate:"0,30",quantity:["1400","1620","1750"][p]}},enabled:true,archived:false}];
    if(soCustos)return;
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
function matriz(fonte=doc,p=perfil()) {
  const lote=new Map();
  return grade.hours.map((_,j)=>grade.goals.map((_,o)=>Motor.projetar(fonte,p,contexto(j,o,p),lote)));
}
let resultados,porPerfil;
function usarResultados(gradeCompleta){
  porPerfil=gradeCompleta;
  resultados=porPerfil[perfil()];
  pendente=false;
}
/** Mantém os números essenciais à vista, reservando a ajuda para a definição. */
let foraEstudo="";
function faixaOferta(d){
  const k=numero(atual().totalDistanceKm), v=d.projection.value;
  const num=x=>Number(x.numerator)/Number(x.denominator);
  const op=num(v.operatingCost),g=num(v.remainingRevenueFactor);
  const divisor=k*(1-numero(foraEstudo)/100);
  if(!(k>0&&g>0&&divisor>0)||d.meta==null)return null;
  const piso=m=>Math.ceil((op+num(v.pledgeFixed)+m)*100/(g*divisor))/100;
  const a=piso(0),b=piso(num(d.projection.goal.value));
  return {custo:moeda(op/k),amarelo:moeda(a),verde:moeda(b),valido:a<b,fora:foraEstudo};
}
function referenciasHora(d){
  const w=atual()?.week,h=w?Motor.contarSemana(w).efetivos*grade.hours[jornada()].value:0;
  const v=d.projection.value,num=x=>Number(x.numerator)/Number(x.denominator);
  const g=num(v.remainingRevenueFactor),base=num(v.operatingCost)+num(v.pledgeFixed);
  if(!(h>0&&g>0)||d.meta==null)return null;
  const m=num(d.projection.goal.value),up=x=>moeda(Math.ceil(x*100/h)/100);
  return {receber:up((base+m)/g),lucro:up(m),equilibrio:up(base/g),projetado:moeda(num(v.netProfit)/h)};
}
function semaforo(d,papel=false){
  const r=faixaOferta(d),h=referenciasHora(d);
  if(pendente&&!papel)return '<div class="sinais">Recalcule antes de configurar o semáforo.</div>';
  const base=r?.fora?`Pisos por km da oferta · ${esc(r.fora)}% dos km fora do cartão`:"Por km total · confirme a distância antes de transferir";
  const conteudo=!r?.valido?"Faixas indisponíveis. Confira distância, meta, deduções e precisão das faixas.":
    `<div class="trio"><span>Custo/km<b>${r.custo}</b></span><span>Amarelo/km<b>${r.amarelo}</b></span><span>Verde/km<b>${r.verde}</b></span></div>
      <small>${base}</small>`;
  return `<div class="sinais"><b>Referências para o semáforo</b>${conteudo}
    <div class="por-hora"><span>Receber no mínimo/h<b>${h?.receber??"Pendente"}</b></span><span>Lucro mínimo/h<b>${h?.lucro??"Pendente"}</b></span></div>
    <small>Por hora conectada · meta ${Motor.label(grade.goals[objetivo()].value)}</small>
    <small>Equilíbrio ${h?.equilibrio??"pendente"}/h · Lucro projetado ${h?.projetado??"pendente"}/h</small>
    ${papel?"":acao("baseCartao","Ajustar km da oferta","Pencil","text")}
    ${papel?"":'<details><summary>Como usar os valores</summary><p>Custo operacional por km rodado, incluindo fixos e uso. Confira a composição no veículo ativo. O amarelo começa no equilíbrio e o verde na meta. Os dois pisos já consideram as deduções.</p><p>Se o aplicativo contar só embarque e viagem, ajuste os km fora da oferta. O mínimo a receber cobre custos e lucro da meta. A hora conectada inclui espera e reposicionamento e pode diferir do tempo anunciado. Compare também nota, região e demanda. As médias orientam a configuração manual e não garantem o resultado de cada corrida.</p></details>'}</div>`;
}
function destaque(d) {
  const saldo = d.sinal;
  return `<section class="hero">
    ${semaforo(d)}
    <div class="scene">
      <div class="concept">${pendente ? "Prévia · Lucro líquido" : "Lucro líquido projetado"}
        <span class="hint">
          <button class="square" data-open="ajuda" aria-haspopup="dialog" aria-label="Entender o lucro líquido" aria-describedby="tip">${icone("CircleHelp")}</button>
          <span id="tip" role="tooltip">Repasse menos os custos e as deduções incluídas. Toque para ver a conta.</span>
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


function precos(d,j){
  if(d.status!=="ready")return "";
  const k=Number(dados().projectionsByContext[contexto(j)].totalDistanceKm.replace(",","."));
  if(!(k>0))return '<span class="precos">Sem distância para rateio</span>';
  const v=d.projection.value,num=x=>Number(x.numerator)/Number(x.denominator);
  const g=num(v.remainingRevenueFactor),a=num(v.operatingCost)+num(v.pledgeFixed);
  const piso=x=>g>0?moeda(Math.ceil(x*100/(g*k))/100):"Inviável";
  const rotulo=num(v.netProfit)<0?"Prejuízo":d.sinal==null?"Meta pendente":d.sinal<0?"Cobre custos · abaixo da meta":"Meta atingida";
  return `<span class="precos"><span class="diagnostico ${num(v.netProfit)<0?"bad":d.sinal>=0?"good":""}">${k.toLocaleString("pt-BR")} km · ${rotulo}</span>
    <span>Fixos/km<b>${moeda(numero(d.parcelas[1])/k)}</b></span><span>Custo/km<b>${moeda(num(v.plannedTotalCost)/k)}</b></span>
    <span>Repasse/km<b>${moeda(num(v.revenue)/k)}</b></span><span>Equilíbrio/km<b>${piso(a)}</b></span>
    <span>Meta/km<b>${d.meta==null?"Pendente":piso(a+num(d.projection.goal.value))}</b></span></span>`;
}
/** Compara cada objetivo com sua própria projeção, inclusive se faltar um dos pares. */
function comparacao(lista, resumo) {
  return `<section class="card comparison">
    <div class="row"><h2>${resumo?"Comparar jornadas":"Lucro líquido por jornada"}</h2>
    ${resumo?'<a href="#jornadas">Ver detalhes '+icone("ArrowRight")+'</a>':acao("cenarios","Gerenciar","SlidersHorizontal","text")}</div>
    <p>Lucro líquido mensal e repasse necessário por km total, incluindo trechos vazios. O custo inclui os fixos e as deduções sobre o repasse previsto. Nos pisos, as deduções são recalculadas sobre o valor necessário.</p>
    <p>Compare os pisos com o que recebe do aplicativo após as retenções. Se o preço mudar a demanda, ajuste as horas e os km. A projeção não garante vendas.</p>
    ${lista.map((par,j)=>`<button class="matrix" data-choice="${j}" aria-pressed="${j===jornada()}">
      <b>${icone(j===jornada()?"CircleCheck":"Clock3")}${duracao(grade.hours[j])} h/dia${origemDaJornada(j)}</b>
      <strong><small>Lucro líquido</small>${reais(par[objetivo()].lucro)}</strong>
      ${precos(par[objetivo()],j)}
      ${resumo?"":resumoDeducoes(par[objetivo()],j)}<span class="goal-list">${par.map((r,i)=>`<span class="${r.saldo==null?"":r.sinal>=0?"good":"bad"}"><small>${Motor.label(grade.goals[i].value)}</small>${r.status==="ready"?situacao(r.saldo,r.sinal):"Sem dados"}</span>`).join("")}</span>
    </button>`).join("")}
    ${resumo?"":"<p>Selecione uma jornada para explorar os custos. Com os mesmos dados, os perfis dão o mesmo resultado. Altere as premissas de um perfil para testar outra hipótese.</p>"}</section>`;
}
/** Identifica as rubricas incluídas, sem confundir zero com exclusão. */
function parcelas(d) {
  const x=atual(),sem=x.excludedGroups||{};
  const guiado=!!dados().veiculo;
  const inclui=[guiado||x.sources?.ethanol?.enabled,guiado||!sem.fixed,guiado||!sem.usage,x.titheEnabled,!sem.extraordinary,
    !sem.fixedTaxes,x.taxMode==="on",x.sources?.maintenance?.enabled,!sem.returns,!!x.pledge];
  return d.parcelas.map((valor,i)=>({nome:i===0&&guiado?"Energia e combustível":i===9&&x.pledge?nomes[i]+(x.pledge.mode==="amount"?" (fixa)":" ("+esc(x.pledge.value)+"%)"):nomes[i],valor,i,incluida:inclui[i]}));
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
  const c=dados().veiculo;
  const e=dados().fuel.ethanol;
  return `<section class="card vehicle"><div class="row"><h2>${icone("CarFront")}Veículo e consumo</h2>
    ${acao("veiculo","Editar","Pencil","text")}</div><p>${c?resumoVeiculo(c):`Etanol · ${esc(e.price||"—")} R$/L · ${esc(e.efficiency||"—")} km/L`}</p>${c?acao("essenciais","Revisar custos essenciais","ShieldCheck","text"):""}</section>`;
}
/** Composição impressa a partir do resultado confirmado, sem campos interativos. */
function relatorio(d) {
  const x=atual(),e=dados().fuel.ethanol;
  const linhas=parcelas(d);
  const extras=x.excludedGroups?.extraordinary?{}:x.extraordinaryByMonth?.[doc.competence]||{};
  return `<div class="letterhead">${icone("Dobra")}Lucro de Bordo <small>${origem} · ${mes()}</small></div>
    <h2>Orçamento mensal</h2><p>${resumoContexto()} · S = ${moeda(grade.salary.amount)} (${grade.salary.month})</p>
    <div class="result">Lucro líquido projetado <strong>${reais(d.lucro)}</strong></div>
    <p>${d.margem==null?"Margem indefinida":'Margem de '+d.margem+'%'} sobre o repasse projetado ao motorista. ${analitico?"Meta · "+reais(d.meta)+" · "+situacao(d.saldo,d.sinal):""}</p>
    <div class="sheet-grid"><table><caption>Composição do resultado</caption><thead><tr><th>Item</th><th>Valor mensal</th></tr></thead>
      <tbody><tr><th scope="row">Repasse projetado</th><td>${reais(d.receita)}</td></tr>
      ${linhas.filter(r=>r.incluida).map(r=>`<tr><th scope="row">${r.nome}</th><td>${reais(r.valor)}</td></tr>`).join("")}
      <tr><th scope="row">Total de deduções</th><td>${reais(d.total)}</td></tr></tbody></table>
    <div>${semaforo(d,true)}<div id="limites-corrida"></div></div></div>
    <h3>Premissas da simulação</h3>${x.week?"<p>"+textoSemana(x.week,grade.hours[jornada()].value)+" · Projeção baseada em "+x.week.basis.count+" dias.</p>":""}<p>${esc(x.assumption)} · ${esc(x.totalDistanceKm||"—")} km no mês.</p>
    ${dados().veiculo?"<p>"+resumoVeiculo(dados().veiculo)+"</p>":x.sources?.ethanol?.enabled?`<p>Etanol a ${esc(e.price)} R$/L · Consumo de ${esc(e.efficiency)} km/L.</p>`:""}
    ${Object.entries(extras).filter(([,a])=>a.enabled).map(([key,a])=>`<p>${Motor.extraordinaryLabels[key]} · ${esc(a.basis)} · R$ ${esc(a.amount)} previstos, R$ ${esc(a.covered)} cobertos · adicional ${reais(Motor.exibir(Motor.extraordinaryItemCost(key,a)))}.</p>`).join("")}
    ${!x.excludedGroups?.extraordinary&&numero(x.extraordinary)>0?"<p>Outras despesas do mês · "+moeda(x.extraordinary)+"</p>":""}<p>Fora do cálculo · ${linhas.filter(r=>!r.incluida).map(r=>r.nome).join(", ")||"nenhum grupo"}.</p>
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
  orientarResumo(rota,ok);
  el("conta").textContent=ok?`${reais(d.receita)} − ${reais(d.total)} = ${reais(d.lucro)}.`:"";
  document.querySelector(".sr").textContent=resumoContexto()+". "+el("estado").textContent+". "+reais(d.lucro);
}
