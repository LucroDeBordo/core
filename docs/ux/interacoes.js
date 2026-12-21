/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";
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
function semaforo(d,papel=false){
  const r=d.precos?.semaforo,h=d.hora;
  if(pendente&&!papel)return '<div class="sinais">Recalcule antes de configurar o semáforo.</div>';
  const base=r?.fora?`Pisos por km da oferta · ${esc(r.fora)}% dos km fora do cartão`:"Por km total · confirme a distância antes de transferir";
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
  const v=d.projection.value,g=v.remainingRevenueFactor;
  if(BigInt(g.numerator)<=0n)return "Aumentar o repasse não resolve";
  const x=d.projection.gap.value;
  return "+"+moeda(Math.ceil(-100*Number(x.numerator)*Number(g.denominator)/(Number(x.denominator)*Number(g.numerator)))/100);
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
