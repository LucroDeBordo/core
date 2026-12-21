/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";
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
