/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";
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
  const value=el(mode==="amount"?"valorPacto":"taxaPacto").value.trim().replace(".",",");
  const base=(el("receita")?.value??atual()?.revenue)?.replace(".",",");
  const taxa=mode==="percent"?numero(value):0;
  const total=taxa+((el("novoDizimo")||el("dizimo")).checked?10:0)+(el("tributo")?.checked?numero(el("aliquota").value):0);
  const previa=el("pactoPrevia"),estimado=Motor.previaPacto(base,{mode,value});
  previa.textContent=!Motor.pactoValido({mode,value})?"Preencha um valor positivo"+(mode==="percent"?" até 100%.":"."):
    estimado===null?"Informe o repasse para estimar a oferta.":
    (el("alcance")?"Oferta em "+duracao(grade.hours[jornada()])+" h/d · ":"Oferta mensal estimada · ")+reais(estimado)+
    (mode==="percent"?" sobre "+moeda(base):" fixa")+(total>=100?" · As deduções atingem ou superam 100% do repasse. Mínimos indisponíveis.":"");
}
/** Usa somente os custos do exemplo. Nenhuma receita ou fluxo fictício é copiado. */
function custosDeExemplo(){
  const x=amostra(true).inputs,k=cenario().id;
  dados().fixedExpensesByScenario[k]=x.fixedExpensesByScenario[k];
  dados().usageExpensesByScenario[k]=x.usageExpensesByScenario[k].map(r=>({...r,byDistance:true}));
}
function configurarNovo(grupo){
  grupo.insertAdjacentHTML("beforebegin",liga("usarExemplo","Usar custos do exemplo",false,
    "R$ 1.010/mês de fixos e R$ 0,30 por km de manutenção. Preenche o etanol a R$ 4/L e 6,8 km/L. Confira e ajuste.")+
    liga("novoDizimo","Incluir dízimo de 10%",true,"Sobre o repasse líquido da plataforma antes das despesas, mesmo no prejuízo.")+camposPacto());
  let anterior;
  el("usarExemplo").onchange=()=>{
    const campos=[el("novoPreco"),el("novoConsumo")],incluir=el("incluirEtanol");
    const marcar=el("usarExemplo").checked;
    if(marcar)anterior=[...campos.map(e=>e.value),incluir.checked];
    const combustivel=amostra(true).inputs.fuel.ethanol;
    const valores=[combustivel.price,combustivel.efficiency];
    campos.forEach((e,i)=>{if(marcar||e.value===valores[i])e.value=marcar?valores[i]:anterior[i]});
    incluir.checked=marcar||anterior[2];
    incluir.onchange();
  };
  grupo.closest("form").addEventListener("input",preverPacto);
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
    const nome=i===9&&pledge?(pledge.mode==="percent"?"Oferta ("+pledge.value+"%)":"Oferta fixa"):nomes[i];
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
    const value=el(mode==="amount"?"valorPacto":"taxaPacto").value.trim().replace(".",",");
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
