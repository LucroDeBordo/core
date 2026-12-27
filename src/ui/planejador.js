/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
/** Uma instância por página. O acesso libera a primeira projeção. */
export function montar(Motor){
/* MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-018 · _RCF/prototipo-responsivo.md */

/* módulo: interacoes */
const el = id => document.getElementById(id);
const icone = Motor.icone;
const destinos = {resumo:"Viabilidade do negócio", jornadas:"Comparar jornadas", custos:"Custos do mês", relatorio:"Relatório de viabilidade"};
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
    x.usageExpensesByScenario[c.id]=[];
    if(soCustos)return;
    valores[p].forEach(([r,l],j)=>{
      for(const o of grade.goals.keys()) {
        const id=contexto(j,o,p);
        x.offer.flowByContext[id]={offers:"6",rating:"90",zone:"85",green:"65",occupancy:"75",
          pickup:"5",trip:"13",reposition:"4",other:"3",zoneBasis:"conditional",greenBasis:"conditional",
          zoneAssumption:"Exemplo fictício",greenAssumption:"Exemplo fictício",monthlyLostDays:"2",averageDriverPayout:""};
        x.projectionsByContext[id]={...inicial(),revenue:String(r),
        assumption:"Exemplo fictício de repasse mensal ao motorista",totalDistanceKm:String(l*68/10).replace(".",","),
        excludedGroups:{returns:true,usage:true}};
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
function semaforo(d,papel=false){
  const r=d.precos?.semaforo,h=d.hora;
  if(pendente&&!papel)return '<div class="sinais">Recalcule antes de configurar o semáforo.</div>';
  const base=r?.iguais?"Faixas indistinguíveis em centavos. Revise a meta.":d.inviavel?"Deduções consomem o repasse. Reveja os percentuais.":r?.fora?`Custo por km rodado · pisos por km da oferta · ${esc(r.fora)}% dos km fora do cartão`:"Por km total · confirme a distância antes de transferir";
  const conteudo=!r?"Faixas indisponíveis. Confira distância, meta, deduções e precisão das faixas.":
    `<div class="trio"><span>Custo/km<b>${reais(r.custo)}</b></span><span>Amarelo/km<b>${reais(r.amarelo)}</b></span><span>Verde/km<b>${reais(r.verde)}</b></span></div>
      <small>${base}</small>`;
  return `<div class="sinais"><b>Referências para o semáforo</b>${conteudo}
    <div class="por-hora"><span>Receber no mínimo/h<b>${reais(h?.receber)}</b></span><span>Lucro mínimo/h<b>${reais(h?.lucro)}</b></span></div>
    <small>Por hora conectada · meta ${Motor.label(grade.goals[objetivo()].value)}</small>
    <small>Equilíbrio ${reais(h?.equilibrio)}/h · Lucro projetado ${reais(h?.projetado)}/h</small>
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


function precos(d){
  if(d.status!=="ready")return "";
  const p=d.precos;
  if(!p)return '<span class="precos">Sem distância válida para rateio</span>';
  const rotulo=p.prejuizo?"Prejuízo":d.sinal==null?"Meta pendente":d.sinal<0?"Cobre custos · abaixo da meta":"Meta atingida";
  const piso=x=>x==="Inviável"?x:reais(x);
  return `<span class="precos"><span class="diagnostico ${p.prejuizo?"bad":d.sinal!=null&&d.sinal>=0?"good":""}">${p.km} km · ${rotulo}</span>
    <span>Fixos/km<b>${reais(p.fixos)}</b></span><span>Total/km<b>${reais(p.custo)}</b></span>
    <span>Repasse/km<b>${reais(p.repasse)}</b></span><span>Equilíbrio/km<b>${piso(p.equilibrio)}</b></span>
    <span>Meta/km<b>${piso(p.meta)}</b></span></span>`;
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
      ${precos(par[objetivo()])}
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
function diferenca(d){
  if(d.status!=="ready"||d.sinal==null)return "Dados pendentes";
  if(d.sinal>=0)return "Meta atingida";
  if(d.inviavel)return "Aumentar o repasse não resolve";
  return d.adicional?"+"+reais(d.adicional):"Dados pendentes";
}
function diagnostico(d){
  const alvo=objetivo(),ajuste=diferenca(d);
  const alternativas=grade.hours.filter((_,i)=>resultados[i][alvo].sinal!=null&&resultados[i][alvo].sinal>=0);
  const opcoes=alternativas.length?"Alcançam a meta neste perfil sob as premissas · "+alternativas.map(h=>duracao(h)+" h/d").join(", "):
    "Nenhuma jornada calculada neste perfil demonstra atingir a meta.";
  const resumo=d.sinal<0?`<p class="deficit"><b>${ajuste.startsWith("+")?"Repasse mensal necessário além do previsto · ":""}${ajuste}</b>. ${opcoes} Confirme preço e demanda antes de mudar a jornada.</p>`:"";
  if(!analitico)return resumo;
  return resumo+`<section class="ajustes"><h3>Ajustes para a meta de ${reais(d.meta)}</h3>
    <p>O adicional mensal cobre a falta de lucro após deduções, mantendo horas, km e custos operacionais. A venda nesse preço e o volume de corridas dependem da demanda. Se o ritmo mudar, recalcule.</p>
    <table><thead><tr><th>Perfil e jornada</th><th>Lucro projetado</th><th>Repasse adicional</th></tr></thead><tbody>
    ${porPerfil.map((lista,p)=>lista.map((par,j)=>{
      const r=par[alvo];
      return `<tr><th scope="row">${esc(Motor.cenarios[p].name)} · ${duracao(grade.hours[j])} h/d</th><td>${reais(r.lucro)}</td><td>${diferenca(r)}</td></tr>`;
    }).join("")).join("")}</tbody></table></section>`;
}
/** Composição impressa a partir do resultado confirmado, sem campos interativos. */
function relatorio(d) {
  const x=atual(),e=dados().fuel.ethanol;
  const linhas=parcelas(d);
  const extras=x.excludedGroups?.extraordinary?{}:x.extraordinaryByMonth?.[doc.competence]||{};
  return `<div class="letterhead">${icone("Dobra")}Lucro de Bordo <small>${origem} · ${mes()}</small></div>
    <h2>Viabilidade do negócio</h2><p>${resumoContexto()} · S = ${moeda(grade.salary.amount)} (${grade.salary.month})</p>
    <div class="result">Lucro líquido projetado <strong>${reais(d.lucro)}</strong></div>
    <p>${d.margem==null?"Margem indefinida":'Margem de '+d.margem+'%'} sobre o repasse projetado ao motorista. ${analitico?"Meta · "+reais(d.meta)+" · "+situacao(d.saldo,d.sinal):""}</p>
    ${semaforo(d,true)}
    <div class="sheet-grid"><table><caption>Composição do resultado</caption><thead><tr><th>Item</th><th>Valor mensal</th></tr></thead>
      <tbody><tr><th scope="row">Repasse projetado</th><td>${reais(d.receita)}</td></tr>
      ${linhas.filter(r=>r.incluida).map(r=>`<tr><th scope="row">${r.nome}</th><td>${reais(r.valor)}</td></tr>`).join("")}
      <tr><th scope="row">Total de deduções</th><td>${reais(d.total)}</td></tr></tbody></table>
    <div id="limites-corrida"></div></div>
    ${diagnostico(d)}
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

/* módulo: cenarios */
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
        const n=Number(lerValor(row.querySelector("input")).replace(",","."));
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

/* MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-018 · _RCF/prototipo-responsivo.md */

/* módulo: editores */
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
/** FT-067 · Só a apresentação recebe pontos de milhar e zeros de preenchimento.
 * O texto decimal original segue para o motor, inclusive quando inválido. */
const edicoesNumericas=new WeakMap();
function lerValor(input){
  const estado=edicoesNumericas.get(input);
  return estado?.tela===input.value?estado.texto.replace(/^(\d+),$/,"$1"):input.value.trim();
}
function mostrarValor(input,texto,cursor){
  const estado=edicoesNumericas.get(input);
  const limite=estado?.limite??input.maxLength;
  const dinheiro=estado?.dinheiro??input.labels[0]?.textContent.includes("R$");
  const valido=/^\d+(,\d*)?$/.test(texto);
  let tela=texto;
  if(valido){
    const [inteiro,fracao=""]=texto.split(",");
    tela=inteiro.replace(/\B(?=(\d{3})+$)/g,".");
    if(dinheiro||texto.includes(","))tela+=","+fracao.padEnd(dinheiro?2:0,"0");
  }
  // A pontuação visual não consome o limite de caracteres da entrada.
  if(dinheiro){input.placeholder="0,00";input.classList.add("monetario")}
  input.removeAttribute("maxlength");
  edicoesNumericas.set(input,{texto,tela,limite,dinheiro,valido});
  if(input.value!==tela)input.value=tela;
  if(cursor!==undefined){
    let pos=0;
    while(pos<tela.length&&cursor>0){
      if(!valido||tela[pos]!==".")cursor--;
      pos++;
    }
    input.setSelectionRange(pos,pos);
  }
}
function prepararValores(form){
  for(const input of form.querySelectorAll('input[inputmode="decimal"]'))if(!edicoesNumericas.has(input))mostrarValor(input,input.value.trim());
}
/** Aceita colagem brasileira e o ponto decimal de teclado. Não reinterpreta grupos incompletos. */
function trechoNumerico(texto,dinheiro){
  let t=texto.trim();
  if(dinheiro)t=t.replace(/^R\$\s*/,"");
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t))return t.replaceAll(".","");
  return /^\d*\.\d*$/.test(t)?t.replace(".",","):t;
}
/** Moeda digitada pelo fim desloca os centavos. Colagem, substituição no meio
 * e fracionários explícitos conservam o texto decimal sem conversão binária. */
function digitarCentavos(campo,e,estado){
  const {selecao,tela,texto,dinheiro,limite}=estado;
  if(!dinheiro||!selecao)return false;
  const [a,b]=selecao;
  const substituir=a===0&&b===tela.length;
  if(!substituir&&(a!==b||b!==tela.length||!estado.valido||estado.fracao||texto.split(",")[1]?.length>2))return false;
  const apagar=e.inputType==="deleteContentBackward";
  if(!apagar&&(e.inputType!=="insertText"||!/^[0-9,.]$/.test(e.data)))return false;
  if(apagar&&substituir)return false;
  const anterior=substituir?"":estado.digitos??tela.replace(/\D/g,"").replace(/^0+(?=\d)/,"");
  if(e.data===","||e.data==="."){
    const inteiro=(substituir?"":estado.digitos??texto.split(",")[0])||"0";
    mostrarValor(campo,inteiro+",",inteiro.length+1);
    edicoesNumericas.get(campo).fracao=true;
    return true;
  }
  const digitos=(apagar?anterior.slice(0,-1):anterior+e.data).replace(/^0+(?=\d)/,"");
  const bruto=digitos.padStart(3,"0");
  const valor=digitos?bruto.slice(0,-2)+","+bruto.slice(-2):"";
  if(limite>=0&&valor.length>limite){
    campo.value=tela;
    campo.setSelectionRange(a,b);
    return true;
  }
  mostrarValor(campo,valor,valor.length);
  edicoesNumericas.get(campo).digitos=digitos;
  return true;
}
editor.addEventListener("beforeinput",e=>{
  const campo=e.target,estado=edicoesNumericas.get(campo);
  if(!estado||e.isComposing||estado.tela!==campo.value)return;
  estado.selecao=[campo.selectionStart,campo.selectionEnd];
},true);
editor.addEventListener("input",e=>{
  const campo=e.target,estado=edicoesNumericas.get(campo);
  if(!estado||e.isComposing||!e.inputType&&estado.tela===campo.value)return;
  if(digitarCentavos(campo,e,estado))return;
  const {tela,texto,limite,dinheiro,valido,selecao}=estado;
  let valor=trechoNumerico(campo.value,dinheiro),cursor=valor.length;
  if(selecao&&valido&&!e.inputType?.startsWith("history")){
    const [a,b]=selecao;
    const logico=i=>tela.slice(0,i).replaceAll(".","").length;
    let inicio=logico(a),fim=logico(b);
    const apagar=e.inputType?.startsWith("delete");
    if(apagar&&a===b){
      inicio=logico(campo.selectionStart);
      fim=logico(tela.length-(campo.value.length-campo.selectionStart));
      if(inicio===fim){
        if(e.inputType.endsWith("Backward"))inicio=Math.max(0,inicio-1);
        else fim++;
      }
    }
    // Um toque na fração permite editar também os centavos sugeridos.
    const base=inicio>texto.length?tela.replaceAll(".","").slice(0,inicio):texto;
    const inserir=apagar?"":trechoNumerico(campo.value.slice(a,campo.selectionStart),dinheiro);
    valor=base.slice(0,inicio)+inserir+base.slice(fim);
    cursor=inicio+inserir.length;
  }
  if(valor.length>limite&&limite>=0){
    mostrarValor(campo,texto);
    if(selecao)campo.setSelectionRange(...selecao);
    return;
  }
  mostrarValor(campo,valor,cursor);
  if(estado.fracao&&valor.includes(","))edicoesNumericas.get(campo).fracao=true;
},true);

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
  recolherDica();
  editor.innerHTML=`<form novalidate><div class="cap"><div class="row"><h2 id="edTitle">${titulo}</h2>${fechar()}</div>
    <p>${esc(sub)}</p><div id="mudanca" role="status" hidden>Resultados desatualizados para esta edição. Aplique e recalcule.</div></div>
    <div class="campos">${corpo}</div>
    ${aplicar?`<div class="base"><div id="previa" aria-live="polite"></div><div class="actions">
      ${acao(voltar?"config":"fechar",voltar?"Voltar":"Cancelar",voltar?"ArrowLeft":"X")}
      <button class="primary">${icone(botao.startsWith("Avançar")?"ChevronRight":"Check")}${botao}</button></div></div>`:""}</form>`;
  const form=editor.querySelector("form");
  prepararValores(form);
  if(!editor.open) editor.showModal();
  editor.scrollTop=0;
  editor.querySelector(".square").focus({preventScroll:true});
  if(!aplicar) return;
  form.oninput=e=>{
    e.target.removeAttribute("aria-invalid");
    el("mudanca").hidden=!!form.querySelector(".ficha,[data-etapa]");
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
  recolherDica();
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
  const v=lerValor(el(id));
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
function descricao(r,km) {
  const item=origemItem(r);
  if(r.unit) {
    const v=(km===undefined?daJornada(r):Motor.porDistancia(r,km)).valuesByUnit[r.unit];
    return `${esc(v?.quantity)}${r.byDistance?" km da jornada":""} × R$ ${esc(v?.rate)} / ${Motor.usageUnitNames[r.unit]}`;
  }
  if(r.percentage?.enabled) return `${esc(r.percentage.rate)}% de R$ ${esc(r.percentage.baseAmount)} · ${periodos[r.period]}`;
  return `${/^\d+(,\d{1,2})?$/.test(item.amount)?moeda(item.amount):"R$ "+esc(item.amount)} · ${periodos[item.period]}`;
}
/** Composição da projeção. A seleção e os filtros de cadastro são independentes. */
function composicao(d){
  const x=atual(),c=dados().veiculo;
  if(d.status!=="ready"||!x)return '<section class="card composicao"><h2>Composição pendente</h2><p>'+esc(d.reason||"Confira as premissas desta jornada.")+'</p>'+acao("config","Revisar dados","Settings2","text")+'</section>';
  const itens=[],avisos=[],revisar=[];
  function incluir(i,nome,base,valor,acaoItem,campo="",extra=""){
    const editar=acao(acaoItem,"","Pencil","square",'aria-label="Editar '+esc(nome)+'" data-campo="'+campo+'" '+extra);
    itens.push({i,valor,html:`<div class="rubrica" data-parcela="${i}"><i style="background:var(--c${i})"></i>
      <div><b>${esc(nome)}</b><small>${base}</small></div><strong>${reais(valor)}</strong>${editar}</div>`});
  }
  const p=parcelas(d);
  const formatar=(v,min=0)=>{
    if(!/^\d+(,\d+)?$/.test(v))return esc(v);
    const [inteiro,decimais=""]=v.split(",");
    const casas=decimais.padEnd(min,"0");
    return BigInt(inteiro).toLocaleString("pt-BR")+(casas?","+casas:"");
  };
  const km=formatar(x.totalDistanceKm)+" km";
  if(p[0].incluida){
    const nome=!c?"Etanol":c.tipo==="eletrico"?"Eletricidade":c.tipo==="plugin"?"Combustível e eletricidade":regrasCarro.fontes[c.fonte];
    const base=[];
    if(c&&c.tipo!=="eletrico"){
      const unidade=regrasCarro.unidades[c.fonte]||"L";
      base.push("R$ "+formatar(c.preco,2)+"/"+unidade+" · "+formatar(c.rendimento)+" km/"+unidade);
    }
    if(c&&(c.tipo==="plugin"||c.tipo==="eletrico"))base.push("R$ "+formatar(c.tarifaKwh,2)+"/kWh · "+formatar(c.autonomia)+" km/kWh"+(c.parcela?" · "+formatar(c.parcela)+"% em eletricidade":""));
    incluir(0,nome,km+" · "+(c?base.join(" · "):"Consumo após abatimentos"),p[0].valor,"veiculo",c?.tipo==="eletrico"?"tarifaKwh":"preco");
  }
  if(c){
    for(const [id,nome] of Object.entries(regrasCarro.fixos)){
      if(c[id+"Periodo"]==="na")avisos.push(esc(nome)+" · "+esc(c[id+"Motivo"]));
    }
    if(!x.excludedGroups?.fixed&&regrasCarro.prestacao(linhas("fixos")))avisos.push("Depreciação suspensa pelo financiamento");
    for(const {id,name,basis,grupo,monthly} of d.parcelasVeiculo){
      let base=esc(basis);
      if(grupo==="uso"){
        base="R$ "+formatar(c[id],2)+(c[id+"Base"]==="ciclo"?" a cada "+formatar(c[id+"Km"])+" km":"/km")+" · "+km;
      }else if(id!=="depreciacao")base="R$ "+formatar(c[id],2)+" · "+base;
      incluir(grupo==="uso"?2:1,name,base,Motor.exibir(monthly),"essenciais",id);
    }
  }
  for(const aba of Object.keys(grupos)){
    if(x.excludedGroups?.[chave(aba)])continue;
    for(const item of daAba(aba)){
      if(item.archived||!item.enabled)continue;
      const valor=Motor.exibir(Motor.mensal(daJornada(item),perfil(),doc.competence));
      const nome=origemItem(item).name;
      if(normalizarCusto(nome)==="reserva de manutencao")revisar.push("Reserva de manutenção anterior sem detalhamento. Revise os serviços e valores.");
      incluir(item.unit?2:1,nome||"Sem nome",descricao(item),valor,"editarParcela","",'data-aba="'+aba+'" data-id="'+esc(item.id)+'"');
    }
  }
  if(p[4].incluida){
    const extras=x.extraordinaryByMonth?.[doc.competence]||{};
    for(const [key,extra] of Object.entries(extras)){
      if(extra.enabled)incluir(4,Motor.extraordinaryLabels[key],esc(extra.basis)+" · Descontada a cobertura",Motor.exibir(Motor.extraordinaryItemCost(key,extra)),"budget");
    }
    if(numero(x.extraordinary)>0)incluir(4,"Outras despesas","Avulsa do mês",d.extraAvulsa,"opcoes","extra");
  }
  for(const [i,base,editorId,campo] of [
    [3,"10% do repasse","opcoes","dizimo"],[5,"Adicionais do mês","opcoes","encargo"],
    [6,esc(x.taxPercent)+"% do repasse","opcoes","aliquota"],[7,"Provisão após abatimentos","opcoes","manut"],
    [8,"Reposicionamento sem passageiro","retorno","volta"],[9,x.pledge?.mode==="amount"?"Valor mensal":"Sobre o repasse","opcoes","pactoAtivo"]
  ])if(p[i].incluida&&(i!==5||numero(x.fixedTaxes)>0))incluir(i,i===3?"Dízimo":p[i].nome,base,p[i].valor,editorId,campo);
  const centavos=v=>BigInt(v.replaceAll(".","").replace(",",""));
  const diferenca=centavos(d.total)-itens.reduce((s,r)=>s+centavos(r.valor),0n);
  const nota=(diferenca<0n?-diferenca:diferenca)>BigInt(Math.floor(itens.length/2))?
    '<p role="alert" class="nota">A composição diverge do total. Confira as parcelas antes de usar o resultado.</p>':diferenca?`<p class="nota">Arredondamento das linhas · ${diferenca>0n?"+":"−"}${moeda(Number(diferenca>0n?diferenca:-diferenca)/100)}. O total usa os valores antes de arredondar.</p>`:"";
  return `<section class="card composicao"><div class="soma"><h2>Composição do total</h2><strong>${reais(d.total)}</strong></div>
    <p>${pendente?"Prévia · ":""}${esc(resumoContexto())} · Valores mensais</p>
    ${itens.sort((a,b)=>a.i-b.i).map(item=>item.html).join("")||"<p>Nenhuma cobrança incluída.</p>"}${nota}
    ${avisos.length?'<p class="nota">Fora do total · '+avisos.join(" · ")+'</p>':""}
    ${revisar.length?'<p class="nota">'+revisar.join(" · ")+'</p>':""}
    <small>Edite cada valor na origem. Itens obrigatórios permanecem no cálculo enquanto aplicáveis.</small></section>`;
}
/** Lista rubricas do perfil, mantendo disponíveis as pausadas e arquivadas. */
const {servicos,comuns,normalizarCusto,erroIndividual}=Motor;
const todosOpcionais=()=>[...linhas("fixos"),...linhas("variaveis")];
function localizarComum(rows,s){
  return rows.find(r=>r.category===s.id)||rows.find(r=>!r.category&&
    ((s.id==="pedagio"&&r.unit==="passage"&&r.referenceId)||Motor.correspondeAoModelo(origemItem(r),s.id)));
}
function sugestoesCustos(g){
  const rows=g?g.extras:todosOpcionais(),c=g?g.car:dados().veiculo;
  const botoes=manutencao=>comuns.filter(s=>s.id.startsWith("servico")===manutencao&&!erroIndividual(s.name,c?.tipo)).map(s=>{
    const item=localizarComum(rows,s);
    const texto=item?(item.archived?"Arquivado":item.enabled?"Editar":"Inativo"):"";
    return '<button type="button" class="secondary" '+(g?"":'data-act="comum" ')+'data-comum="'+s.id+'">'+icone(item?"Pencil":"Plus")+
      esc(s.name)+(texto?'<small>'+texto+'</small>':"")+'</button>';
  }).join("");
  return '<section class="comuns"><b>Também faz parte do seu custo?</b><p>Inclua só o que você paga e confira o que o contrato já cobre.</p><div>'+botoes(false)+'</div>'+
    '<details><summary>Mais serviços de manutenção</summary><div>'+botoes(true)+'</div></details></section>';
}
function listaCustos(d) {
  const rows=daAba(grupo);
  const ativas=rows.filter(r=>r.enabled&&!r.archived);
  const excluida=atual()?.excludedGroups?.[chave(grupo)];
  const visiveis=rows.filter(r=>!ocultar||ativas.includes(r));
  return `<div class="gestao-custos">${composicao(d)}<section class="card ledger"><div class="row"><h2>${dados().veiculo?"Custos opcionais":"Meus custos"}</h2>${acao("adicionar","Adicionar","Plus","primary")}</div>
    ${sugestoesCustos()}<div class="grupos">${Object.entries(grupos).map(([k,[i,n]])=>acao(k,n,i,"tab",`aria-pressed="${k===grupo}"`)).join("")}</div>
    <div class="row filtro"><small>${ativas.length} ativos · ${cenario().name}</small>
    ${acao("filtrar",ocultar?"Mostrar todos":"Só ativos","ListFilter","text",`aria-pressed="${ocultar}"`)}</div>
    ${excluida?'<p class="nota">Grupo excluído deste contexto. '+acao("opcoes","Rever inclusão","Settings2","text")+'</p>':""}
    ${visiveis.map(r=>`<div class="lancamento">
      <div><b>${esc(origemItem(r).name||"Sem nome")}</b><small>${descricao(r)}</small></div>
      <strong>${r.archived?"Arquivado":!r.enabled?"Inativo":excluida?"Excluído":reais(Motor.exibir(Motor.mensal(daJornada(r),perfil(),doc.competence)))+" / mês"}</strong>
      <div class="rowControls">${r.archived?acao("restaurar","Restaurar","RotateCcw","text",`data-id="${esc(r.id)}"`):`
        <input type="checkbox" role="switch" aria-label="Ativar ${esc(origemItem(r).name)}" data-toggle="${esc(r.id)}" ${r.enabled?"checked":""}>
        ${acao("editar","","Pencil","square",`data-id="${esc(r.id)}" aria-label="Editar ${esc(origemItem(r).name)}"`)}
        ${acao("remover","","Trash2","square",`data-id="${esc(r.id)}" aria-label="Remover ${esc(origemItem(r).name)}"`)}`}</div></div>`).join("")||'<p class="empty">Nenhum item visível. Adicione um custo ou reveja o filtro.</p>'}
    ${avancado(`<p>Os fixos e recorrentes compartilham o grupo de despesas fixas no arquivo. Desligar o item mantém o cadastro. O filtro só muda esta lista.</p>${acao("opcoes","Grupos do cálculo","Settings2","text")}`)}
    </section></div><aside>${d.status==="ready"?custos(d).replace('href="#custos"','href="#resumo"').replace(">Editar ",">Resumo "):painelVazio()}${veiculo()}</aside>`;
}
/** Atalhos também disponíveis em uma projeção ainda vazia. */
function painelVazio() {
  return `<section class="card costs"><h2>Custos do perfil</h2><p>Inclua as despesas ou revise os grupos opcionais.</p>${acao("incluir","Adicionar custo","Plus","primary")}${acao("opcoes","Configurar grupos","Settings2")}</section>`;
}

/** Mantém os dados numéricos por unidade e só confirma a edição após validar a prévia. */
function editarItem(r,rascunho,aba=grupo,sugestao) {
  const grupo=rascunho?.grupo??aba;
  const variavel=grupo==="variaveis";
  const base=r||{id:Motor.newPlannerId(),name:"",enabled:true,archived:false,...sugestao?.modelo};
  const item=origemItem(base);
  const pc=base.percentage||{};
  const valores=structuredClone(base.valuesByUnit||{});
  let unidade=base.unit||"km";
  const campos=variavel?
    escolha("unidade","Unidade de cobrança",unidade,Motor.usageUnitNames,"Escolha a unidade da tarifa. O custo mensal é a tarifa multiplicada pelo uso mensal.")+
    campo("tarifa","Tarifa por unidade (R$)",valores[unidade]?.rate,"Preço de uma unidade. Para desgaste de R$ 0,12 por km, digite 0,12.")+
    liga("porKm","Usar os km de cada jornada",base.byDistance,"A tarifa acompanha a distância total projetada. Substitui a quantidade manual em todo o perfil.")+
    campo("quantidade","Quantidade no mês",valores[unidade]?.quantity,"Uso mensal neste perfil. Exemplo: digite 1200 para ver 1.200 km. A quantidade é independente da distância da jornada."):
    escolha("periodo","Periodicidade",item.period||"month",periodos,"Escolha o intervalo real da cobrança. O padrão é mensal. O equivalente mensal será calculado para você.")+
    campo("valor","Valor por período (R$)",item.amount,"Digite o valor de uma cobrança, sem multiplicar. R$ 80 a cada 15 dias representam R$ 160 por mês.");
  const percentual=variavel?"":liga("percentual","Calcular por percentual",pc.enabled,"Substitui o valor direto por base × taxa no período.")+
    `<div id="basePc">${campo("baseNome","Nome da base",pc.baseName,"Indique a origem da base, por exemplo valor do veículo.","text")}
    ${campo("baseValor","Base (R$)",pc.baseAmount,"Valor sobre o qual a taxa incide.")}
    ${campo("taxa","Taxa por período (%)",pc.rate,"Digite 4 para aplicar 4% sobre a base.")}</div>`;
  /** A leitura da prévia não grava, nem move o foco em campos incompletos. */
  function ler(validar) {
    const valor=id=>validar?decimal(id):lerValor(el(id));
    const name=el("nome").value.trim();
    if(validar){
      const c=rascunho?.car||dados().veiculo;
      const aviso=erroIndividual(name,c?.tipo);
      const rows=rascunho?rascunho.extras:todosOpcionais();
      if(rows.some(outro=>outro!==r&&normalizarCusto(origemItem(outro).name)===normalizarCusto(name)))
        erro("nome","Esse nome já existe. Edite o item cadastrado ou identifique a despesa distinta.");
      if(aviso)erro("nome",aviso);
      if(c?.manutencaoNome&&normalizarCusto(c.manutencaoNome)===normalizarCusto(name))
        erro("nome","Este serviço já faz parte dos custos do veículo.");
    }
    const linha={...base,name,enabled:el("ativo").checked};
    if(variavel) {
      const unit=el("unidade").value;
      if(unit==="km"&&el("porKm").checked)linha.byDistance=true;
      else delete linha.byDistance;
      const quantity=linha.byDistance?(base.valuesByUnit?.km?.quantity||""):valor("quantidade");
      return {...linha,unit,valuesByUnit:{...valores,[unit]:{rate:valor("tarifa"),quantity}}};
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
      valores[unidade]={rate:lerValor(el("tarifa")),quantity:lerValor(el("quantidade"))};
      unidade=el("unidade").value;
      mostrarValor(el("tarifa"),valores[unidade]?.rate||"");
      mostrarValor(el("quantidade"),valores[unidade]?.quantity||"");
    }
    if(!variavel){
      el("basePc").hidden=!el("percentual").checked;
      el("valor").disabled=el("percentual").checked;
    }
    if(variavel)preverDistancia();
    const item=ler(false);
    const m=item&&Motor.exibir(Motor.mensal(rascunho?Motor.porDistancia(item,rascunho.km):daJornada(item),perfil(),rascunho?.mes??doc.competence));
    const fator=item?.byDistance?"Tarifa × "+(rascunho?.km??atual()?.totalDistanceKm)+" km":variavel?"Tarifa × quantidade":({day:"30 dias",week:"30 ÷ 7 semanas",fortnight:"2 quinzenas",month:"1 mês",bim:"÷ 2 meses",tri:"÷ 3 meses",sem:"÷ 6 meses",year:"÷ 12 meses"})[el("periodo").value];
    el("previa").textContent=m?`${fator} · ${reais(m)}/mês${item.enabled?"":" (inativo)"}`:"Preencha os valores para ver o equivalente mensal.";
  }
  painel(r?"Editar custo":"Adicionar custo",grupos[grupo][1]+" · Todas as jornadas do perfil "+cenario().name,
    (sugestao?'<p class="nota">'+esc(sugestao.hint)+'</p>':"")+
    (r&&normalizarCusto(item.name)==="reserva de manutencao"?'<p class="nota">Reserva anterior sem detalhamento. Confira a composição e substitua por serviços individuais. A amostra antiga usava R$ 0,30/km apenas para demonstrar o cálculo.</p>':"")+
    campo("nome","Nome do custo",item.name,"Use uma descrição fácil de reconhecer. Não repita um gasto já coberto.","text")+
    campos+avancado(percentual+liga("ativo","Incluir no cálculo",base.enabled,"Desative para guardar sem somar.")),()=>{
      const item=ler(true);
      if(!item) return;
      const m=Motor.mensal(rascunho?Motor.porDistancia(item,rascunho.km):daJornada(item),perfil(),rascunho?.mes??doc.competence);
      if(m.status!=="ready") throw Error(m.reason);
      if(rascunho)return rascunho.salvar(item);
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
    ["dados","Banknote","Premissas da jornada","Informar dados ou projetar outros horários"],
    ["semana","CalendarDays","Semana de trabalho","Dias da semana, folgas e projeção mensal"],
    ["veiculo","Fuel","Veículo e combustível","Preço, consumo e tanque"],
    ["opcoes","SlidersHorizontal","Dízimo e outros ajustes","Oferta / pacto, despesas, impostos e grupos"],
    ["retorno","Route","Retorno sem passageiro","Distância, tempo e custo adicional"],
    ["incluir","Plus","Adicionar custo","Fixo, por uso ou recorrente"],
    ["finance","ShieldCheck","Reservas e provisões","Fundo, INSS, proteção e tributos"],
    ["budget","SlidersHorizontal","Orçamento completo","Metas, coberturas, referências e eventos"],
    ["offer","Route","Avaliar corrida","Faixas, destino, nota e retorno"],
    ["flow","Calculator","Demanda e jornada","Ofertas, ciclo e dias perdidos"],
    ["fuel","Fuel","Comparar combustíveis","Ciclos, preços e misturas"],
    ["maintenance","Settings2","Manutenção","Perfil e fundamento da provisão"],
    ["files","Download","Arquivos das ferramentas","Importe ou exporte os dados das ferramentas"],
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
function campoOferta(base=""){
  return campo("kmFora","Km fora da oferta (%)",base,"Do total rodado, qual percentual o aplicativo deixa de fora? Exemplo: 20 km de retorno em 100 km totais representam 20%. Informe zero somente se o app contar todos os km.","decimal",true);
}
function fracaoFora(){
  const v=decimal("kmFora",false);
  if(v&&!regrasCarro.kmForaValido(v))erro("kmFora","Os km da oferta precisam ser maiores que zero. Use de 0 a menos de 100%.");
  return v;
}
function editarOfertaKm(){
  painel("Distância no semáforo","Mesma proporção para todas as jornadas e perfis.",
    campoOferta(grade.kmFora)+"<p>Considere apenas os km já incluídos no total rodado. Deixe em branco para ver os pisos por km total. O ajuste muda os limites da oferta e preserva o orçamento.</p>",()=>{
      const fora=fracaoFora();
      if(fora)grade.kmFora=fora;else delete grade.kmFora;
      editor.close();mudou();
    });
}
function aplicarContexto(modificar,todas=el("ambas")?.checked) {
  const ids=[contexto()];
  if(todas) grade.goals.forEach((_,i)=>{if(i!==objetivo()) ids.push(contexto(jornada(),i))});
  const novos=ids.map(id=>{
    const r=structuredClone(dados().projectionsByContext[id]||inicial());
    modificar(r);
    return r;
  });
  ids.forEach((id,i)=>dados().projectionsByContext[id]=novos[i]);
}
/** Diferencia a hipótese de amostra do orçamento sem valores informados. */
function editarDados(novo=false,guia) {
  const x=novo?inicial():atual()||inicial();
  const padrao=novo?new Date().toLocaleDateString("sv-SE").slice(0,7):doc.competence;
  const campos=campo("mes","Mês de referência",padrao,"Base para ratear custos, contar dias e definir o salário de referência. Você pode simular uma rotina futura.","month")+
    campo("receita","Repasse mensal (R$)",x.revenue,"Valor previsto para o motorista após retenções da plataforma, antes dos seus custos. Não é a tarifa do passageiro.")+
    campo("km","Distância no mês (km)",x.totalDistanceKm,"Some embarque, viagem e deslocamentos vazios. O consumo em litros usa essa distância dividida pela eficiência.")+
    campo("fonte","Como estimou o repasse?",x.assumption,"Descreva a origem da estimativa. Exemplo: média dos últimos três extratos.","text")+
    avancado(liga("ambas","Usar em todas as metas",novo,"Copia repasse, distância e justificativa desta jornada, preservando as demais configurações.")+
    (novo||dados().veiculo?"":liga("incluirEtanol","Incluir combustível",!!x.sources?.ethanol?.enabled,"O custo estimado é distância ÷ consumo × preço.")));
  painel(novo?"Novo cálculo":"Jornada e receita",novo?cenario().name+" · 6 h/d · 100% · 1S":resumoContexto(),
    campos,()=>{
      const pacto=novo?pactoInformado():undefined;
      const competencia=el("mes").value;
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(competencia)) erro("mes","Escolha um mês válido.");
      const revenue=decimal("receita"),totalDistanceKm=decimal("km"),assumption=el("fonte").value.trim();
      if(!assumption) erro("fonte","Descreva como estimou o repasse.");
      if(novo) {
        return iniciarGuia(guia,{competencia,revenue,totalDistanceKm,assumption,pacto});
      }
      doc.competence=competencia;
      aplicarContexto(r=>{
        Object.assign(r,{revenue,totalDistanceKm,assumption});
        delete r.week;
        r.sources??={};
        r.sources.ethanol={counted:"0",...r.sources.ethanol,enabled:!!el("incluirEtanol")?.checked};
      });
      editor.querySelector("form").aplicarLote?.(); editor.close(); mudou();
    },()=>el("previa").textContent=novo?"Confira as premissas antes de seguir.":"A competência é comum a todo o arquivo.",novo?"Avançar para veículo":"Aplicar",!novo);
}
/** A fonte de etanol é única no contrato v16. */
function editarVeiculo() {
  const e=dados().fuel.ethanol;
  painel("Veículo e combustível","Preço e rendimento valem para todos os perfis",
    campo("preco","Preço do etanol (R$/L)",e.price,"Preço por litro do abastecimento. Sem cotação automática. A amostra usa R$ 4,00.")+
    campo("consumo","Consumo (km/L)",e.efficiency,"Quantos quilômetros percorre com um litro. O exemplo usa 6,8 km/L. Maior eficiência reduz o custo por km.")+
    avancado(campo("tanque","Tanque utilizável (L)",e.usableLitres,"Opcional. Ajuda a estimar autonomia. Não muda a despesa mensal.","decimal",true)),()=>{
      const price=decimal("preco",true,true),efficiency=decimal("consumo",true,true),usableLitres=decimal("tanque",false,true);
      dados().fuel.ethanol={price,efficiency,usableLitres};
      editor.close(); mudou();
    },()=>{
      const custo=Number(lerValor(el("preco")).replace(",","."))/Number(lerValor(el("consumo")).replace(",","."));
      el("previa").textContent=Number.isFinite(custo)&&custo>0?moeda(custo)+"/km · "+moeda(custo*numero(atual()?.totalDistanceKm||"0"))+" antes de abatimentos":"Informe preço e consumo positivos.";
    },"Aplicar",true);
}

/** Mantém valores de grupos excluídos para que possam ser reativados. */
function opcoes() {
  const x=atual()||inicial(), ex=x.excludedGroups||{};
  const nomesGrupos={fixed:dados().veiculo?"Fixos e recorrentes opcionais":"Fixos e recorrentes",usage:dados().veiculo?"Variáveis opcionais":"Variáveis",extraordinary:"Despesas extraordinárias",fixedTaxes:"Encargos fixos",returns:"Retorno sem passageiro"};
  const controles=Object.entries(nomesGrupos).map(([k,v])=>liga(k,v,!ex[k],"Inclui este grupo só no contexto selecionado.")).join("");
  painel("Dízimo e outros ajustes",resumoContexto(),
    liga("dizimo","Incluir dízimo de 10%",x.titheEnabled,"Sobre o repasse líquido da plataforma, antes das despesas. Ativo por padrão.")+camposPacto(x.pledge)+
    liga("tributo","Simular imposto",x.taxMode==="on","Percentual hipotético do repasse. Desativado no novo cálculo.")+
    campo("aliquota","Alíquota simulada (%)",x.taxPercent||"0","De 0 a 100. O exemplo não apura imposto legal.")+
    campo("extra","Outras despesas do mês (R$)",x.extraordinary,"Parcela avulsa fora dos itens já cadastrados. Padrão de R$ 0.")+
    campo("encargo","Encargos fixos adicionais (R$)",x.fixedTaxes,"Adicione somente a parte ainda não incluída em outras rubricas. Padrão de R$ 0.")+
    avancado(controles,"Grupos incluídos")+
    avancado((dados().veiculo?'<p>O custo de energia é obrigatório. Edite o veículo para ajustá-lo.</p>':liga("etanol","Incluir combustível",x.sources?.ethanol?.enabled,"Usa distância e preço do etanol.")+
      campo("contado","Combustível já coberto (R$)",x.sources?.ethanol?.counted||"0","Parcela já computada em outro item, descontada uma única vez."))+
      (dados().veiculo&&!x.sources?.maintenance?.enabled?'<p>Inclua cada serviço de manutenção em Custos. O histórico inclui itens já previstos no veículo.</p>':liga("manut","Provisão histórica",x.sources?.maintenance?.enabled,"Habilite só com hipótese adotada. Evite somar com uma reserva manual.")+
      campo("coberto","Manutenção já coberta (R$)",x.sources?.maintenance?.counted||"0","Reduz a provisão pelo valor já lançado.")+
      campo("motivo","Motivo da adoção",dados().maintenance.reason,"Ao ativar, justifique a hipótese de manutenção compartilhada pelo veículo.","text",true))),
    ()=>{
      const pacto=pactoInformado();
      const taxPercent=decimal("aliquota",el("tributo").checked);
      if(numero(taxPercent)>100) erro("aliquota","O percentual máximo é 100.");
      const extraordinary=decimal("extra",el("extraordinary").checked);
      const fixedTaxes=decimal("encargo",el("fixedTaxes").checked);
      const etanol=dados().veiculo?"0":decimal("contado",el("etanol").checked), manut=el("manut")?decimal("coberto",el("manut").checked):"0";
      const motivo=el("motivo")?.value.trim();
      if(el("manut")?.checked&&!motivo) erro("motivo","Descreva a origem da provisão.");
      aplicarContexto(r=>{
        definirPacto(r,pacto);
        Object.assign(r,{titheEnabled:el("dizimo").checked,taxPercent,taxMode:el("tributo").checked?"on":"off",extraordinary,fixedTaxes});
        r.excludedGroups=Object.fromEntries(Object.keys(nomesGrupos).map(k=>[k,!el(k).checked]));
        r.sources={ethanol:{enabled:!!el("etanol")?.checked,counted:etanol},
          ...(el("manut")?{maintenance:{...r.sources?.maintenance,enabled:el("manut").checked,counted:manut}}:r.sources?.maintenance?{maintenance:r.sources.maintenance}:{})};
      });
      if(el("manut")?.checked) Object.assign(dados().maintenance,{adopted:true,reason:motivo});
      editor.close(); mudou();
    },()=>{
      preverPacto();
      el("aliquota").disabled=!el("tributo").checked;
      el("extra").disabled=!el("extraordinary").checked;
      el("encargo").disabled=!el("fixedTaxes").checked;
      el("previa").textContent=el("dizimo").checked?
        (x.revenue?"Dízimo previsto · "+reais(Motor.previaPacto(x.revenue,{mode:"percent",value:"10"})):"Informe o repasse para prever o dízimo."):"Dízimo fora do cálculo.";
    },"Aplicar",true);
}
/** Separa o custo do trecho vazio de parcelas anteriormente apropriadas. */
function camposRetorno(r){
  return escolha("base","Base de cobrança",r.basis,{distance:"Por km",time:"Por hora"},"Escolha uma só base para evitar duplicação.")+
    campo("n","Retornos no mês",r.monthlyEquivalentReturns,"Quantidade estimada de trechos equivalentes no mês.")+
    campo("dist","Distância por retorno (km)",r.distanceKm,"Informe só o deslocamento vazio.")+
    campo("minutos","Duração por retorno (min)",r.durationMinutes,"Usada ao cobrar por hora. Não inclua o tempo da corrida.")+
    campo("porKm","Tarifa (R$/km)",r.variableCostPerKm,"Custo adicional por quilômetro de retorno.")+
    campo("porHora","Tarifa (R$/h)",r.timeRatePerHour,"Multiplicada pelos minutos divididos por 60.")+
    avancado(campo("abatido","Já coberto por retorno (R$)",r.alreadyCountedCost,"Opcional. Desconta o valor já calculado em outro grupo.","decimal",true));
}
function lerRetorno(r,on,validar=true){
  const basis=el("base").value;
  const ler=(id,ativo)=>validar?decimal(id,ativo):lerValor(el(id));
  return {...Motor.emptyReturnDraft,...r,basis,monthlyEquivalentReturns:ler("n",on),distanceKm:ler("dist",on),
    durationMinutes:ler("minutos",on),variableCostPerKm:ler("porKm",on&&basis==="distance"),
    timeRatePerHour:ler("porHora",on&&basis==="time"),alreadyCountedCost:ler("abatido",false)};
}
function baseRetorno(){
  el("porKm").disabled=el("base").value!=="distance";
  el("porHora").disabled=!el("porKm").disabled;
}
function retorno() {
  const r=dados().offer.returnsByContext[contexto()]||Motor.emptyReturnDraft;
  painel("Retorno sem passageiro",resumoContexto(),
    liga("volta","Incluir retorno",!!atual()&&!atual().excludedGroups?.returns,"Considere apenas o trecho adicional sem passageiro.")+
    camposRetorno(r),()=>{
      const on=el("volta").checked,obj=lerRetorno(r,on);
      dados().offer.returnsByContext[contexto()]=obj;
      aplicarContexto(x=>{x.excludedGroups={...x.excludedGroups,returns:!on}});
      editor.close(); mudou();
    },()=>{
      baseRetorno();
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
  a.download=`lucro-de-bordo-calculo-${doc.competence||"rascunho"}-${doc.calculationId.slice(0,8)}.json`;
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
  const novas=Motor.cenarios.map(()=>[]),lote=new Map(),inicio=performance.now();
  const etapas=["Validar o arquivo",...grade.hours.map(h=>"Projetar "+duracao(h)+" h/dia"),"Conferir o resultado"];
  operacao.innerHTML=`<div class="running"><span class="stamp">${icone("Calculator")}</span>
    <h2 id="opTitle">Comparando jornadas</h2><p>${resumoContexto()}</p>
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
      await new Promise(resolve=>setTimeout(resolve,Math.max(0,560*(n+1)/etapas.length-(performance.now()-inicio))));
      if(cancelado||!operacao.open||!painel.isConnected) return;
      if(n===0) {
        const validado=serializar();
        if(validado.status!=="ready") throw Error(validado.reason);
      } else if(n<etapas.length-1) novas.forEach((lista,p)=>lista.push(grade.goals.map((_,o)=>Motor.projetar(doc,p,contexto(n-1,o,p),lote))));
      else {
        const d=novas[perfil()][jornada()][objetivo()];
        if(d.status!=="ready") throw Error(d.reason);
      }
      itens[n].className="done";
      barra.value=n+1;
      el("porcento").textContent=Math.round((n+1)*100/etapas.length)+"%";
    }
    usarResultados(novas); mostrar();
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
    dispensar();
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
  if(a==="editarParcela"){
    const aba=b.dataset.aba,item=daAba(aba).find(r=>r.id===b.dataset.id);
    if(item)return editarItem(item,undefined,aba);
    return;
  }
  if(b.dataset.campo)queueMicrotask(()=>{
    const campo=el(b.dataset.campo);
    if(!editor.open||!campo||!editor.contains(campo))return;
    for(let p=campo.parentElement;p&&p!==editor;p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;
    campo.focus({preventScroll:true});campo.scrollIntoView({block:"center"});
  });
  if(a==="converter")return converterValor(b.dataset.field);
  switch(a){
    case "semana":return planejarSemana();
    case "baseCartao":return editarOfertaKm();
    case "cenarios":return gerenciar();
    case "tentar":return consultarSalario();
    case "config":return configuracoes();
    case "premissas":case "dados":return abrirPremissas(false);
    case "essenciais":{
      const p={competencia:doc.competence,totalDistanceKm:atual()?.totalDistanceKm||""};
      const car={...dados().veiculo};
      if(car.mes!==p.competencia)return reverCarro();
      return editarEssenciais({p,car,extras:[],energia:Motor.previaEnergia(car,p.totalDistanceKm)||"Distância pendente"});
    }
    case "veiculo":return dados().veiculo?reverCarro():editarVeiculo();
    case "contribuir":return compararContribuicoes();
    case "opcoes":return opcoes();
    case "retorno":return retorno();
    case "novo":return abrirPremissas(true);
    case "abrir":return el("arquivo").click();
    case "salvar":return salvar();
    case "calcular":return calcular();
    case "analitico":analitico=!analitico;mostrar();el("painel").querySelector("button").focus();return;
    case "imprimir":return window.print();
    case "comum":{
      const s=comuns.find(i=>i.id===b.dataset.comum),item=localizarComum(todosOpcionais(),s);
      grupo=item?Object.keys(grupos).find(k=>pertence(item,k)):s.grupo;
      if(item?.archived){editor.close();ocultar=false;location.hash="custos";mostrar();return avisar("Restaure o item arquivado antes de editar.");}
      return editarItem(item,undefined,grupo,s);
    }
    case "incluir":return painel("Adicionar custo",cenario().name+" · Escolha a forma de cobrança",
      sugestoesCustos()+Object.entries(grupos).map(([k,[i,n]],j)=>acao(k,`<span>${n}<small>${["Seguro, aluguel, financiamento","Km, hora, viagem ou evento","Assinaturas, limpeza, telefone"][j]}</small></span>${icone("ChevronRight")}`,i,"atalho")).join(""));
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
  if(!pendente) resultados=porPerfil[perfil()];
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
  recolherDica();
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
/** Dicas no plano superior do navegador, fora do recorte do painel rolável. */
let dicaAtiva;
function recolherDica(){
  if(!dicaAtiva)return;
  const {dica}=dicaAtiva;
  if(dica.matches(":popover-open"))dica.hidePopover();
  dicaAtiva=null;
}
function posicionarDica(){
  if(!dicaAtiva)return;
  const {alvo,dica}=dicaAtiva;
  if(!alvo.isConnected||!alvo.matches(":hover,:focus-within")||alvo.classList.contains("dismissed"))return recolherDica();
  const a=alvo.getBoundingClientRect(),m=10;
  const area=alvo.closest(".campos")?.getBoundingClientRect();
  if(area&&(a.bottom<area.top||a.top>area.bottom))return recolherDica();
  const janela=window.visualViewport;
  const w=janela?.width??innerWidth,h=janela?.height??innerHeight;
  const x=janela?.offsetLeft??0,y=janela?.offsetTop??0;
  dica.style.maxWidth=(w-2*m)+"px";
  dica.style.maxHeight=(h-2*m)+"px";
  const caixa=dica.getBoundingClientRect();
  const abaixo=a.bottom+m,acima=a.top-m-caixa.height;
  const top=abaixo+caixa.height<=y+h-m?abaixo:acima;
  dica.style.left=Math.max(x+m,Math.min(a.left+(a.width-caixa.width)/2,x+w-m-caixa.width))+"px";
  dica.style.top=Math.max(y+m,Math.min(top,y+h-m-caixa.height))+"px";
}
function abrirDica(e){
  const alvo=e.target.closest?.(".hint");
  if(!alvo||alvo===dicaAtiva?.alvo)return;
  recolherDica();
  alvo.classList.remove("dismissed");
  const dica=alvo.querySelector('[role="tooltip"]');
  if(!dica)return;
  if(dica.showPopover){dica.popover="manual";dica.showPopover()}
  dicaAtiva={alvo,dica};
  posicionarDica();
}
for(const evento of ["pointerover","focusin"])document.addEventListener(evento,abrirDica,true);
for(const evento of ["pointerout","focusout"])document.addEventListener(evento,()=>{if(dicaAtiva)requestAnimationFrame(posicionarDica)},true);
for(const node of [window,window.visualViewport].filter(Boolean)){
  node.addEventListener("resize",posicionarDica);
  node.addEventListener("scroll",posicionarDica,true);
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
  usarResultados(Motor.cenarios.map((_,p)=>matriz(doc,p)));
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
    retomarFerramenta(destino);
  });
  orientarFerramenta(host);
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

/* módulo: jornadas */

/** O nível de ajuda é uma escolha. O tipo de dado define o método, não a experiência da pessoa. */
function passos(etapa){
  return `<ol class="passos-guia" aria-label="Etapas">${["Origem","Dados","Conferência"].map((nome,i)=>
    `<li ${etapa===i+1?'aria-current="step"':""}><b>${i+1}</b>${nome}</li>`).join("")}</ol>`;
}

/** Uma linha por conjunto de dias não sobrepostos com o mesmo número de horas conectadas. */
function editarHistorico(estado,voltar,conferir,mes){
  const linhas=estado.registros;
  const campos=[["dias","Dias"],["horas","Horas por dia"],["km","Km totais"],["repasse","Repasse total (R$)"]];
  const linha=(r,i)=>`<fieldset class="medicao"><legend>Grupo ${i+1}</legend>
    <div class="par-fonte">${campos.map(([k,nome])=>`<label class="campo">${nome}
      <input required inputmode="decimal" maxlength="18" id="g-${i}-${k}" value="${esc(r[k])}"></label>`).join("")}</div>
    ${linhas.length>1?acao("retirar","Remover grupo "+(i+1),"Trash2","text",`data-grupo="${i}"`):""}</fieldset>`;
  function ler(){
    linhas.forEach((r,i)=>campos.forEach(([k])=>r[k]=lerValor(el("g-"+i+"-"+k))));
    estado.valores.dias=el("diasPlano").value.trim();
  }
  function conferirDados(){
    ler();
    Motor.compararTurnos({registros:linhas,dias:estado.valores.dias,duracoes:[4],extrapolar:false});
    conferir({historico:true});
  }
  painel("Histórico por jornada","Compare períodos de trabalho parecidos.",(estado.novo?etapasCarro(1):passos(2))+
    `<button id="origens" type="button" class="trocar">${icone("ArrowLeft")}Outras fontes</button>
    <p class="orientacao">Agrupe dias com a mesma duração. Inclua espera e km vazios. Use o repasse depois das taxas da plataforma. Conte cada dia uma vez.</p>
    ${linhas.map(linha).join("")}
    ${acao("adicionarGrupo","Adicionar outro grupo","Plus","secondary")}
    <label class="campo dias-plano">Dias previstos no mês<input id="diasPlano" inputmode="numeric" maxlength="2" value="${esc(estado.valores.dias)}"></label>`,
    conferirDados,()=>{ler();el("previa").textContent="Use os totais de cada grupo, sem dividir por dia."},"Avançar para revisão");
  anexarSemana(estado,"diasPlano",mes);
  el("origens").onclick=voltar;
  editor.querySelector('[data-act="adicionarGrupo"]').onclick=()=>{
    ler();linhas.push({});editarHistorico(estado,voltar,conferir,mes);
    el("g-"+(linhas.length-1)+"-dias").focus();
  };
  for(const b of editor.querySelectorAll("[data-grupo]"))b.onclick=()=>{
    ler();linhas.splice(Number(b.dataset.grupo),1);editarHistorico(estado,voltar,conferir,mes);
  };
}

/** Prepara o lote num rascunho. O editor chama aplicarLote só após validar os outros campos. */
function prepararComparacao(novo,estado,r,origem,voltar){
  const form=editor.querySelector("form"), v=estado.valores;
  const catalogo=novo?Motor.defaults():grade, horas=catalogo.hours;
  const informado=r.historico?estado.registros[0].horas:
    (estado.base==="dia"||estado.base==="periodo")&&v.horas?v.horas.replace(",",".")/numero(v.observados||"1"):"";
  const correspondente=horas.findIndex(h=>Number(h.value)===Number(String(informado).replace(",",".")));
  const indice=novo?(correspondente<0?1:correspondente):jornada(), meta=novo?1:objetivo();
  const historico=!!r.historico;
  const medido=estado.base==="dia"||estado.base==="periodo";
  const baseMensal=!medido && (!v.horas||r.unitario);
  const campos=el("mes").closest(".campo");
  const marcado=(j)=>!novo && Boolean(dados().projectionsByContext[contexto(j,meta)]?.assumption ||
    dados().projectionsByContext[contexto(j,meta)]?.revenue || dados().projectionsByContext[contexto(j,meta)]?.totalDistanceKm);
  const opcoes=Object.fromEntries(horas.map((h,j)=>[j,duracao(h)+" h/dia"]));
  const pedir=(id,nome,dica)=>`<div class="campo">${rotulo(id,nome,dica)}<input id="${id}" inputmode="decimal" maxlength="18" aria-describedby="tip-${id}"></div>`;
  const principal=novo?escolha("jornadaNova","Jornada de referência",String(indice),opcoes,"Todas serão calculadas. Sem horas registradas, esta duração representa o ritmo dos dados informados."):"";
  const horasFaltam=!historico&&(!v.horas||r.unitario);
  const diasDestino=v.dias?"":pedir("diasAlvo","Dias previstos no mês","Mesma quantidade de dias em cada jornada comparada.");
  const comparar=`<div id="destinos">
    ${!novo&&horasFaltam?pedir("exposicao",medido?(estado.base==="dia"?"Horas conectadas no dia":"Horas conectadas no período"):"Horas conectadas no mês","Some o tempo de trabalho com espera correspondente aos km e repasses informados."):""}
    ${novo?"":diasDestino}
    ${historico&&!novo?liga("extrapolar","Estimar também horários sem registros",false,"Usa a média por hora de todos os grupos apenas quando faltar histórico da mesma duração."):""}
    ${novo?'<h3>Produção estimada por jornada</h3><small id="ritmoBase"></small>':"<p>O ritmo pode mudar com trânsito, espera e demanda. Confira os custos por uso e o calendário de cada jornada.</p>"}
    <div id="linhasProjecao"></div></div>`;
  const area=editor.querySelector(".campos");
  area.insertAdjacentHTML("afterbegin",(novo?etapasCarro(1):passos(3))+`<button type="button" class="trocar" id="retomarEntrada">${icone("ArrowLeft")}Ajustar dados</button>`);
  el("retomarEntrada").onclick=voltar;
  campos.insertAdjacentHTML("afterend",principal+(novo?diasDestino:"")+`<div class="orientacao" id="baseResumo"></div>
    ${novo||historico?"":liga("compararTurnos","Projetar outras jornadas",false,"Simule o mesmo repasse e os mesmos km por hora conectada. Escolha quais estimativas aplicar.")}
    ${comparar}${novo?avancado(campoOferta(),"Km da oferta · semáforo"):""}<div id="divergencia" hidden>${liga("manterTotais","Usar os totais sem ajuste",false,"Confirmo que os totais representam a jornada principal apesar da diferença de horas.")}</div>`);
  for(const k of ["receita","km","fonte"]){
    el(k).readOnly=true;
    el(k).closest(".campo").hidden=true;
  }
  const destinoSemanal=estado.destinoSemanal??={novo};
  if(el("diasAlvo"))anexarSemana(destinoSemanal,"diasAlvo",el("mes").value,true);
  if(estado.week){
    el("mes").value=estado.week.month;
    el("mes").readOnly=true;
    el("mes").closest(".campo").insertAdjacentHTML("afterend",'<small>Para mudar de mês ou escala, use Ajustar dados.</small>');
  }
  el("ambas").checked=novo;
  if(novo)el("ambas").closest("details").hidden=true;
  const caixa=el("ambas").closest(".toggle");
  caixa.querySelector("small").textContent=novo?"Copia os dados e as deduções iniciais para todas as metas de cada jornada selecionada.":"Também substitui os valores das demais metas só na jornada principal. Nas outras jornadas, vale a meta selecionada.";
  const selecionados=new Set();
  const alvo=()=>novo?Number(el("jornadaNova").value):indice;
  const ativo=()=>novo||historico||el("compararTurnos").checked;
  const atualiza=()=>{
    if(novo)fracaoFora();
    const j=alvo(),h=duracao(horas[j]);
    const [ano,mes]=el("mes").value.split("-").map(Number);
    const limite=new Date(ano,mes,0).getDate();
    const dias=v.dias||el("diasAlvo")?.value.trim();
    el("destinos").hidden=!ativo();
    el("divergencia").hidden=true;
    el("linhasProjecao").replaceChildren();
    el("baseResumo").replaceChildren();
    if(!ano||!mes||!Number.isFinite(limite))throw Error("Selecione o mês de referência.");
    if(numero(v.dias||"0")>limite || (r.horasMes && numero(r.horasMes)>limite*24))
      throw Error("Os dias ou horas ultrapassam o mês escolhido. Ajuste os dados ou o mês.");
    const inferida=novo&&!historico&&!v.horas;
    const escala=estado.base==="dia"?1:estado.base==="periodo"?numero(v.observados):Number(dias);
    const totalH=inferida?String(escala*Number(horas[j].value)).replace(".",","):v.horas||(ativo()?el("exposicao")&&lerValor(el("exposicao")):undefined);
    const grupo=historico?estado.registros:[{
      horas:totalH, dias:estado.base==="dia"?"1":undefined,
      km:baseMensal?r.kmMes:r.km,repasse:baseMensal?r.repasseMes:r.repasse
    }];
    const comparar=ativo();
    const semana=estado.week||(novo||comparar?destinoSemanal.week:undefined);
    if(novo&&el("diasAlvo")&&!dias)throw Error("Escolha dias de trabalho ou informe o total mensal.");
    const original={totalDistanceKm:r.kmMes,revenue:r.repasseMes};
    let saidas=[];
    if(comparar){
      if(horasFaltam && !totalH)throw Error("Informe as horas conectadas para comparar jornadas.");
      if(!dias)throw Error("Informe quantos dias pretende trabalhar no mês.");
      if(!historico && numero(totalH.replace(".",","))>24*(baseMensal?limite:(v.observados?numero(v.observados):(estado.base==="dia"?1:Infinity))))
        throw Error("O tempo conectado ultrapassa a duração da base.");
      saidas=Motor.compararTurnos({registros:grupo,dias,limite,duracoes:horas.map(h=>h.value),
        extrapolar:novo||!historico||el("extrapolar").checked});
    }
    const obs=medido&&totalH?Number(totalH.replace(",","."))/numero(v.observados||"1"):0;
    const difere=obs>0 && Math.abs(obs-numero(h))>0.000001;
    const ajustar=comparar&&(difere||!inferida&&(!!destinoSemanal.week||novo&&!medido));
    const principal=historico||ajustar?saidas[j]:original;
    const baseTexto=historico?"Histórico por duração. Nos horários sem registro, usamos a média por hora.":inferida?
      "Ritmo estimado com "+h+" h/dia na jornada de referência.":"Ritmo medido em "+totalH+" h de trabalho.";
    if(novo){
      if(saidas.length!==horas.length||saidas.some(t=>!t))throw Error("Revise o ritmo da amostra.");
      el("ritmoBase").textContent=baseTexto+" O trânsito e a demanda podem mudar.";
      el("linhasProjecao").innerHTML=horas.map((hora,i)=>{
        const t=i===j?principal:saidas[i];
        return '<div class="ritmo-turno" '+(i===j?'aria-current="true"':'')+'><b>'+duracao(hora)+' h/d</b><span>'+numero(t.totalDistanceKm).toLocaleString("pt-BR",{maximumFractionDigits:2})+' km</span><strong>'+moeda(t.revenue)+'</strong></div>';
      }).join("");
    }else if(comparar){
      el("linhasProjecao").innerHTML=horas.map((hora,i)=>{
        if(i===j)return "";
        const t=saidas[i],nome=duracao(hora)+" h/d";
        if(!t)return `<p>${nome} · Sem dados dessa duração</p>`;
        return `<label class="destino-turno"><input type="checkbox" data-turno="${i}" ${selecionados.has(i)?"checked":""}>
          <span><strong>${nome} · ${moeda(t.revenue)}</strong>
          <small>${t.totalDistanceKm} km · ${t.metodo}</small>
          <small>${moeda(t.repasseHora)}/h · ${t.kmHora} km/h</small>
          ${marcado(i)?"<b>Substituir dados existentes</b>":"Incluir esta estimativa"}</span></label>`;
      }).join("") || "<p>Adicione jornadas em Cenários para comparar.</p>";
    }
    if(!principal)throw Error("Sem dados para "+h+" h/d. Ajuste a jornada ou autorize a estimativa por hora.");
    el("divergencia").hidden=!difere||comparar;
    const aviso=ajustar?"Jornada principal estimada pelo ritmo por hora da amostra.":difere?
      `A amostra corresponde a ${obs.toLocaleString("pt-BR")} h/d. A jornada principal usa os totais originais, sem ajuste de horas.`:"";
    const memoria=(novo?baseTexto+" · ":"")+(historico?"Histórico agrupado · "+principal.memoria:ajustar?origem+" · "+principal.memoria:origem);
    el("baseResumo").innerHTML=`<strong>${h} h/d · ${moeda(principal.revenue)} · ${principal.totalDistanceKm} km</strong>
      ${semana?"<p>"+textoSemana(semana,horas[j].value)+"</p>":""}
      <p>${historico?principal.metodo:estado.hipotese?"Hipótese sem histórico":"Repasse mensal antes dos custos"}${marcado(j)?" · Substitui esta jornada e meta":""}</p>
      ${aviso?`<p class="nota">${aviso}</p>`:""}
      ${v.rendimento?"<p>O consumo estima os km. Confira o combustível no orçamento.</p>":""}
      <details><summary>Como chegamos ao valor</summary>${esc(memoria)}</details>`;
    mostrarValor(el("receita"),principal.revenue);
    mostrarValor(el("km"),principal.totalDistanceKm);
    el("fonte").value=memoria+(aviso?" · "+aviso:"");
    if(difere&&!comparar&&!el("manterTotais").checked)
      throw Error("Duração diferente. Projete por hora ou confirme os totais originais.");
    const lote=comparar?(novo?[...horas.keys()]:[...selecionados]).filter(i=>i!==j&&saidas[i]):[];
    el("previa").textContent=novo?horas.length+" jornadas · "+catalogo.goals.length+" metas · Mesma base nos três perfis":lote.length?`Aplicar em ${lote.length+1} jornadas · confira as despesas`:"Aplicar só em "+h+" h/d · revise os custos depois";
    return ()=>{
      for(const o of (novo||el("ambas").checked?[...grade.goals.keys()]:[meta]))definirSemana(dados().projectionsByContext[contexto(j,o)],semana);
      const metas=novo?[...grade.goals.keys()]:[meta];
      for(const i of lote)for(const o of metas){
        const id=contexto(i,o),t=saidas[i];
        const destino=dados().projectionsByContext[id]??inicial();
        if(!dados().projectionsByContext[id]){
          destino.sources.ethanol.enabled=!!el("incluirEtanol")?.checked;
          destino.titheEnabled=atual().titheEnabled;
          definirPacto(destino,atual().pledge);
          destino.excludedGroups={fixed:!!atual().excludedGroups?.fixed,usage:!!atual().excludedGroups?.usage,returns:true};
        }
        Object.assign(destino,{revenue:t.revenue,totalDistanceKm:t.totalDistanceKm,
          assumption:(novo?baseTexto+" · ":"")+(estado.hipotese?"Hipótese sem histórico":"Estimativa")+" · "+t.memoria+" · "+el("mes").value});
        definirSemana(destino,semana);
        dados().projectionsByContext[id]=destino;
      }
    };
  };
  function ver(){
    el("previa").classList.remove("bad");
    try{return atualiza()}catch(e){
      el("previa").textContent=e.message;el("previa").classList.add("bad");
    }
  }
  const aplicar=form.onsubmit;
  form.oninput=e=>{
    el("mudanca").hidden=novo;
    if(e.target.hasAttribute("data-turno")){
      const i=Number(e.target.dataset.turno);
      if(e.target.checked)selecionados.add(i);else selecionados.delete(i);
      el("previa").textContent="Outras jornadas selecionadas · "+selecionados.size;
      return;
    }
    if(e.target.closest(".semana")||["usarSemana","extrapolar","compararTurnos","jornadaNova","exposicao","diasAlvo","mes"].includes(e.target.id)){
      selecionados.clear();el("manterTotais").checked=false;
    }
    ver();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    form.aplicarLote=ver();
    if(form.aplicarLote)aplicar(e);
  };
  ver();
}

/* módulo: premissas */

/** Assistente local. Apenas o editor mensal pode aplicar dados ao orçamento. */
function abrirPremissas(novo) {
  const bases={lote:"Amostra de corridas",dia:"Um dia ou média diária",periodo:"Semana típica ou outro período",mes:"Mês completo"};
  const distancias={total:"Km totais",odometro:"Odômetro",media:"Média por corrida",
    ritmo:"Média por hora",gasto:"Combustível em R$",litros:"Litros consumidos"};
  const receitas={total:"Total recebido",media:"Média por corrida",ritmo:"Média por hora",tarifa:"R$ por km total"};
  const formulas={total:"Km informados",odometro:"Leitura final − inicial",media:"Corridas × km/corrida",
    ritmo:"Horas × km/h",gasto:"Gasto ÷ preço por litro × km/L",litros:"Litros × km/L"};
  const pagamentos={total:"Repasse informado",media:"Corridas × repasse/corrida",ritmo:"Horas × repasse/h",tarifa:"Km totais × repasse/km"};
  const campos={
    km:["Distância total (km)","Inclua embarque, viagens, voltas e trechos vazios. Exclua o uso pessoal."],
    inicio:["Km iniciais","Leitura do odômetro ao começar o trabalho."],
    fim:["Km finais","Leitura ao encerrar. Use apenas trechos de trabalho."],
    previstas:["Corridas previstas no mês","Quantidade que pretende realizar no mês no mesmo ritmo da amostra."],
    viagens:["Corridas","Use o volume da base selecionada. Na média diária, pode usar frações."],
    kmViagem:["Km por corrida","Divida todos os km de trabalho pelas corridas. Inclua os trechos vazios."],
    horas:["Horas conectadas","Inclua esperas. Para 6 horas e 30 minutos, informe 6,5."],
    kmHora:["Km por hora","Km totais divididos por horas conectadas, inclusive esperas."],
    valor:["Combustível (R$)","Valor do combustível efetivamente usado no trabalho durante a base escolhida."],
    preco:["Preço médio (R$/L)","Divida o valor consumido pelos litros correspondentes."],
    rendimento:["Rendimento (km/L)","Quilômetros por litro medidos com o mesmo combustível e veículo."],
    volume:["Litros consumidos","Volume inicial mais abastecimentos menos volume final. Exclua o uso particular."],
    repasse:["Repasse total (R$)","Use o valor creditado após retenções da plataforma e antes das suas despesas."],
    porViagem:["R$ por corrida","Repasse médio por corrida na mesma base."],
    porHora:["R$ por hora","Repasse médio por hora conectada, inclusive esperas."],
    porKm:["R$ por km total","Divida o repasse por todos os quilômetros de trabalho, inclusive os vazios."],
    observados:["Dias trabalhados","Conte apenas os dias em que trabalhou na amostra."],
    dias:["Dias previstos no mês","Em quantos dias repetirá esse ritmo? Esta escala não altera o calendário do orçamento."]
  };
  const caminhos={
    periodo:["CalendarDays","Tenho os totais de um período","Dia, semana, mês ou outro período. Também aceita média diária.","periodo","total","total"],
    lote:["CarFront","Fiz poucas corridas","Totais de um lote e volume mensal previsto.","lote","total","total"],
    viagens:["Route","Conheço as médias","Corridas por dia, km e repasse por corrida.","dia","media","media"],
    combustivel:["Fuel","Sei quanto gastei","Estime os km com dinheiro ou litros.","dia","gasto","total"],
    horas:["Clock3","Conheço meu ritmo por hora","Horas conectadas e médias por hora.","dia","ritmo","ritmo"],
    historico:["ChartNoAxesCombined","Tenho vários registros","Agrupe seus dias por duração da jornada."],
    inicio:["MapPin","Ainda não rodei","Veja o que anotar ou simule uma hipótese.","dia","odometro","total"]
  };
  const guia={car:{},extras:[]};
  let estado, titulo, ajuda=true;
  function historico(){editarHistorico(estado,escolher,revisao,mesDoPlano(novo))}
  const orientacoes={
    dia:"Poucos dados · Um dia pode ter trânsito ou demanda fora do comum.",
    lote:"Poucos dados · Um lote pequeno ajuda a começar. Confira as médias depois de mais viagens.",
    periodo:"Período registrado · Some apenas dias trabalhados, incluindo os de menor movimento.",
    mes:"Mês registrado · Compare meses semelhantes antes de repetir a estimativa."
  };
  function escolher() {
    const atualizavel=!novo && atual()?.totalDistanceKm && atual()?.revenue;
    const opcoes=Object.entries(caminhos);
    if(novo)opcoes.unshift(opcoes.pop());
    const itens=opcoes.map(([id,[icon,nome,desc]])=>
      acao("origem",`<span>${nome}<small>${desc}</small></span>${icone("ChevronRight")}`,icon,"atalho",`data-origem="${id}"`)).join("");
    painel(novo?"Novo cálculo":"Premissas","Como estimar quanto você vai rodar e receber?",(novo?etapasCarro(1):passos(1))+liga("explicar","Quero ajuda com os termos",ajuda,"Você escolhe a fonte. O Lucro de Bordo pede só o que falta.")+
      `<div class="fontes">${atualizavel?acao("reusar",`<span>Revisar a projeção atual<small>${duracao(grade.hours[jornada()])} h/d · ${esc(atual().totalDistanceKm)} km · ${moeda(atual().revenue)}</small></span>${icone("ChevronRight")}`,"Repeat2","atalho"):""}${itens}</div>`+(novo?"":acao("direto","Revisar valores atuais","Pencil")));
    if(novo&&guia.form)for(const b of editor.querySelectorAll("[data-etapa]")){
      const para=Number(b.dataset.etapa);
      b.disabled=para===1||para>guia.alcance;
      b.onclick=()=>{retomarGuia(guia.form);guia.form.querySelector('[data-etapa="'+para+'"]').click()};
    }
    for(const botao of editor.querySelectorAll("[data-origem]"))botao.onclick=()=>{
      ajuda=el("explicar").checked;
      const id=botao.dataset.origem;
      if(id==="historico"){
        estado={novo,base:"historico",registros:[{}],valores:{}};
        return historico();
      }
      const [,,,base,distancia,receita]=caminhos[id];
      titulo=caminhos[id][1];
      estado={novo,base,distancia,receita,hipotese:false,valores:{}};
      if(id==="inicio") roteiro();
      else formulario();
    };
    if(atualizavel)editor.querySelector('[data-act="reusar"]').onclick=()=>{
      ajuda=el("explicar").checked;
      estado={novo,base:"mes",distancia:"total",receita:"total",valores:{km:atual().totalDistanceKm,repasse:atual().revenue},anterior:atual().assumption};
      titulo="Mês atual";
      formulario();
    };
    const direto=editor.querySelector('[data-act="direto"]');
    if(direto)direto.onclick=()=>revisao();
  }
  function roteiro() {
    painel("Sua primeira jornada","Você ainda não precisa ter uma média.",(novo?etapasCarro(1):passos(1))+
      `<div class="passos">
        <h3>Antes de sair</h3><p>Anote a quilometragem inicial e a hora de conexão.</p>
        <h3>Na volta</h3><p>Registre a leitura final, sem uso pessoal. Conte as corridas e as horas com espera.</p>
        <h3>Confira o extrato</h3><p>Use o repasse após as retenções da plataforma, antes de pagar suas despesas.</p>
      </div><p>Para simular agora, escolha suas próprias estimativas. Elas ficarão marcadas como hipótese.</p>
      <div class="acoes-fonte">${acao("medir","Registrar meu dia","Gauge","primary")}
      ${acao("simular","Simular sem histórico","Calculator")}</div>${voltar()}`);
    editor.querySelector('[data-act="medir"]').onclick=()=>{titulo="Meu primeiro dia";formulario()};
    editor.querySelector('[data-act="simular"]').onclick=()=>{
      titulo="Simular sem histórico";
      Object.assign(estado,{hipotese:true,distancia:"media",receita:"media"});
      formulario();
    };
    el("outraFonte").onclick=escolher;
  }
  function voltar(){
    return `<button type="button" id="outraFonte" class="trocar">${icone("ArrowLeft")}Outras fontes</button>`;
  }
  function entrada(k){
    const [rotuloBase,dica]=campos[k];
    const nome=k==="viagens" && estado.base==="lote"?"Corridas observadas":rotuloBase;
    return `<div class="campo">${rotulo("p-"+k,nome,dica)}<input id="p-${k}" name="p-${k}" inputmode="decimal"
      maxlength="19" aria-describedby="tip-p-${k}" value="${esc(estado.valores[k]||"")}"></div>`;
  }
  function formulario(foco){
    const r=Motor.estimar(estado);
    const seletores=escolha("base","Período dos dados",estado.base,bases,"Use a mesma base para todos os valores. Trocar de período limpa os campos da amostra.")+
      `<div class="par-fonte">${escolha("distancia","Como obter km",estado.distancia,distancias,"Escolha uma forma de medir a distância de trabalho.")}
      ${escolha("receitaBase","Como obter repasse",estado.receita,receitas,"Use o valor creditado antes das suas despesas.")}</div>`;
    const porHora=novo&&estado.base==="dia"&&estado.distancia==="ritmo"&&["ritmo","tarifa"].includes(estado.receita);
    if(porHora&&!estado.valores.horas)estado.valores.horas=duracao(Motor.defaults().hours[1]);
    const escala=r.obrigatorios.filter(k=>["dias","observados","previstas"].includes(k));
    const medidos=r.obrigatorios.filter(k=>!escala.includes(k));
    const aviso=["gasto","litros"].includes(estado.distancia)?
      "Use o consumo de trabalho, descontando combustível que sobrou no tanque. O gasto sozinho não informa o repasse.":
      "Inclua km vazios. Use o repasse após retenções da plataforma e antes dos seus custos.";
    const grupo=lista=>`<div class="par-fonte">${lista.map(entrada).join("")}</div>`;
    const sub=estado.hipotese?"Hipótese pessoal · sem histórico":novo?"Novo cálculo":resumoContexto();
    painel(titulo,sub,(novo?etapasCarro(1):passos(2))+`<div class="premissas">${voltar()}${seletores}
      <div class="orientacao">${aviso}${ajuda?`<p>${estado.hipotese?"Hipótese · Seus palpites não comprovam renda.":orientacoes[estado.base]} Repasse é o que entra. Lucro é o que sobra depois das deduções.</p>`:""}</div>
      <h3>${r.unitario?"Por corrida":{lote:"Total das corridas observadas",dia:"Por dia",periodo:"Total do período",mes:"Total do mês"}[estado.base]}</h3>
      ${grupo(medidos)}
      ${escala.length?"<h3>Projeção mensal</h3>"+grupo(escala):""}
      ${r.opcionais.length?avancado("<p>Inclua contagens da mesma base para ver mais médias.</p>"+grupo(r.opcionais),"Mais indicadores · opcional"):""}
      <section id="estimativa"></section></div>`,()=>{
        const calculo=Motor.estimar(estado);
        const chave=Object.keys(calculo.erros)[0]||calculo.faltam[0];
        if(chave)erro("p-"+chave,campos[chave][0]+" · "+(calculo.erros[chave]||"Preencha para comparar as jornadas."));
        if(calculo.pronto)revisao(calculo);
      },prever,"Avançar para revisão");
    if(porHora){
      el("p-horas").labels[0].textContent="Horas de referência por dia";
      el("p-horas").closest(".campo").insertAdjacentHTML("beforeend",'<small>Base inicial editável. Usamos suas tarifas em cada jornada.</small>');
    }
    if(novo&&guia.alcance>1){
      const form=editor.querySelector("form");
      for(const b of form.querySelectorAll("[data-etapa]")){
        const destino=Number(b.dataset.etapa);
        b.disabled=destino===1||destino>guia.alcance;
        b.onclick=()=>{
          form.requestSubmit();
          if(!form.isConnected)editor.querySelector('[data-etapa="'+destino+'"]')?.click();
        };
      }
    }
    if(Object.values(estado.valores).some(Boolean))el("mudanca").hidden=novo;
    if(el("p-dias")){
      anexarSemana(estado,"p-dias",mesDoPlano(novo));
      const observados=el("p-observados");
      if(observados){
        observados.closest(".campo").insertAdjacentHTML("beforebegin",liga("diasIguais","Semana típica",!estado.periodoProprio,"Usa os dias marcados. Desative se o período observado foi diferente."));
        const refletir=()=>{
          const controle=el("diasIguais");
          controle.closest(".toggle").hidden=!estado.week;
          const igual=!!estado.week&&controle.checked;
          observados.closest(".campo").hidden=igual;
          if(igual){
            mostrarValor(observados,String(estado.week.days.length||""));
            controle.closest(".toggle").querySelector("small").textContent=estado.week.days.length+" dias marcados. Desative para informar outro período.";
          }else if(observados.disabled)mostrarValor(observados,estado.diasObservados||"");
          observados.disabled=igual;
          if(!igual)estado.diasObservados=lerValor(observados);
          estado.periodoProprio=!controle.checked;
        };
        refletir();
        observados.form.addEventListener("input",refletir,true);
      }
      prever();
    }
    el("outraFonte").onclick=escolher;
    for(const [id,chave] of [["base","base"],["distancia","distancia"],["receitaBase","receita"]]){
      el(id).onchange=e=>{
        estado[chave]=e.target.value;
        if(chave==="base"){estado.valores={};delete estado.week;delete estado.diasManuais}
        titulo=estado.hipotese?"Simular sem histórico":"Combinar fontes";
        const ativos=Motor.estimar(estado);
        for(const k in estado.valores)if(![...ativos.obrigatorios,...ativos.opcionais].includes(k))delete estado.valores[k];
        formulario(id);
      };
    }
    if(foco)el(foco).focus();
    if(r.opcionais.some(k=>estado.valores[k]))editor.querySelector("details").open=true;
  }
  function conta(){
    const unitario=Motor.estimar(estado).unitario;
    return [unitario?"Km por corrida":formulas[estado.distancia],unitario && estado.receita==="media"?"Repasse por corrida":pagamentos[estado.receita],
      {lote:unitario?"Médias × corridas previstas":"Totais × corridas previstas ÷ observadas",dia:"Dia × dias previstos",periodo:"Totais × dias previstos ÷ dias trabalhados",mes:"Sem extrapolação"}[estado.base]].join(" · ");
  }
  function prever(){
    for(const input of editor.querySelectorAll('input[name^="p-"]'))estado.valores[input.name.slice(2)]=lerValor(input);
    const r=Motor.estimar(estado);
    const dados=[
      ["Distância",r.km,"km"],["Repasse",r.repasse,"R$"],["Consumo",r.litros,"L"],
      ["Por dia",r.kmDia,"km"],["Por dia",r.repasseDia,"R$"],["Por dia",r.viagensDia,"corridas"],
      ["Por km",r.porKm,"R$"],["Por corrida",r.unitario?undefined:r.kmViagem,"km"],["Por corrida",r.unitario?undefined:r.porViagem,"R$"],
      ["Por hora",r.kmHora,"km"],["Por hora",r.porHora,"R$"],
      ["Previsão mensal",r.viagensMes,"corridas"],["Previsão mensal",r.horasMes,"h"]
    ];
    const linhas=dados.filter(([,v])=>v!==undefined).map(([nome,v,u])=>
      `<div><dt>${nome}</dt><dd>${u==="R$"?moeda(v):v+" "+u}</dd></div>`).join("");
    el("estimativa").innerHTML=`<h3>${r.unitario?"Uma corrida":bases[estado.base]}</h3><dl>${linhas}</dl><p>${conta()}</p>
      <p>Confira se a amostra representa essa jornada. O ritmo e a demanda podem variar entre dias.</p>`;
    const invalido=Object.keys(r.erros)[0];
    const aviso=invalido?campos[invalido][0]+" · "+r.erros[invalido]:
      r.faltam.length?"Falta preencher · "+campos[r.faltam[0]][0]:"";
    const resumo=estado.base!=="mes" && !r.kmMes && !r.repasseMes ?
      [r.unitario?"Corrida":estado.base==="dia"?"Dia":"Amostra",r.km,r.repasse]:["Mês",r.kmMes,r.repasseMes];
    const [rotulo,km,repasse]=resumo;
    const valor=km!==undefined||repasse!==undefined?
      `${rotulo} · ${km===undefined?"km pendentes":km+" km"} · ${repasse===undefined?"repasse pendente":moeda(repasse)}`:
      `${r.obrigatorios.length-r.faltam.length-Object.keys(r.erros).filter(k=>r.obrigatorios.includes(k)).length} de ${r.obrigatorios.length} dados essenciais`;
    el("previa").innerHTML=`${valor}${aviso?"<small>"+aviso+"</small>":""}`;
    el("previa").classList.toggle("bad",!!invalido);
  }

  /** A justificativa viaja no campo existente do JSON, sem novo esquema de arquivo. */
  function revisao(r){
    guia.medida=estado?.distancia==="gasto"||estado?.distancia==="litros"?estado.valores:null;
    editarDados(novo,guia);
    const area=editor.querySelector(".campos");
    area.insertAdjacentHTML("afterbegin",voltar());
    el("outraFonte").onclick=escolher;
    if(r){
      el("mudanca").hidden=false;
      const v=estado.valores;
      const origem=r.historico?"Histórico":[estado.hipotese?"Hipótese sem histórico":"Estimativa informada",bases[estado.base],
        ...[...r.obrigatorios,...r.opcionais].filter(k=>v[k]).map(k=>campos[k][0]+" = "+v[k]),conta()].join(" · ");
      const manter=estado.anterior && v.km===atual().totalDistanceKm && v.repasse===atual().revenue && !v.horas && !v.viagens;
      el("outraFonte").remove();
      el("edTitle").textContent=novo?"Conferir novo cálculo":"Conferir estimativas";
      if(novo)editor.querySelector(".cap p").textContent=cenario().name+" · 100% · 1S";
      prepararComparacao(novo,estado,r,manter?estado.anterior:origem,()=>r.historico?historico():formulario());
    }else{
      const fonte=el("fonte").value;
      for(const id of ["receita","km"])el(id).addEventListener("input",()=>{
        if(el("fonte").value===fonte)el("fonte").value="";
      });
    }
    if(!r&&atual()?.week)area.insertAdjacentHTML("afterbegin",'<p class="nota">Editar os totais diretamente desvincula a escala semanal. Para conservar o vínculo, use Semana de trabalho em Jornadas.</p>');
    if(novo){
      configurarNovo(area);
      if(!area.querySelector("[data-etapa]"))area.insertAdjacentHTML("afterbegin",etapasCarro(1));
      prepararValores(area);navegarGuia(guia,1);
    }
  }
  escolher();
}

const regrasCarro=Motor.regrasCarro;
/** FT-061 · O formulário de premissas fica intacto até a confirmação. */
function etapasCarro(n){
  return '<ol class="passos-guia" aria-label="Novo cálculo">'+["Premissas","Veículo","Custos"].map((t,i)=>
    '<li '+(n===i+1?'aria-current="step"':'')+'><button type="button" data-etapa="'+(i+1)+'" disabled><b>'+(i+1)+'</b>'+t+'</button></li>').join("")+'</ol>';
}
function navegarGuia(g,n){
  if(n!==1&&!g.form)return;
  g.alcance=Math.max(n,g.alcance||1);
  const form=editor.querySelector("form");
  const preparar=()=>{
    for(const b of form.querySelectorAll("[data-etapa]")){
      const para=Number(b.dataset.etapa);
      b.disabled=para===n||para>g.alcance;
      b.onclick=()=>{
        if(n===1){
          g.destino=para;
          form.requestSubmit();
          if(form.isConnected){
            g.premissasPendentes=true;
            editarCarro(g);
            if(para===3)editor.querySelector('[data-etapa="3"]').click();
          }
          delete g.destino;
        }else if(para===3){
          form.requestSubmit();
          if(form.isConnected){
            guardarCampos(g.car);
            g.veiculoPendente=true;
            g.energia="Revise os dados do veículo";
            editarEssenciais(g);
          }
        }
        else{
          guardarCampos(g.car);
          if(n===3)guardarDeslocamento(g);
          if(para===1)retomarGuia(g.form);
          else editarCarro(g);
        }
      };
    }
  };
  if(n===1)g.preparar=preparar;
  preparar();
  g.preparar?.();
}
function voltarGuia(fn){
  const b=editor.querySelector(".base .secondary");
  b.removeAttribute("data-act");
  b.innerHTML=icone("ArrowLeft")+"Voltar";
  b.onclick=fn;
}
function retomarGuia(form){
  recolherDica();
  editor.replaceChildren(form);
  const alvo=form.querySelector('[aria-invalid="true"]')||form.querySelector(".base .primary");
  alvo?.focus();
}
function iniciarGuia(g,p){
  if(g.p&&g.p.competencia!==p.competencia){
    delete g.car.fipe;delete g.car.consulta;limparHistorico(g.car);
  }
  g.form=editor.querySelector("form");
  g.p=p;
  g.premissasPendentes=false;
  const exemplo=el("usarExemplo").checked;
  if(g.exemplo!==exemplo){
    if(exemplo){
      g.anterior={car:g.car,extras:g.extras};
      const x=amostra(true).inputs,id=cenario().id;
      const [seguro,...outros]=x.fixedExpensesByScenario[id];
      g.car={exemplo:"sim",tipo:"combustao",modelo:regrasCarro.referencia,fonte:"etanol",
        preco:x.fuel.ethanol.price,rendimento:x.fuel.ethanol.efficiency,seguro:seguro.amount,seguroPeriodo:"month"};
      g.extras=outros;
      g.extras[0].category="financing";
    }else if(g.anterior)Object.assign(g,g.anterior);
    g.exemplo=exemplo;
  }
  editarCarro(g);
  if(g.destino===3)editor.querySelector('[data-etapa="3"]').click();
}
function guardarCampos(c){
  for(const input of editor.querySelectorAll(".ficha input[name],.ficha select[name]")){
    c[input.name]=input.inputMode==="decimal"?lerValor(input):input.value.trim();
  }
}
function validarPositivo(id){
  const v=decimal(id,true,true);
  if(!regrasCarro.positivo(v))erro(id,"Informe um valor positivo.");
  return v;
}
/** FT-073 · Uma identificação confirmada, três caminhos alternativos. */
function identificacaoVeiculo(c){
  const abas={manual:"Manual",pesquisa:"Marca e modelo",codigo:"Código FIPE"};
  const partes={
    manual:campo("modelo","Marca, modelo e ano",c.modelo,"Identifique também a versão do veículo.","text")+
      campo("fipe","Valor FIPE (R$)",c.fipe,"Use a referência do mês. Se tiver o valor, pode digitá-lo diretamente."),
    pesquisa:'<div class="campo"><label for="marcaFipe">Marca</label><input id="marcaFipe" type="text" list="marcasFipe" autocomplete="off" placeholder="Digite ou escolha a marca" aria-describedby="estadoMarca"></div><datalist id="marcasFipe"></datalist><small id="estadoMarca" role="status"></small>',
    codigo:campo("codigo","Código FIPE",c.codigo,"Exemplo de código 001004-9.","text",true)+
      '<button type="button" class="secondary" id="buscarFipe">Consultar código</button>'
  };
  const ids=Object.keys(abas);
  return '<section class="via-veiculo"><h3>'+icone("CarFront")+'Identifique o veículo</h3>'+
    '<div class="vias" role="tablist" aria-label="Forma de identificação">'+ids.map(id=>
      '<button type="button" role="tab" id="via-'+id+'" aria-controls="painel-'+id+'" data-via="'+id+'">'+abas[id]+'</button>').join("")+'</div>'+
    ids.map(id=>'<div hidden id="painel-'+id+'" role="tabpanel" aria-labelledby="via-'+id+'">'+partes[id]+'</div>').join("")+
    '<div role="status" id="retornoFipe"></div><div class="origem" id="origemFipe"></div></section>';
}
function ligarVias(g,cancelar,origens){
  const tabs=[...editor.querySelectorAll("[data-via]")];
  const escolher=(id,foco)=>{
    cancelar();
    g.via=id;
    for(const tab of tabs){
      const ativa=tab.dataset.via===id;
      tab.setAttribute("aria-selected",String(ativa));
      tab.tabIndex=ativa?0:-1;
      el(tab.getAttribute("aria-controls")).hidden=!ativa;
      if(ativa&&foco)tab.focus();
    }
    origens();
  };
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>escolher(tab.dataset.via,true);
    tab.onkeydown=e=>{
      const indice={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
      if(indice===undefined)return;
      e.preventDefault();escolher(tabs[indice].dataset.via,true);
    };
  });
  el("codigo").removeAttribute("name");
  el("codigo").oninput=()=>{g.buscaCodigo=el("codigo").value};
  if(g.buscaCodigo!==undefined)el("codigo").value=g.buscaCodigo;
  escolher(g.via||"manual",false);
}
function editarCarro(g){
  const c=g.car,tipos=regrasCarro.tipos;
  const anterior=c.tipo, fontes={...regrasCarro.fontes};
  delete fontes.energia;
  const eletrico=c.tipo==="eletrico",duplo=c.tipo==="plugin";
  const un=regrasCarro.unidades[c.fonte]||"L";
  if(g.medida&&un==="L"&&!eletrico&&c.fonte&&!c.medidaRevisada&&!c.exemplo&&!c.preco&&!c.rendimento){
    c.preco=g.medida.preco||"";
    c.rendimento=g.medida.rendimento;
    c.medicao="Das premissas · confira se o combustível e o ciclo são os mesmos.";
  }
  const travar=()=>{guardarCampos(c);editarCarro(g)};
  const par=(a,b,u)=>'<div class="par-fonte">'+campo(a,"Preço (R$/"+u+")",c[a],"Preço efetivo por unidade no ciclo escolhido.")+
    campo(b,"Rendimento (km/"+u+")",c[b],"Distância de trabalho por unidade de consumo medida no mesmo ciclo.")+"</div>";
  painel("Seu veículo",g.p.competencia+" · Dados comuns aos perfis",
    (g.form?etapasCarro(2):"")+(c.exemplo?'<p class="nota">Exemplo fictício · Confira os dados antes de usar.</p>':"")+'<div class="ficha">'+
    identificacaoVeiculo(c)+
    escolha("tipo","Propulsão",c.tipo,{"":"Escolha o tipo",...tipos},"Define quais despesas se aplicam.")+
    (c.tipo?'<h3>'+(eletrico?"Eletricidade":"Combustível")+'</h3>'+
    (eletrico?"":escolha("fonte","Combustível usado",c.fonte,{"":"Escolha o combustível",...fontes},"Para mistura, use o rendimento medido.")+
    (g.medida&&un==="L"?'<button type="button" id="medido" class="text">Usar medição da mesma fonte e ciclo</button>':"")+
    par("preco","rendimento",un))+
    (duplo?'<h3>Recarga elétrica</h3>'+campo("parcela","Distância em modo elétrico (%)",c.parcela,"Fração dos km atribuída à recarga. O restante usa combustível."):"")+
    (eletrico||duplo?par("tarifaKwh","autonomia","kWh"):"")+'<p id="origemConsumo" class="origem"></p>':"")+"</div>",()=>{
      guardarCampos(c);
      if(!c.tipo)erro("tipo","Escolha a propulsão.");
      if(g.via!=="manual"&&(!c.modelo||!regrasCarro.positivo(c.fipe))){
        el("via-"+g.via).focus();
        throw Error("Escolha o resultado da FIPE ou use Manual para informar modelo e valor.");
      }
      if(!c.modelo)erro("modelo","Identifique seu veículo.");
      validarPositivo("fipe");
      if(!eletrico){
        if(!c.fonte)erro("fonte","Escolha o combustível.");
        validarPositivo("preco");validarPositivo("rendimento");
      }
      if(duplo&&!regrasCarro.parcial(validarPositivo("parcela")))erro("parcela","Use uma parcela entre 0 e 100% para dividir os km.");
      if(eletrico||duplo){validarPositivo("tarifaKwh");validarPositivo("autonomia")}
      atualizar();
      g.veiculoPendente=false;
      g.energia=el("previa").textContent;
      editarEssenciais(g);
    },atualizar,"Avançar para custos");
  function atualizar(){
    const entrada={...c};guardarCampos(entrada);
    el("previa").textContent=Motor.previaEnergia(entrada,g.p.totalDistanceKm)||"Preço ÷ rendimento = custo por km";
  }
  navegarGuia(g,2);
  if(g.form)voltarGuia(()=>{guardarCampos(c);retomarGuia(g.form)});
  el("tipo").onchange=()=>{
    guardarCampos(c);
    if(c.tipo!==anterior){
      delete c.medicao;limparHistorico(c);
      if(anterior&&c.consulta){delete c.consulta;delete c.fipe;delete c.codigo}
    }
    editarCarro(g);
    el("tipo").focus();
  };
  if(el("fonte"))el("fonte").onchange=()=>{
    if(c.fonte&&el("fonte").value!==c.fonte){mostrarValor(el("preco"),"");mostrarValor(el("rendimento"),"");delete c.medicao;c.medidaRevisada="sim"}
    travar();el("fonte").focus();
  };
  const origens=()=>{
    const info=el("origemFipe"),valor=lerValor(el("fipe"));
    const resumo=g.via!=="manual"&&el("modelo").value&&regrasCarro.positivo(valor);
    info.hidden=!resumo&&!c.consulta;
    info.textContent=(resumo?el("modelo").value+" · "+moeda(valor)+" · ":"")+(c.consulta||"Valor manual");
    if(el("origemConsumo"))el("origemConsumo").textContent=c.medicao||"Use o preço e o rendimento do mesmo ciclo.";
  };
  origens();
  if(el("medido"))el("medido").onclick=()=>{
    if(!el("fonte").value)return el("fonte").focus();
    if(g.medida.preco)mostrarValor(el("preco"),g.medida.preco);
    mostrarValor(el("rendimento"),g.medida.rendimento);
    c.medicao="Rendimento"+(g.medida.preco?" e preço":"")+" das premissas · uso confirmado";
    origens();atualizar();
  };
  editor.querySelector("form").addEventListener("input",e=>{
    if(["modelo","fipe"].includes(e.target.id)){delete c.consulta;delete c.codigo;limparHistorico(c)}
    if(["rendimento","preco"].includes(e.target.id)){delete c.medicao;c.medidaRevisada="sim"}
    origens();
  });
  ligarFipe(g,origens);
}
/** Catálogo e código usam a mesma referência e a mesma confirmação. */
function ligarFipe(g,origens){
  const box=el("retornoFipe"),form=box.closest("form");
  let pedido;
  const marca=el("marcaFipe"),marcas=el("marcasFipe"),aviso=el("estadoMarca");
  const invalidar=()=>{
    pedido?.abort();pedido=undefined;box.replaceChildren();
    marca.value="";marca.oninput=null;marcas.replaceChildren();aviso.textContent="";
  };
  const mes=new Intl.DateTimeFormat("pt-BR",{month:"long",year:"numeric"}).format(new Date(g.p.competencia+"-01T12:00:00"));
  form.addEventListener("input",e=>{if(["codigo","modelo","fipe"].includes(e.target.id))invalidar()});
  ligarVias(g,invalidar,origens);
  el("buscarFipe").onclick=()=>buscar(false);
  // A navegação entre abas não envia consultas. Preservar o texto digitado durante a carga.
  marca.onfocus=marca.onclick=()=>{if(!pedido)buscar(true)};
  async function buscar(catalogo){
    if(!catalogo)invalidar();
    const codigo=el("codigo").value.trim();
    if(!catalogo&&!/^\d{6}-\d$/.test(codigo)){box.textContent="Use o formato 001004-9.";return}
    pedido=new AbortController();
    const {signal}=pedido;
    const atual=()=>box.isConnected&&!signal.aborted&&editor.open;
    const get=async path=>{
      // Uma nova leitura é segura apenas em falhas temporárias da mesma consulta.
      for(let tentativa=0;tentativa<2;tentativa++){
        if(!atual())throw Error();
        try{
          const r=await fetch("https://fipe.parallelum.com.br/api/v2/"+path,{
            signal:AbortSignal.any([signal,AbortSignal.timeout(8000)]),credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"});
          if(r.ok)return await r.json();
          if(r.status<500)break;
        }catch{if(!atual())throw Error()}
        if(!tentativa)await new Promise(resolve=>setTimeout(resolve,350));
      }
      throw Error();
    };
    const falha=()=>{
      if(!atual())return;
      pedido.abort();pedido=undefined;
      box.textContent="Consulta indisponível para esse mês. Tente novamente ou use Manual.";
      if(catalogo){
        marca.oninput=null;marcas.replaceChildren();aviso.textContent="";
        const repetir=document.createElement("button");
        repetir.type="button";repetir.textContent="Tentar novamente";
        repetir.onclick=()=>marca.focus();box.append(repetir);
      }
    };
    box.textContent="Consultando… Você pode digitar o valor.";
    try{
      const tabelas=await get("references");
      if(!atual())return;
      const referencias=tabelas.filter(t=>t?.month===mes.replace(" de ","/")&&/^\d+$/.test(t.code));
      if(referencias.length!==1)throw Error();
      const referencia=referencias[0].code;
      const carregar=path=>get("cars/"+path+"?reference="+referencia);
      let versao=0;
      box.replaceChildren();
      async function lista(path,titulo,proxima,ano=false){
        const id=++versao;
        const grupo=document.createElement("div");
        box.append(grupo);
        grupo.textContent="Buscando "+titulo+"…";
        try{
          const itens=await carregar(path);
          if(!atual()||id!==versao)return;
          const opcoes=itens.filter(i=>typeof i?.name==="string"&&(ano?/^\d{4,5}-\d+$/:/^\d+$/).test(i.code));
          if(!opcoes.length)throw Error();
          const limpar=()=>{versao++;while(grupo.nextElementSibling)grupo.nextElementSibling.remove()};
          grupo.className="campo";
          grupo.replaceChildren();
          if(ano){
            const select=document.createElement("select");
            select.setAttribute("aria-label",titulo+" FIPE");
            select.add(new Option("Escolha "+titulo,""));
            for(const o of opcoes)select.add(new Option(o.name,o.code));
            grupo.append("Ano e combustível",select);
            select.onchange=()=>{limpar();if(select.value)proxima(select.value)};
            return;
          }
          const primeira=titulo==="marca";
          const entrada=primeira?marca:document.createElement("input");
          const lista=primeira?marcas:document.createElement("datalist");
          const mensagem=primeira?aviso:document.createElement("small");
          if(!primeira){
            lista.id="modelosFipe";entrada.id="modeloFipe";
            entrada.setAttribute("list",lista.id);entrada.autocomplete="off";
            entrada.placeholder="Digite ou escolha o modelo";
            const label=document.createElement("label");
            label.htmlFor=entrada.id;label.textContent="Modelo";
            mensagem.id="estadoModelo";mensagem.setAttribute("role","status");
            entrada.setAttribute("aria-describedby",mensagem.id);
            grupo.append(label,entrada,lista,mensagem);
          }
          // O datalist filtra no próprio campo. Texto livre não autoriza buscar outra chave.
          const nomes=new Set(),repetidos=new Set(),codigos=new Map();
          for(const {name} of opcoes){
            const chave=normalizarCusto(name);
            if(nomes.has(chave))repetidos.add(chave);
            nomes.add(chave);
          }
          const fragmento=document.createDocumentFragment();
          for(const {name,code} of opcoes){
            const nome=repetidos.has(normalizarCusto(name))?name+" · "+code:name;
            codigos.set(normalizarCusto(nome),code);
            fragmento.append(new Option(nome,nome));
          }
          lista.replaceChildren(fragmento);
          let anterior;
          const chaves=[...codigos.keys()];
          entrada.oninput=e=>{
            if(!atual()||e?.isComposing)return;
            const chave=normalizarCusto(entrada.value),codigo=codigos.get(chave);
            mensagem.textContent=codigo?"":!chave?"Escolha na lista.":
              chaves.some(nome=>nome.includes(chave))?"Selecione uma opção da lista.":"Nenhuma opção encontrada.";
            if(codigo===anterior)return;
            limpar();anterior=codigo;if(codigo)proxima(codigo);
          };
          entrada.oninput();
        }catch{if(id===versao)falha()}
      }
      function anos(base){
        lista(base+"/years","ano e combustível",async variante=>{
          const id=++versao;
          const resultado=document.createElement("div");
          resultado.textContent="Buscando valor…";
          box.append(resultado);
          try{
            const d=await carregar(base+"/years/"+variante);
            if(!atual()||id!==versao)return;
            if(typeof d.price!=="string"||!/^R\$\s*\d{1,3}(?:\.\d{3})*,\d{2}$/.test(d.price)||
              ![d.brand,d.model,d.fuel].every(x=>typeof x==="string"&&x.trim()))throw Error();
            const valor=d.price.replace(/^R\$\s*/,"").replaceAll(".","");
            if(d.vehicleType!==1||!catalogo&&d.codeFipe!==codigo||!/^\d{6}-\d$/.test(d.codeFipe)||
              d.referenceMonth!==mes||String(d.modelYear)!==variante.split("-")[0]||!regrasCarro.positivo(valor))throw Error();
            const modelo=[d.brand,d.model,d.modelYear].join(" ");
            const usar=document.createElement("button");
            usar.type="button";usar.className="secondary";
            usar.textContent="Usar "+d.price;
            usar.onclick=()=>{
              if(!atual()||id!==versao)return;
              limparHistorico(g.car);
              el("codigo").value=g.buscaCodigo=g.car.codigo=d.codeFipe;
              el("modelo").value=modelo;mostrarValor(el("fipe"),valor);
              g.car.consulta="Parallelum · "+d.codeFipe+" · "+d.fuel+" · "+mes+" · tabela "+referencia+" · "+new Date().toISOString().slice(0,10);
              origens();invalidar();el("via-"+g.via).focus();
            };
            resultado.replaceChildren(modelo+" · "+d.fuel+" · "+mes+" ",usar);
          }catch{if(id===versao)falha()}
        },true);
      }
      if(catalogo)await lista("brands","marca",marca=>{
        const modelos="brands/"+marca+"/models";
        lista(modelos,"modelo",modelo=>anos(modelos+"/"+modelo));
      });
      else anos(codigo);
    }catch{falha()}
  }
}
function limparHistorico(c){
  delete c.fipeAnterior;
  if(c.ipvaSP){delete c.venal;c.ipvaSP="fipe"}
  if(c.origemDep==="historico")delete c.origemDep;
}
function guardarDeslocamento(g){
  if(!el("volta"))return;
  g.incluirVolta=el("volta").checked;
  g.retorno=lerRetorno(g.retorno,g.incluirVolta,false);
}
function temPrestacao(g){
  if(!g.form&&atual()?.excludedGroups?.fixed)return false;
  const linhas=g.form?g.extras:dados().fixedExpensesByScenario[cenario().id]||[];
  return regrasCarro.prestacao(linhas);
}
function opcoesVeiculo(g){
  const c=g.car;
  const incluir=!temPrestacao(g)&&(c.reserva?c.reserva==="sim":!!g.form);
  return '<h3>Depreciação</h3>'+liga("incluirDep","Reservar a perda de valor",incluir,
    temPrestacao(g)?"Reserva suspensa. O financiamento já está incluído.":"Estimativa mensal sobre a FIPE. Desative se a prestação integral já faz parte do orçamento.")+
    '<div id="reservaGrupo">'+campo("depreciacao","Depreciação anual (%)",Motor.hipoteseAnual(c),
    "Informe de 0 a 100%. Sem histórico, sugerimos 5% ao ano. Não é uma previsão da FIPE.")+
    '<small id="reservaResumo"></small>'+avancado(campo("fipeAnterior","FIPE há 12 meses (R$)",c.fipeAnterior,
    "Use o mesmo modelo, ano e combustível. A API gratuita não garante acesso ao histórico. Se houve valorização, a perda será zero.","decimal",true)+
    '<button type="button" class="text" id="reporDep">Usar taxa sugerida</button>',"Calcular pela FIPE anterior")+'</div>'+
    (g.form?'<h3>Reposicionamento</h3>'+liga("volta","Incluir custo de retorno vazio",!!g.incluirVolta,
      "Apenas custos adicionais. Desconte o que já estiver nos km e despesas do mês.")+
      '<div id="retornoGrupo">'+camposRetorno(g.retorno||Motor.emptyReturnDraft)+'<small id="voltaResumo"></small></div>':"");
}
function configurarReservas(g){
  const c=g.car;
  function atualizar(alvo){
    if(!temPrestacao(g))c.reserva=el("incluirDep").checked?"sim":"nao";
    el("reservaGrupo").hidden=!el("incluirDep").checked;
    if(alvo==="depreciacao")c.origemDep="manual";
    if(alvo==="fipeAnterior"||alvo==="reporDep")delete c.origemDep;
    c.fipeAnterior=lerValor(el("fipeAnterior"));
    if(c.origemDep!=="manual"){
      c.origemDep=c.fipeAnterior?"historico":"padrao";
      mostrarValor(el("depreciacao"),Motor.hipoteseAnual(c));
    }
    c.depreciacao=lerValor(el("depreciacao"));
    const origem={manual:"Taxa informada",historico:"Variação em 12 meses",padrao:"Hipótese de 5% ao ano"}[c.origemDep];
    const montante=regrasCarro.positivo(c.fipe)?Motor.exibir(Motor.reservaMensal(c)):null;
    el("reservaResumo").textContent=regrasCarro.taxaAnual(c.depreciacao)&&montante?
      origem+" · "+moeda(c.fipe)+" × "+c.depreciacao+"% ÷ 12 = "+reais(montante)+"/mês":"Confira a taxa e a FIPE anterior.";
    if(el("volta")){
      guardarDeslocamento(g);
      el("retornoGrupo").hidden=!g.incluirVolta;
      baseRetorno();
      const total=Motor.exibir(Motor.previaRetorno(g.retorno));
      el("voltaResumo").textContent=total?"Adicional de "+reais(total)+"/mês":"Informe o trecho e a tarifa para estimar o custo adicional.";
    }
  }
  el("incluirDep").disabled=temPrestacao(g);
  el("reporDep").onclick=()=>atualizar("reporDep");
  editor.querySelector("form").addEventListener("input",e=>atualizar(e.target.id));
  atualizar();
}
function validarReservas(g){
  if(g.car.reserva==="sim"){
    if(g.car.origemDep==="historico"){
      if(!regrasCarro.positivo(g.car.fipeAnterior))erro("fipeAnterior","Confira a FIPE anterior.");
    }
    if(!regrasCarro.taxaAnual(decimal("depreciacao")))erro("depreciacao","Use de 0 a 100% ao ano.");
  }
  if(g.incluirVolta){
    g.retorno=lerRetorno(g.retorno,true);
    const total=Motor.previaRetorno(g.retorno);
    if(total.status!=="ready")erro("n",total.reason);
  }
}
/** FT-073 · O valor fiscal anual tem precedência sobre a referência mensal. */
const custosSP=regrasCarro.custosSP;
function prepararTributos(g){
  const c=g.car,licenca=regrasCarro.licenciamento;
  const vigente=g.p.competencia.startsWith(custosSP.ano+"-");
  if(!vigente||g.regime==="manual"){
    if(c.ipvaSP){delete c.ipva;delete c.ipvaSP;delete c.ipvaPeriodo;delete c.venal}
    if(c.licencaSP){delete c.licenca;delete c.licencaSP;delete c.licencaPeriodo}
    return vigente;
  }
  if(g.regime===undefined)g.regime=g.form||c.ipvaSP||c.licencaSP?"sp":"manual";
  if(g.regime==="sp"){
    if(c.ipvaSP||!c.ipvaPeriodo&&!c.ipva){
      c.ipvaPeriodo="year";c.ipvaSP=c.venal?"venal":"fipe";
      c.ipva=custosSP.calcular(c.venal||c.fipe);
    }
    if(!c.licencaPeriodo&&!c.licenca){
      c.licencaPeriodo="year";c.licencaSP="sim";c.licenca=licenca.amount;
    }
  }
  return vigente;
}
function orientarCusto(id,g){
  const c=g.car;
  if(id==="seguro")return '<p class="custo-nota">Carros populares e intermediários de aplicativo · '+custosSP.faixa.map(moeda).join(" a ")+' por ano. Faixa de 2026, sem cotação individual. CEP, perfil e cobertura alteram o preço. <a target="_blank" rel="noreferrer" href="'+custosSP.seguro+'">Vivax</a></p>';
  if(g.regime!=="sp")return "";
  if(id==="ipva")return '<p class="custo-nota">SP · Passeio particular, sem benefício. Confira isenções, inclusive idade de fabricação e regras para híbridos. <a href="'+custosSP.fonte+'" target="_blank" rel="noreferrer">Regra estadual</a></p>'+
    '<div class="origem" id="baseTributo"></div>'+
    avancado(campo("venal","Valor venal da Sefaz (R$)",c.venal,"Informe a base fiscal deste ano. Em branco, usamos a FIPE mensal como aproximação.","decimal",true)+
    '<button type="button" class="text" id="restaurarIpva">Recalcular pela base</button>',"Ajustar a base do IPVA");
  return "";
}
function ligarTributos(g){
  const c=g.car;
  const atualizar=()=>{
    if(!el("baseTributo"))return;
    const fiscal=c.ipvaSP==="venal";
    el("baseTributo").textContent=c.ipvaSP?(fiscal?"Base informada":"Estimativa pela FIPE do mês")+" · "+moeda(fiscal?c.venal:c.fipe)+" × "+custosSP.taxa+"%":"Incidência ou valor informado por você";
  };
  if(el("regimeSP"))el("regimeSP").onchange=e=>{
    guardarCampos(c);guardarDeslocamento(g);
    g.regime=e.target.value;
    editarEssenciais(g);
    el("regimeSP").focus();
  };
  if(!el("baseTributo"))return;
  const calcular=()=>{
    c.venal=lerValor(el("venal"));
    c.ipvaSP=c.venal?"venal":"fipe";
    el("ipvaPeriodo").value="year";
    mostrarValor(el("ipva"),custosSP.calcular(c.venal||c.fipe));
    atualizarBase();
  };
  function atualizarBase(){atualizar();el("ipva").dispatchEvent(new Event("input",{bubbles:true}))}
  el("restaurarIpva").onclick=calcular;
  el("venal").oninput=calcular;
  editor.querySelector("form").addEventListener("input",e=>{
    if(!e.inputType&&e.target.id==="ipva")return;
    if(e.target.id==="ipvaPeriodo"&&c.ipvaSP)mostrarValor(el("ipva"),"");
    if(e.target.id==="licencaPeriodo"&&c.licencaSP)mostrarValor(el("licenca"),"");
    if(["ipva","ipvaPeriodo"].includes(e.target.id)){delete c.ipvaSP;atualizar()}
    if(["licenca","licencaPeriodo"].includes(e.target.id)&&e.isTrusted)delete c.licencaSP;
  },true);
  atualizar();
}
function editarEssenciais(g){
  const vigente=prepararTributos(g);
  const regime=vigente?escolha("regimeSP","Referência de impostos e taxas",g.regime,
    {sp:"SP · Passeio particular · 2026",manual:"Outra situação · informar valores"},"A sugestão inicial usa o contexto de São Paulo. Confira seu enquadramento. Não inclui multas e débitos."):"";
  const c=g.car, fixos=Object.entries(regrasCarro.fixos),uso=regrasCarro.aplicaveis(c.tipo);
  const licenca=regrasCarro.licenciamento;
  const legado=c.manutencao&&!c.manutencaoNome&&!g.form;
  const servico=escolha("coberturaServico","Há outra despesa de manutenção?",c.coberturaServico||"cobrar",{
      cobrar:"Sim, informar serviço",incluso:"Não, já incluída",nenhum:"Não há outro serviço"
    },"Alinhamento e balanceamento podem estar incluídos nos pneus. Só registre cobranças adicionais.")+
    '<div id="dadosServico"><p>Use a última troca ou um orçamento e o intervalo do manual ou do seu histórico.</p>'+
    (c.exemplo==="sim"||legado?'<p class="nota">A amostra antiga usava R$ 0,30/km para ilustrar o rateio. Esse valor não é uma cotação do veículo.</p>':"")+
    (legado?'<p role="alert">Valor anterior sem detalhamento. Confira o preço de cada serviço antes de salvar. Inclua os demais em Custos.</p>':"")+
    campo("manutencaoNome","Serviço principal",c.manutencaoNome,"Informe uma despesa. Use Adicionar serviço para registrar as outras sem substituir esta.","text")+
    '<p id="cobertura" class="nota" hidden>Inclua apenas o valor adicional. Se o serviço já estiver nos pneus, não o lance de novo.</p><div class="servicos">'+servicos.filter(n=>!erroIndividual(n,c.tipo)).slice(0,4).map(n=>'<button type="button" class="text" data-servico="'+esc(n)+'">'+esc(n)+'</button>').join("")+'</div>';
  const adicionais=g.extras.map((r,i)=>'<div class="linha-guia"><span>'+esc(origemItem(r).name)+'<small>'+descricao(r,g.p.totalDistanceKm)+'</small></span>'+
    acao("reverExtra","Editar","Pencil","text",'data-rever="'+i+'"')+
    acao("tirarExtra","Remover","Trash2","text",'data-tirar="'+i+'"')+'</div>').join("");
  const desgaste=uso.map(([id,n])=>'<fieldset class="medicao"><legend>'+n+'</legend>'+
    (c[id+"Perfil"]?'<p class="nota">Esta estimativa antiga inclui outros serviços. Substitua pelo preço efetivamente pago por este item.</p>':"")+
    (id==="manutencao"?servico:id==="oleo"?"<p>Some o óleo e o filtro de óleo da mesma troca. Outros filtros entram separadamente.</p>":"<p>Confira a nota da troca ou do rodízio. Para alinhamento e balanceamento, lance à parte só o que foi cobrado a mais por cada serviço.</p>")+'<div class="par-fonte">'+
    escolha(id+"Base","Cálculo",c[id+"Base"],{km:"Por km",ciclo:"Por troca"},"Informe a tarifa direta ou o custo e a duração de um ciclo.")+
    campo(id,"Valor (R$)",c[id],"Por km ou por troca completa, conforme a opção ao lado.")+"</div>"+
    campo(id+"Km","Intervalo (km)",c[id+"Km"],"Distância entre duas trocas ou revisões.")+'<small id="'+id+'Resumo"></small></fieldset>').join("");
  const contas=fixos.map(([id,n])=>'<fieldset class="medicao"><legend>'+n+'</legend>'+(vigente?orientarCusto(id,g):"")+'<div class="par-fonte">'+
    escolha(id+"Periodo","Incidência",c[id+"Periodo"]||"",{"":"Selecione",month:"Mensal",year:"Anual",na:"Não se aplica"},"Confirme a obrigação ou justifique a não incidência.")+
    campo(id,"Valor (R$)",c[id],"Informe o total do período escolhido.")+"</div>"+
    campo(id+"Motivo","Por que não se aplica?",c[id+"Motivo"],"Indique a razão, como isenção ou ausência de apólice.","text")+
    (id==="licenca"&&g.regime==="sp"&&g.p.competencia.startsWith(licenca.year+"-")?
      acao("sugerir","Usar SP · "+licenca.year+" · R$ "+licenca.amount+"/ano","Calculator","text",'data-sugestao="licenca"')+
      '<a target="_blank" rel="noreferrer" href="'+licenca.source+'">Fonte do valor em SP</a><br>':"")+
    '<small id="'+id+'Resumo"></small></fieldset>').join("");
  const pendencia=g.premissasPendentes?"Premissas":g.veiculoPendente?"Veículo":"";
  const cabecalho=g.form?etapasCarro(3)+(pendencia?'<p class="nota" role="alert">Revise '+pendencia+' antes de concluir. As estimativas estão pendentes.</p>':""):"";
  painel("Custos do veículo",c.modelo+" · "+g.p.totalDistanceKm+" km no mês",
    cabecalho+'<div class="ficha"><div class="orientacao"><b>Energia · '+esc(g.energia)+'</b><p>Calculada pelo preço e rendimento. Volte para ajustar.</p></div>'+
    '<h3>Desgaste e manutenção</h3><p>Cada valor cobre um único item. Considere apenas o que você paga.</p>'+
    desgaste+(g.form?'<div class="servicos">'+acao("maisServico","Adicionar serviço","Plus","secondary","id=maisServico")+'</div>':"")+
    '<h3>Fixos e recorrentes</h3>'+regime+contas+'</div>'+opcoesVeiculo(g)+
    (g.form?'<h3>Outras despesas do perfil</h3>'+sugestoesCustos(g)+adicionais+'<div class="acoes-fonte">'+
      Object.entries(grupos).map(([k,[i,n]])=>acao("incluirExtra",n,i,"secondary",'data-extra="'+k+'"')).join("")+
      '</div><p class="nota">Ao criar, você substitui o rascunho atual. Os cálculos salvos ficam preservados.</p>':""),
    ()=>{
      guardarCampos(c);
      if(c.ipvaSP==="venal")validarPositivo("venal");
      if(pendencia)throw Error("Revise "+pendencia+" antes de concluir.");
      for(const [id] of uso){
        if(id==="manutencao"){
          if(c.coberturaServico!=="cobrar")continue;
          const aviso=erroIndividual(c.manutencaoNome,c.tipo);
          if(aviso)erro("manutencaoNome",aviso);
          if((g.form?g.extras:todosOpcionais()).some(r=>!r.archived&&normalizarCusto(origemItem(r).name)===normalizarCusto(c.manutencaoNome)))
            erro("manutencaoNome","Este serviço já está cadastrado nas despesas opcionais.");
        }
        validarPositivo(id);
        if(c[id+"Base"]==="ciclo")validarPositivo(id+"Km");
      }
      for(const [id,n] of fixos){
        if(!c[id+"Periodo"])erro(id+"Periodo","Confirme a incidência de "+n+".");
        if(c[id+"Periodo"]==="na"){
          if(!c[id+"Motivo"])erro(id+"Motivo","Justifique a não incidência de "+n+".");
        }else validarPositivo(id);
      }
      validarReservas(g);
      concluirGuia(g);
    },()=>{
      const ficha={...c};guardarCampos(ficha);
      const semServico=ficha.coberturaServico!=="cobrar";
      el("dadosServico").hidden=semServico;
      el("cobertura").hidden=!/alinhamento|balanceamento/.test(normalizarCusto(ficha.manutencaoNome));
      let faltam=0;
      for(const [id] of [...uso,...fixos]){
        if(id==="manutencao"&&semServico)continue;
        const ciclo=el(id+"Base")?.value==="ciclo", periodo=el(id+"Periodo")?.value;
        const na=periodo==="na",entrada=el(id),motivo=el(id+"Motivo"),km=el(id+"Km");
        entrada.closest(".campo").hidden=na;
        if(motivo)motivo.closest(".campo").hidden=!na;
        if(km)km.closest(".campo").hidden=!ciclo;
        const valor=lerValor(entrada),divisor=ciclo?lerValor(km):periodo==="year"?"12":"1";
        const ok=na?motivo.value.trim():(id!=="manutencao"||!erroIndividual(ficha.manutencaoNome,c.tipo))&&periodo!==""&&regrasCarro.positivo(valor)&&regrasCarro.positivo(divisor);
        if(!ok)faltam++;
        const formula=ciclo?"Valor ÷ intervalo × km":km?"Tarifa × km":periodo==="year"?"Anual ÷ 12":"Mensal";
        const ref=regrasCarro.perfis.find(p=>p.id===c[id+"Perfil"]);
        const origem=ref&&!ciclo&&valor===regrasCarro.referenciaKm(id,ref.id)?"Estimativa · "+ref.name+" · ":
          id==="licenca"&&c.licencaSP&&periodo==="year"&&valor===licenca.amount?"SP · "+licenca.year+" · ":"";
        el(id+"Resumo").textContent=!ok?"Pendente":na?"Não incide":origem+formula+" · "+reais(Motor.exibir(Motor.custoEssencial(ficha,id,g.p.totalDistanceKm,cenario().calendarId)))+"/mês";
      }
      el("previa").textContent=faltam?"Itens a conferir · "+faltam:"Custos essenciais definidos";
    },g.form?"Calcular":"Salvar alterações");
  configurarReservas(g);
  for(const [id] of uso)el(id).addEventListener("input",()=>delete c[id+"Perfil"]);
  ligarTributos(g);
  navegarGuia(g,3);
  voltarGuia(()=>{guardarCampos(c);guardarDeslocamento(g);editarCarro(g)});
  for(const botao of editor.querySelectorAll("[data-sugestao]"))botao.onclick=()=>{
    const id=botao.dataset.sugestao;
    el("licencaPeriodo").value="year";mostrarValor(el(id),licenca.amount);c.licencaSP="sim";
    el(id).dispatchEvent(new Event("input",{bubbles:true}));el(id).focus();
  };
  for(const b of editor.querySelectorAll("[data-servico]"))b.onclick=()=>{
    if(el("manutencaoNome").value.trim()&&el("manutencao").value&&
       normalizarCusto(el("manutencaoNome").value)!==normalizarCusto(b.dataset.servico)&&
       !confirm("Substituir o serviço principal? Para manter os dois, cancele e use Adicionar serviço."))return;
    el("manutencaoNome").value=b.dataset.servico;
    el("manutencaoNome").dispatchEvent(new Event("input",{bubbles:true}));
    el("manutencao").focus();
  };
  const voltarAosCustos=()=>{
    editarEssenciais(g);
    editor.querySelector(".comuns")?.scrollIntoView({block:"start"});
  };
  const abrir=(grupo,i,s)=>{
    guardarCampos(c);guardarDeslocamento(g);
    const form=editor.querySelector("form");
    const car=c.coberturaServico==="cobrar"?c:{...c,manutencaoNome:""};
    editarItem(g.extras[i],{grupo,car,extras:g.extras,km:g.p.totalDistanceKm,mes:g.p.competencia,salvar:r=>{
      g.extras[i]=r;voltarAosCustos();
    }},grupo,s);
    voltarGuia(()=>retomarGuia(form));
  };
  if(g.form)el("maisServico").onclick=()=>{
    const lista=editor.querySelector(".comuns details");
    lista.open=true;
    lista.querySelector("button").focus();
    lista.scrollIntoView({block:"center"});
  };
  for(const b of editor.querySelectorAll("[data-comum]"))b.onclick=()=>{
    const s=comuns.find(i=>i.id===b.dataset.comum),item=localizarComum(g.extras,s);
    abrir(item?Object.keys(grupos).find(k=>pertence(item,k)):s.grupo,item?g.extras.indexOf(item):g.extras.length,s);
  };
  for(const b of editor.querySelectorAll("[data-extra]"))b.onclick=()=>abrir(b.dataset.extra,g.extras.length);
  for(const b of editor.querySelectorAll("[data-rever]"))b.onclick=()=>{
    const i=Number(b.dataset.rever);abrir(Object.keys(grupos).find(k=>pertence(g.extras[i],k)),i);
  };
  for(const b of editor.querySelectorAll("[data-tirar]"))b.onclick=()=>{
    if(!confirm("Remover esta despesa do rascunho?"))return;
    guardarCampos(c);guardarDeslocamento(g);g.extras.splice(Number(b.dataset.tirar),1);voltarAosCustos();
  };
}
/** A mesma configuração acompanha todos os contextos, fora dos grupos opcionais. */
function resumoVeiculo(c){
  const u=regrasCarro.unidades[c.fonte]||"L";
  const fontes=[];
  if(c.tipo!=="eletrico")fontes.push(regrasCarro.fontes[c.fonte]+" · "+c.preco+" R$/"+u+" · "+c.rendimento+" km/"+u);
  if(c.tipo==="plugin"||c.tipo==="eletrico")fontes.push("Eletricidade · "+c.tarifaKwh+" R$/kWh · "+c.autonomia+" km/kWh"+(c.parcela?" · "+c.parcela+"% dos km":""));
  if(c.reserva==="sim"){
    const suspensa=!atual()?.excludedGroups?.fixed&&regrasCarro.prestacao(dados().fixedExpensesByScenario[cenario().id]||[]);
    fontes.push(suspensa?"Reserva suspensa por financiamento":"Depreciação "+c.depreciacao+"% a.a. · "+reais(Motor.exibir(Motor.reservaMensal(c)))+"/mês");
  }
  return esc([c.modelo,regrasCarro.tipos[c.tipo],"FIPE "+moeda(c.fipe),...fontes].join(" · "));
}
function reverCarro(){
  const car={...dados().veiculo};
  if(car.mes!==doc.competence){delete car.fipe;delete car.consulta;limparHistorico(car)}
  editarCarro({car,extras:[],p:{competencia:doc.competence,totalDistanceKm:atual()?.totalDistanceKm||""}});
}
function concluirGuia(g){
  const {competencia,revenue,totalDistanceKm,assumption,pacto}=g.p;
  const ficha={...g.car};
  if(ficha.origemDep==="manual"&&!regrasCarro.positivo(ficha.fipeAnterior))delete ficha.fipeAnterior;
  if(ficha.reserva==="nao"&&!regrasCarro.taxaAnual(ficha.depreciacao)){
    delete ficha.depreciacao;delete ficha.origemDep;delete ficha.fipeAnterior;
  }
  const veiculo=Motor.configurarCarro(ficha,competencia);
  if(!veiculo)throw Error("Revise os dados e a competência do veículo.");
  if(!g.form){
    dados().veiculo=veiculo;
    editor.close();mudou();return;
  }
  const etapa=editor.querySelector("form"),anterior=doc,j=jornada(),o=objetivo(),id=cenario().id;
  try{
    editor.replaceChildren(g.form);
    doc=Motor.newCalculationDocument();
    doc.competence=competencia;
    const x=dados();
    x.grid=Motor.defaults();
    const fora=fracaoFora();
    if(fora)x.grid.kmFora=fora;
    if(referencia?.month===competencia)x.grid.salary=referencia;
    carregarGrade();
    el("horas").selectedIndex=Number(el("jornadaNova").value);
    el("objetivo").selectedIndex=1;
    x.dashboardScenarioId=id;
    x.offer.contextId=contexto();
    x.veiculo=veiculo;
    const fixos=x.fixedExpensesByScenario[id]=g.extras.filter(r=>!r.unit);
    const uso=x.usageExpensesByScenario[id]=g.extras.filter(r=>r.unit);
    aplicarContexto(d=>{
      Object.assign(d,{revenue,totalDistanceKm,assumption,titheEnabled:el("novoDizimo").checked});
      d.sources.ethanol.enabled=false;
      d.excludedGroups={fixed:!fixos.length,usage:!uso.length,returns:true};
      definirPacto(d,pacto);
    },true);
    g.form.aplicarLote?.();
    if(g.incluirVolta)for(const [id,d] of Object.entries(x.projectionsByContext)){
      d.excludedGroups={...d.excludedGroups,returns:false};
      x.offer.returnsByContext[id]={...g.retorno};
    }
    // Apenas na criação. Cada perfil conserva identidade e edição próprias.
    const copiar=r=>({...structuredClone(r),id:Motor.newPlannerId()});
    Motor.cenarios.forEach((c,p)=>{
      if(c.id===id)return;
      x.fixedExpensesByScenario[c.id]=fixos.map(copiar);
      x.usageExpensesByScenario[c.id]=uso.map(copiar);
      grade.hours.forEach((_,j)=>grade.goals.forEach((_,o)=>{
        const origem=contexto(j,o),destino=contexto(j,o,p);
        x.projectionsByContext[destino]=structuredClone(x.projectionsByContext[origem]);
        if(g.incluirVolta)x.offer.returnsByContext[destino]={...g.retorno};
      }));
    });
    const arquivo=serializar();
    if(arquivo.status!=="ready")throw Error(arquivo.reason);
    const gradeCalculada=Motor.cenarios.map((_,p)=>matriz(doc,p));
    for(const calculo of gradeCalculada.flat(2))if(calculo.status!=="ready")throw Error(calculo.reason);
    usarResultados(gradeCalculada);
  }catch(e){
    doc=anterior;carregarGrade();
    el("horas").selectedIndex=j;el("objetivo").selectedIndex=o;
    editor.replaceChildren(etapa);throw e;
  }
  origem="Rascunho";
  editor.close();location.hash="resumo";mostrar();
  avisar("Todas as jornadas e metas foram calculadas.");
}

/* módulo: pacto */
/** Controles comuns ao novo cálculo e aos ajustes do contexto. */
function camposPacto(p) {
  return liga("pactoAtivo","Incluir oferta / pacto",!!p,"Opcional e independente do dízimo. Reduz o lucro do mês.")+
    '<div id="pactoCampos" hidden>'+
    escolha("tipoPacto","Como definir a oferta?",p?.mode||"amount",{amount:"Valor mensal em reais",percent:"Percentual do repasse"},"O valor mensal permanece fixo. O percentual acompanha o repasse líquido, antes dos custos e do dízimo.")+
    campo("valorPacto","Valor mensal (R$)",p?.mode==="amount"?p.value:"","Informe quanto separar por mês, com até duas casas decimais.")+
    campo("taxaPacto","Percentual do repasse (%)",p?.mode==="percent"?p.value:"","Digite 2,5 para reservar 2,5% do mesmo repasse usado no dízimo. Máximo de 100%.")+
    '<p id="pactoPrevia" class="nota" role="status"></p></div>';
}
function pactoInformado() {
  if(!el("pactoAtivo").checked)return;
  const mode=el("tipoPacto").value,id=mode==="amount"?"valorPacto":"taxaPacto";
  const p={mode,value:decimal(id,true,true,2)};
  if(!Motor.pactoValido(p))erro(id,mode==="percent"?"Use um percentual positivo de até 100%.":"Use até 12 dígitos inteiros e duas casas decimais.");
  return p;
}
function definirPacto(r,p) {
  if(p)r.pledge={...p};
  else delete r.pledge;
}
function preverPacto(){
  const ativo=el("pactoAtivo").checked,mode=el("tipoPacto").value;
  el("pactoCampos").hidden=!ativo;
  for(const id of ["taxaPacto","valorPacto"]){
    const fora=(id==="valorPacto")!==(mode==="amount");
    el(id).disabled=!ativo||fora;
    el(id).closest(".campo").hidden=fora;
  }
  if(!ativo)return;
  const value=lerValor(el(mode==="amount"?"valorPacto":"taxaPacto"));
  const base=el("receita")?lerValor(el("receita")):atual()?.revenue;
  const taxa=mode==="percent"?numero(value):0;
  const total=taxa+((el("novoDizimo")||el("dizimo")).checked?10:0)+(el("tributo")?.checked?numero(el("aliquota").value):0);
  const previa=el("pactoPrevia"),estimado=Motor.previaPacto(base,{mode,value});
  previa.textContent=!Motor.pactoValido({mode,value})?"Preencha um valor positivo"+(mode==="percent"?" até 100%.":"."):
    estimado===null?"Informe o repasse para estimar a oferta.":
    (el("alcance")?"Oferta em "+duracao(grade.hours[jornada()])+" h/d · ":"Oferta mensal estimada · ")+reais(estimado)+
    (mode==="percent"?" sobre "+moeda(base):" fixa")+(total>=100?" · As deduções atingem ou superam 100% do repasse. Mínimos indisponíveis.":"");
}
function configurarNovo(area){
  area.insertAdjacentHTML("beforeend",liga("novoDizimo","Incluir dízimo de 10%",true,"Sobre o repasse líquido da plataforma antes das despesas, mesmo no prejuízo.")+camposPacto()+
    liga("usarExemplo","Partir do exemplo",false,"Sugere o Yaris, etanol e despesas fictícias. Revise os valores e complete o que faltar."));
  prepararValores(area);
  area.closest("form").addEventListener("input",preverPacto);
  preverPacto();
}
function daJornada(row){return Motor.porDistancia(row,atual()?.totalDistanceKm??"")}
function preverDistancia(){
  const campo=el("porKm"),km=el("unidade").value==="km";
  campo.closest(".toggle").hidden=!km;
  el("quantidade").disabled=km&&campo.checked;
  el("quantidade").closest(".campo").hidden=km&&campo.checked;
}
function resumoDeducoes(d,j){
  if(d.status!=="ready")return "";
  const {totalDistanceKm:km,pledge,week}=dados().projectionsByContext[contexto(j)];
  const itens=["Repasse "+reais(d.receita)];
  if(week)itens.push(Motor.contarSemana(week).efetivos+" dias");
  if(km)itens.push(numero(km).toLocaleString("pt-BR")+" km");
  for(const i of [0,1,2,3,9,4,5,6,7,8]){
    const nome=i===0&&dados().veiculo?"Energia e combustível":i===9&&pledge?(pledge.mode==="percent"?"Oferta ("+pledge.value+"%)":"Oferta fixa"):nomes[i];
    if(numero(d.parcelas[i])>0||i===9&&pledge)itens.push(nome+" "+reais(d.parcelas[i]));
  }
  return '<span class="deducoes">'+itens.map(t=>"<span>"+esc(t)+"</span>").join("")+"</span>";
}

/** Uma cópia rasa por contexto. Nada é gravado durante a prévia. */
function compararContribuicoes(){
  const originais=dados().projectionsByContext,agora=atual();
  if(!agora?.revenue)return abrirPremissas(false);
  const antes=pendente?matriz():resultados;
  const meta=objetivo(),indice=jornada(),alvos=[];
  grade.hours.forEach((h,j)=>grade.goals.forEach((g,o)=>{
    const id=contexto(j,o);
    if(antes[j][o].status==="ready")alvos.push({id,j,o});
  }));
  const conteudo=escolha("alcance","Onde aplicar?","uma",{
    uma:"Só nesta jornada e meta",meta:"Todas as jornadas desta meta",perfil:"Todas as jornadas e metas"
  },"Só entram combinações calculáveis deste perfil. Os demais custos e as premissas ficam intactos.")+
    liga("dizimo","Incluir dízimo de 10%",agora.titheEnabled,"Sobre o repasse líquido da plataforma, antes dos custos e da oferta.")+
    camposPacto(agora.pledge)+
    '<div id="efeitoPacto" tabindex="-1" role="region" aria-label="Comparação do lucro"></div>';
  function simular(confirmar){
    const area=el("efeitoPacto");
    const alcance=el("alcance").value;
    const destinos=alvos.filter(({j,o})=>alcance==="perfil"||o===meta&&(alcance==="meta"||j===indice));
    const ativo=el("pactoAtivo").checked,mode=el("tipoPacto").value;
    const value=lerValor(el(mode==="amount"?"valorPacto":"taxaPacto"));
    const p=ativo?{mode,value}:undefined;
    const botao=el("editor").querySelector(".base .primary");
    const dizimo=el("dizimo").checked;
    if(confirmar)pactoInformado();
    if(ativo&&!Motor.pactoValido(p)){
      area.replaceChildren();
      botao.disabled=true;
      el("previa").textContent="Confira o valor da oferta.";
      return;
    }
    const map={...originais},alterados=[];
    for(const {id} of destinos){
      const x=originais[id];
      if(x.titheEnabled===dizimo&&x.pledge?.mode===p?.mode&&x.pledge?.value===p?.value)continue;
      map[id]={...x,titheEnabled:dizimo};
      definirPacto(map[id],p);
      alterados.push(id);
    }
    // Renderizar a meta visível. Conferir também as demais no momento da aplicação.
    const teste={...doc,inputs:{...dados(),projectionsByContext:map}},lote=new Map();
    const linhas=[];
    for(const {id,j,o} of destinos){
      if(!confirmar&&o!==meta)continue;
      const r=Motor.projetar(teste,perfil(),id,lote);
      if(r.status!=="ready")throw Error(r.reason);
      if(o===meta)linhas.push(`<tr><th scope="row">${duracao(grade.hours[j])} h</th><td>${reais(antes[j][o].lucro)}</td><td>${reais(r.lucro)}</td></tr>`);
    }
    const n=alterados.length;
    area.innerHTML=`<table><caption>Lucro mensal · ${Motor.label(grade.goals[meta].value)}</caption>
      <thead><tr><th>Dia</th><th>Antes</th><th>Depois</th></tr></thead><tbody>${linhas.join("")}</tbody></table>
      <small>${alcance==="perfil"?"A tabela mostra a meta selecionada. A mudança inclui as demais metas calculadas. ":""}Só dízimo e oferta serão substituídos em ${esc(cenario().name)}.</small>`;
    botao.disabled=!n;
    el("previa").textContent="Nenhuma alteração para aplicar.";
    if(n){
      const ver=document.createElement("button");
      ver.type="button";
      ver.className="ver-impacto";
      ver.textContent=`Ver impacto · ${n} de ${destinos.length} combinações`;
      ver.onclick=()=>{
        area.focus({preventScroll:true});
        area.scrollIntoView({block:"start"});
      };
      el("previa").replaceChildren(ver);
    }
    if(!confirmar||!n)return;
    dados().projectionsByContext=map;
    editor.close();
    mudou();
  }
  painel("Dízimo e oferta",resumoContexto(),conteudo,()=>simular(true),()=>{
    preverPacto();
    simular(false);
  },"Aplicar ajustes");
}

/* módulo: semana */
const semanaNomes=["Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado","Domingo"];
const abreviaDia=i=>semanaNomes[i-1].slice(0,3);
function textoSemana(w,h){
  if(!w)return "";
  const {efetivos}=Motor.contarSemana(w);
  const dias=w.days.length===7?"Todos os dias":Motor.ordemSemana.filter(i=>w.days.includes(i)).map(abreviaDia).join(" · ");
  return dias+" · "+efetivos+" dias"+(w.loss?" após "+w.loss+(w.loss===1?" folga":" folgas"):"")+" · "+(efetivos*h).toLocaleString("pt-BR")+" h/mês";
}
function mesDoPlano(novo){
  return (!novo&&doc.competence)||new Date().toLocaleDateString("sv-SE").slice(0,7);
}
function controlesSemana(w,mes,editarMes=true){
  const dias=w?.days??Motor.diasPadrao;
  return `<fieldset class="semana" id="semana">
    <legend>Em quais dias você trabalha?</legend>
    <div class="dias-semana">${Motor.ordemSemana.map(i=>`<label>
      <input type="checkbox" aria-label="${semanaNomes[i-1]}" data-dia="${i}" ${dias.includes(i)?"checked":""}>
      <span>${abreviaDia(i)}</span></label>`).join("")}</div>
    <div class="atalhos-semana">${[["Seg a sex",Motor.diasPadrao.join("")],["Fim de semana","67"],["Todos","1234567"]].map(([nome,ids])=>`<button type="button" data-semana="${ids}">${nome}</button>`).join("")}</div>
    <div class="par-fonte">${editarMes?campo("mesSemana","Mês de trabalho",mes,"Dias da semana são contados no calendário real deste mês.","month"):""}
    ${campo("folgasSemana","Folgas extras",String(w?.loss??0),"Dias marcados em que você não vai trabalhar. Conte cada ausência uma vez, inclusive feriados que decidir folgar.")}</div>
    <div class="totais-semana" id="contagemSemana" role="status"></div>
    </fieldset>`;
}
function lerSemana(mes){
  const days=[...editor.querySelectorAll("[data-dia]:checked")].map(e=>Number(e.dataset.dia)).sort((a,b)=>a-b);
  const texto=el("folgasSemana").value.trim();
  const loss=/^\d{1,2}$/.test(texto)?Number(texto):NaN;
  return {days,month:el("mesSemana")?.value??mes,loss};
}
function contarEscolha(mes,h){
  const w=lerSemana(mes),saida=el("contagemSemana");
  try{
    const c=Motor.contarSemana(w);
    saida.textContent=`${w.days.length} d/semana · ${c.previstos} no mês − ${w.loss} folgas = ${c.efetivos} dias de trabalho`+
      (h?" · "+(c.efetivos*h).toLocaleString("pt-BR")+" h":"");
    if(!c.efetivos)throw Error("Sem dias efetivos. Revise as folgas para projetar o mês.");
    return {w,c};
  }catch(e){saida.textContent=e.message;return null}
}
function ligarAtalhos(){
  for(const b of editor.querySelectorAll("[data-semana]"))b.onclick=()=>{
    for(const d of editor.querySelectorAll("[data-dia]"))d.checked=b.dataset.semana.includes(d.dataset.dia);
    b.dispatchEvent(new Event("input",{bubbles:true}));
  };
}
/** A entrada mensal existente permanece como fonte alternativa, sem somar dois calendários. */
function anexarSemana(estado,id,mes,externo=false){
  const entrada=el(id),campoDias=entrada.closest(".campo"),bloco=campoDias.closest(".par-fonte")||campoDias;
  if(!estado.week&&estado.diasManuais===undefined&&!entrada.value){
    const salva=!estado.novo&&atual()?.week;
    estado.week={month:mes,days:salva?.days??[...Motor.diasPadrao],loss:salva?.loss??0};
  }
  bloco.insertAdjacentHTML("afterend",liga("usarSemana","Escolher dias da semana",!!estado.week,
    "A sugestão é de segunda a sexta. Desative para informar apenas o total mensal.")+controlesSemana(estado.week,estado.week?.month||mes,!externo));
  const form=editor.querySelector("form");
  const sincronizar=()=>{
    const ligada=el("usarSemana").checked;
    el("semana").hidden=!ligada;
    campoDias.hidden=ligada;
    entrada.disabled=ligada;
    if(!ligada){
      if(estado.week)entrada.value=estado.diasManuais||"";
      delete estado.week;
      estado.diasManuais=entrada.value;
      return;
    }
    const mesAtual=externo?el("mes").value:mes;
    const t=contarEscolha(mesAtual,externo&&estado.novo?Motor.defaults().hours[Number(el("jornadaNova").value)].value:undefined);
    estado.week=lerSemana(mesAtual);
    entrada.value=t?String(t.c.efetivos):"";
  };
  sincronizar();
  ligarAtalhos();
  if(estado.week&&!externo)estado.valores.dias=entrada.value;
  form.addEventListener("input",sincronizar,true);
  form.addEventListener("submit",e=>{
    if(!estado.week||entrada.value||(externo&&!estado.novo&&el("destinos").hidden))return;
    e.preventDefault();e.stopImmediatePropagation();
    el("previa").textContent=el("contagemSemana").textContent;
    editor.querySelector(estado.week.days.length?"#folgasSemana":"[data-dia]").focus();
  },true);
}
function definirSemana(d,w){
  if(!w){delete d.week;return}
  const count=Motor.contarSemana(w).efetivos;
  d.week={...w,basis:{count,km:d.totalDistanceKm,revenue:d.revenue}};
}

/** Compara rascunhos independentes no perfil escolhido, sempre a partir da base original. */
function planejarSemana(){
  const x=atual(),m=doc.competence;
  if(!x?.revenue||!x.totalDistanceKm||!m)return abrirPremissas(false);
  const tabela=dados().projectionsByContext,horas=grade.hours;
  const linhas=[];
  for(const [j,h] of horas.entries())for(const o of grade.goals.keys()){
    const id=contexto(j,o),d=tabela[id];
    if(d?.revenue&&d.totalDistanceKm)linhas.push({id,d,j,o,h});
  }
  const campos=controlesSemana(x.week,m,false)+
    escolha("ondeSemana","Aplicar a","uma",{uma:"Só nesta jornada e meta",meta:"Jornadas desta meta",perfil:"Todas as jornadas e metas preenchidas"},"A escala e os totais serão ajustados apenas nas combinações preenchidas deste perfil.")+
    campo("diasOrigem","Quantos dias geraram os totais atuais?","","Informe a base de todos os destinos sem escala. Se as bases forem diferentes, ajuste cada jornada separadamente.")+
    '<p id="explicaSemana"></p><div id="resultadoSemana"></div>';
  function atualizar(aplicar){
    const total=contarEscolha(m,horas[jornada()].value),alcance=el("ondeSemana").value;
    const destinos=linhas.filter(({j,o})=>alcance==="perfil"||o===objetivo()&&(alcance==="meta"||j===jornada()));
    const semBase=destinos.filter(t=>!t.d.week).length;
    el("diasOrigem").closest(".campo").hidden=!semBase;
    el("explicaSemana").textContent="Mantém o ritmo diário e os fixos mensais. As folgas substituem os dias perdidos do orçamento. Confira os custos de uso manual.";
    const area=el("resultadoSemana"),botao=editor.querySelector(".base .primary");
    botao.disabled=true;
    area.replaceChildren();
    if(!total){el("previa").textContent=el("contagemSemana").textContent;return}
    const count=Number(el("diasOrigem").value.trim());
    if(semBase&&(!/^\d{1,2}$/.test(el("diasOrigem").value.trim())||count<1||count>total.c.limite)){
      el("previa").textContent="Informe quantos dias geraram os valores atuais.";return;
    }
    const map={...tabela},teste={...doc,inputs:{...dados(),projectionsByContext:map}},lote=new Map(),itens=[];
    try{
      for(const {id,d,o,h} of destinos){
        const basis=d.week?.basis||{count,km:d.totalDistanceKm,revenue:d.revenue};
        const week={...total.w,basis};
        map[id]={...d,week,...Motor.escalarSemana(week)};
        if(o!==objetivo())continue;
        const r=Motor.projetar(teste,perfil(),id,lote);
        itens.push(`<tr><th scope="row">${duracao(h)} h</th><td>${moeda(map[id].revenue)}</td><td>${reais(r.lucro)}</td></tr>`);
      }
    }catch(e){el("previa").textContent=e.message;return}
    area.innerHTML=`<table><caption>Prévia mensal · ${Motor.label(grade.goals[objetivo()].value)}</caption><thead><tr><th>Dia</th><th>Repasse</th><th>Lucro</th></tr></thead><tbody>${itens.join("")}</tbody></table>`;
    botao.disabled=false;
    const ver=document.createElement("button");
    ver.type="button";ver.className="ver-impacto";
    ver.textContent="Ver prévia · "+total.c.efetivos+" dias · "+destinos.length+(destinos.length===1?" combinação":" combinações");
    ver.onclick=()=>{area.tabIndex=-1;area.focus({preventScroll:true});area.scrollIntoView({block:"nearest"})};
    el("previa").replaceChildren(ver);
    if(aplicar){dados().projectionsByContext=map;editor.close();mudou()}
  }
  painel("Semana de trabalho",mes()+" · "+resumoContexto(),campos,()=>atualizar(true),()=>atualizar(false),"Aplicar escala");
  ligarAtalhos();
}

/* módulo: orientacao */

/** Rótulos sobre a origem acompanham a seleção, inclusive após ler um arquivo. */
function origemDaJornada(j){
  const texto=dados().projectionsByContext[contexto(j)]?.assumption||"";
  if(!texto)return "";
  const nome=texto.startsWith("Exemplo fictício")?"Exemplo":
    texto.startsWith("Hipótese")?"Hipótese":
    texto.includes("Ritmo constante")?"Por hora":texto.includes("Mesma duração")?"Histórico":"Informada";
  return `<span class="tipo-origem">${nome}</span>`;
}

/** Em telas estreitas mover o cartão real para antes dos comandos, sem duplicar controles. */
const estreito=matchMedia("screen and (max-width: 48rem)");
function posicionarResumo(){
  const painel=el("painel"),slot=el("resultado-curto");
  const cartao=painel.querySelector(".hero,.missing")||slot.firstElementChild;
  if(!cartao||!painel.classList.contains("resumo"))return;
  if(estreito.matches)slot.append(cartao);
  else if(slot.contains(cartao))painel.prepend(cartao);
}
estreito.addEventListener("change",posicionarResumo);

function orientarResumo(rota,ok){
  el("resultado-curto").replaceChildren();
  const texto=atual()?.assumption||"";
  el("localReferencia").hidden=!texto.startsWith("Exemplo fictício");
  if(rota==="resumo")posicionarResumo();
  const ajuda=el("conteudo").querySelector(".missing");
  if(ajuda&&!ok&&!atual()?.revenue)ajuda.insertAdjacentHTML("beforeend",acao("premissas","Informar premissas","Calculator"));
  if(rota==="jornadas"||rota==="resumo"){
    const lista=el("painel").querySelector(".comparison");
    const dica=texto.startsWith("Exemplo fictício")?"Os valores são fictícios. Comece com os km e o repasse de um dia.":
      "Só os horários escolhidos recebem a estimativa. Refaça a projeção após mudar suas premissas.";
    const anteriores=grade.hours.filter((hora,j)=>{
      const memo=dados().projectionsByContext[contexto(j)]?.assumption||"";
      const anterior=memo.match(/× (\d+(?:,\d+)?) h\/d ÷/);
      return anterior&&numero(anterior[1])!==hora.value;
    });
    if(anteriores.length)lista.insertAdjacentHTML("afterbegin",`<p class="nota">Horas alteradas em ${anteriores.map(duracao).join(", ")} h/d. Os totais foram mantidos. Revise as premissas dessas jornadas.</p>`);
    lista.insertAdjacentHTML("beforeend",`<div class="comparar-cta"><p>${dica}</p>${acao("premissas","Projetar jornadas","Clock3","secondary")}</div>`);
    if(rota==="jornadas"&&atual()?.revenue)lista.querySelector(".row").insertAdjacentHTML("afterend",
      '<div class="linha-semana">'+acao("semana","Semana de trabalho","CalendarDays","secondary")+
      '<span>'+esc(atual().week?textoSemana(atual().week,grade.hours[jornada()].value):"Escolha os dias que pretende trabalhar.")+'</span></div>');
    if(rota==="jornadas"&&ok)lista.querySelector(".comparar-cta button").insertAdjacentHTML("beforebegin",
      acao("contribuir","Dízimo e oferta","SlidersHorizontal","secondary"));
    if(ok&&!dados().veiculo&&atual()?.excludedGroups?.fixed&&atual()?.excludedGroups?.usage){
      const aviso=document.createElement("p");
      aviso.className="nota aviso-custos";
      aviso.innerHTML='Fixos e variáveis estão fora do lucro. '+acao("opcoes","Revisar grupos","Settings2","text");
      document.querySelector(".hero").append(aviso);
    }
  }
}

/** Descreve o alcance das sete ferramentas sem duplicar os respectivos formulários. */
let observador;
function orientarFerramenta(host){
  const orientacoes=[
    "Quanto fica disponível depois de separar as reservas? Simule antes de aplicar.",
    "Revise primeiro o perfil e a jornada. Os custos do perfil afetam mais de um horário.",
    "Inclua o caminho até o passageiro e o retorno. Compare o repasse com o tempo total.",
    "Quantas corridas cabem na jornada? Considere também a espera entre ofertas.",
    "Compare o custo por km no mesmo tipo de percurso.",
    "Use despesas de manutenção já conhecidas e confira o que já foi reservado.",
    "Para baixar o cálculo completo, volte ao resumo e escolha Salvar."
  ];
  const nav=host.querySelector(".dock nav"),antes=host.querySelector(".surface");
  if(!nav||!antes)return;
  const guia=document.createElement("div");
  guia.className="contexto-ferramenta";
  antes.before(guia);
  const atualizar=()=>{
    const botoes=Array.from(nav.querySelectorAll("button"));
    const atual=botoes.findIndex(b=>b.getAttribute("aria-pressed")==="true");
    guia.textContent=orientacoes[atual]||"";
  };
  observador?.disconnect();
  observador=new MutationObserver(atualizar);
  observador.observe(nav,{subtree:true,attributes:true,attributeFilter:["aria-pressed"]});
  atualizar();
}
function retomarFerramenta(aba){
  observador?.disconnect();
  el("oficina").querySelector(".contexto-ferramenta")?.remove();
  const origem=document.querySelector(`.quick-tools [data-act="${aba}"]`);
  const botao=origem?.getClientRects().length?origem:document.querySelector('header [data-act="config"]');
  botao.focus();
}

return {iniciarPlanejador, avisar, mensagem};
}
