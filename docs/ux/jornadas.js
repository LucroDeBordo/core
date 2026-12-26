/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";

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
