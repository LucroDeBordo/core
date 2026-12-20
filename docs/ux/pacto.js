/*! MPL-2.0 · FT-043 · _RCF/dizimo.md */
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
  const previa=el("pactoPrevia");
  previa.textContent=!Motor.pactoValido({mode,value})?"Preencha um valor positivo"+(mode==="percent"?" até 100%.":"."):
    mode==="percent"&&!base?"Informe o repasse para estimar a oferta.":
    "Oferta mensal estimada · "+moeda(mode==="amount"?numero(value):numero(base)*taxa/100)+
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
  const km=dados().projectionsByContext[contexto(j)]?.totalDistanceKm;
  const itens=["Repasse "+reais(d.receita)];
  if(km)itens.push(numero(km).toLocaleString("pt-BR")+" km");
  for(const i of [0,1,2,3,9,4,5,6,7,8]){
    if(numero(d.parcelas[i])>0)itens.push(nomes[i]+" "+reais(d.parcelas[i]));
  }
  return '<span class="deducoes">'+itens.map(t=>"<span>"+esc(t)+"</span>").join("")+"</span>";
}
