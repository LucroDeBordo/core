/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";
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
      <button class="primary">${icone("Check")}${botao}</button></div></div>`:""}</form>`;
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
function descricao(r) {
  const item=origemItem(r);
  if(r.unit) {
    const v=daJornada(r).valuesByUnit[r.unit];
    return `${esc(v?.quantity)}${r.byDistance?" km da jornada":""} × R$ ${esc(v?.rate)} / ${Motor.usageUnitNames[r.unit]}`;
  }
  if(r.percentage?.enabled) return `${esc(r.percentage.rate)}% de R$ ${esc(r.percentage.baseAmount)} · ${periodos[r.period]}`;
  return `${/^\d+(,\d{1,2})?$/.test(item.amount)?moeda(item.amount):"R$ "+esc(item.amount)} · ${periodos[item.period]}`;
}
/** Composição da projeção. A seleção e os filtros de cadastro são independentes. */
function composicao(d){
  const x=atual(),c=dados().veiculo;
  if(d.status!=="ready"||!x)return '<section class="card composicao"><h2>Composição pendente</h2><p>'+esc(d.reason||"Confira as premissas desta jornada.")+'</p>'+acao("config","Revisar dados","Settings2","text")+'</section>';
  const itens=[],avisos=[];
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
      incluir(grupo==="uso"?2:1,id==="manutencao"?nomesPrototipo.get(c)||name:id==="oleo"?"Óleo do motor e filtro de óleo":name,base,Motor.exibir(monthly),"essenciais",id);
    }
  }
  for(const aba of Object.keys(grupos)){
    if(x.excludedGroups?.[chave(aba)])continue;
    for(const item of daAba(aba)){
      if(item.archived||!item.enabled)continue;
      const valor=Motor.exibir(Motor.mensal(daJornada(item),perfil(),doc.competence));
      incluir(item.unit?2:1,origemItem(item).name||"Sem nome",descricao(item),valor,"editarParcela","",'data-aba="'+aba+'" data-id="'+esc(item.id)+'"');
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
    <small>Edite cada valor na origem. Itens obrigatórios permanecem no cálculo enquanto aplicáveis.</small></section>`;
}
/** Lista rubricas do perfil, mantendo disponíveis as pausadas e arquivadas. */
const nomesPrototipo=new WeakMap();
const servicos=["Pastilhas de freio","Alinhamento","Balanceamento","Filtro de cabine","Filtro de ar do motor","Bateria auxiliar","Fluido de freio"];
const comuns=[
  ["financing","Financiamento","fixos","Use a prestação do contrato. Enquanto ela entrar no cálculo, a reserva de depreciação ficará suspensa."],
  ["aluguel","Aluguel do veículo","fixos","Confira o período do contrato e desconte serviços já cobertos."],
  ["incremental-phone","Telefonia de trabalho","recorrentes","Use apenas o adicional do plano para trabalhar.",null,"Plano de dados"],
  ["rotapro-subscription","Assinatura de aplicativo","recorrentes","Confira o valor e a periodicidade da assinatura."],
  ["recurring-cleaning","Lavagem recorrente","recorrentes","Use o preço do plano. Conte à parte só as lavagens extras.",null,"Lavagem"],
  ["trip-cleaning","Lavagem avulsa","variaveis","Conte apenas lavagens fora do plano.","event"],
  ["parking","Estacionamento","variaveis","Use o preço e as horas de estacionamento pagas por você.","hour"],
  ["pedagio","Pedágio","variaveis","Considere apenas passagens sem reembolso.","passage"],
  ...servicos.map((nome,i)=>["servico"+i,nome,"variaveis",nome==="Alinhamento"?"Inclua somente o valor cobrado à parte, sem repetir o que já foi pago nos pneus.":"Use o preço deste serviço dividido pelos km entre trocas. Para uma cobrança avulsa, escolha Evento.","km"])
].map(([id,name,grupo,hint,unit,alias])=>({id,name,grupo,hint,alias,modelo:{name,
  ...(!["aluguel","pedagio"].includes(id)&&!id.startsWith("servico")?{category:id}:{}),
  ...(unit?{unit,...(unit==="km"?{byDistance:true}:{})}:{})}}));
const normalizarCusto=s=>(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase().replace(/\s+/g," ");
function erroIndividual(nome,tipo){
  const n=normalizarCusto(nome);
  if(!n||/^(?:(?:demais|outras?|reserva(?: de| para)?) )?(?:manutencoes|manutencao|despesas?|custos?|servicos?|reparos?)(?: em geral| geral| do veiculo| preventiva| corretiva)?$|^(?:outros?|diversos?|reserva)$/.test(n))
    return "Identifique um único serviço, como alinhamento. Cadastre cada despesa separadamente.";
  if(/^(?:troca (?:de |do )?)?(?:oleo(?: do motor)? (?:e |\+ )?filtro(?: de oleo)?|filtro (?:de |do )?oleo|oleo(?: (?:do |de )?motor| lubrificante)?)$/.test(n))
    return tipo==="eletrico"?"Óleo do motor e filtro não se aplicam a este veículo.":tipo?"Use o campo Óleo do motor e filtro de óleo para a troca conjunta.":n.includes("oleo")&&n.includes(" e filtro")?"":"Lance a troca como Óleo do motor e filtro de óleo.";
  const partes=n.split(/\s+e\s+|[+,;&/]/).filter(t=>/\b(?:oleo|filtros?|pneus?|alinhamento|balanceamento|pastilhas?|discos?|bateria|velas?|fluidos?|correias?|freios?|seguro|ipva|licenciamento|gasolina|combustivel)\b/.test(t));
  if(partes.length>1)return "Separe as despesas. Informe um item e adicione os demais individualmente.";
  if(tipo&&(/\bpneus?\b/.test(n)&&!/(?:rodizio|reparo|conserto|montagem|calibragem)/.test(n)||/^(?:(?:troca|compra) (?:de |do )?)?oleo(?: (?:do |de )?motor| lubrificante)?$/.test(n)))
    return "Use o campo Pneus para esta despesa.";
  if(tipo==="eletrico"&&/filtro (?:de |do )?(?:oleo|ar do motor)/.test(n))return "Confira a aplicação deste filtro ao veículo elétrico.";
  return "";
}
const todosOpcionais=()=>[...linhas("fixos"),...linhas("variaveis")];
function localizarComum(rows,s){
  return rows.find(r=>r.category===s.id)||rows.find(r=>!r.category&&
    ((s.id==="pedagio"&&r.referenceId)||[s.name,s.alias].filter(Boolean).some(n=>normalizarCusto(origemItem(r).name)===normalizarCusto(n))));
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
    },()=>el("previa").textContent=novo?"Confira as premissas antes de seguir.":"A competência é comum a todo o arquivo.",novo?"Veículo":"Aplicar",!novo);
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
      liga("manut","Provisão histórica",x.sources?.maintenance?.enabled,"Habilite só com hipótese adotada. Evite somar com uma reserva manual.")+
      campo("coberto","Manutenção já coberta (R$)",x.sources?.maintenance?.counted||"0","Reduz a provisão pelo valor já lançado.")+
      campo("motivo","Motivo da adoção",dados().maintenance.reason,"Ao ativar, justifique a hipótese de manutenção compartilhada pelo veículo.","text",true)),
    ()=>{
      const pacto=pactoInformado();
      const taxPercent=decimal("aliquota",el("tributo").checked);
      if(numero(taxPercent)>100) erro("aliquota","O percentual máximo é 100.");
      const extraordinary=decimal("extra",el("extraordinary").checked);
      const fixedTaxes=decimal("encargo",el("fixedTaxes").checked);
      const etanol=dados().veiculo?"0":decimal("contado",el("etanol").checked), manut=decimal("coberto",el("manut").checked);
      const motivo=el("motivo").value.trim();
      if(el("manut").checked&&!motivo) erro("motivo","Descreva a origem da provisão.");
      aplicarContexto(r=>{
        definirPacto(r,pacto);
        Object.assign(r,{titheEnabled:el("dizimo").checked,taxPercent,taxMode:el("tributo").checked?"on":"off",extraordinary,fixedTaxes});
        r.excludedGroups=Object.fromEntries(Object.keys(nomesGrupos).map(k=>[k,!el(k).checked]));
        r.sources={ethanol:{enabled:!!el("etanol")?.checked,counted:etanol},
          maintenance:{...r.sources?.maintenance,enabled:el("manut").checked,counted:manut}};
      });
      if(el("manut").checked) Object.assign(dados().maintenance,{adopted:true,reason:motivo});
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
      const car={...dados().veiculo,manutencaoNome:nomesPrototipo.get(dados().veiculo)};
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
