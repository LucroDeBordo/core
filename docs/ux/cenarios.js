/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";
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
