/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";

/** Assistente local. Apenas o editor mensal pode aplicar dados ao orçamento. */
function abrirPremissas(novo) {
  const bases={lote:"Amostra de corridas",dia:"Um dia ou média diária",periodo:"Semana ou outro período",mes:"Mês completo"};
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
    dia:["Gauge","Tenho dados de um dia","Km e repasse do dia ou médias diárias.","dia","total","total"],
    periodo:["CalendarDays","Trabalhei alguns dias","Totais de uma semana ou de outro período.","periodo","total","total"],
    lote:["CarFront","Fiz poucas corridas","Totais de um lote e volume mensal previsto.","lote","total","total"],
    viagens:["Route","Conheço as médias","Corridas por dia, km e repasse por corrida.","dia","media","media"],
    combustivel:["Fuel","Sei quanto gastei","Estime os km com dinheiro ou litros.","dia","gasto","total"],
    horas:["Clock3","Conheço meu ritmo por hora","Horas conectadas e médias por hora.","dia","ritmo","ritmo"],
    mes:["Wallet","Tenho os totais do mês","Distância e repasse mensais.","mes","total","total"],
    historico:["ChartNoAxesCombined","Tenho vários registros","Agrupe seus dias por duração da jornada."],
    inicio:["MapPin","Ainda não rodei","Veja o que anotar ou simule uma hipótese.","dia","odometro","total"]
  };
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
    painel(novo?"Novo cálculo":"Premissas","Quais dados você tem em mãos?",passos(1)+liga("explicar","Quero ajuda com os termos",ajuda,"Você escolhe a fonte. O Lucro de Bordo pede só o que falta.")+
      `<div class="fontes">${atualizavel?acao("reusar",`<span>Partir do mês atual<small>${duracao(grade.hours[jornada()])} h/d · ${esc(atual().totalDistanceKm)} km · ${moeda(atual().revenue)}</small></span>${icone("ChevronRight")}`,"Repeat2","atalho"):""}${itens}</div>`+(novo?"":acao("direto","Revisar valores atuais","Pencil")));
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
    painel("Sua primeira jornada","Você ainda não precisa ter uma média.",passos(1)+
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
    const escala=r.obrigatorios.filter(k=>["dias","observados","previstas"].includes(k));
    const medidos=r.obrigatorios.filter(k=>!escala.includes(k));
    const aviso=["gasto","litros"].includes(estado.distancia)?
      "Use o consumo de trabalho, descontando combustível que sobrou no tanque. O gasto sozinho não informa o repasse.":
      "Inclua km vazios. Use o repasse após retenções da plataforma e antes dos seus custos.";
    const grupo=lista=>`<div class="par-fonte">${lista.map(entrada).join("")}</div>`;
    const sub=estado.hipotese?"Hipótese pessoal · sem histórico":novo?"Novo cálculo":resumoContexto();
    painel(titulo,sub,passos(2)+`<div class="premissas">${voltar()}${seletores}
      <div class="orientacao">${aviso}${ajuda?`<p>${estado.hipotese?"Hipótese · Seus palpites não comprovam renda.":orientacoes[estado.base]} Repasse é o que entra. Lucro é o que sobra depois das deduções.</p>`:""}</div>
      <h3>${r.unitario?"Por corrida":{lote:"Total das corridas observadas",dia:"Por dia",periodo:"Total do período",mes:"Total do mês"}[estado.base]}</h3>
      ${grupo(medidos)}
      ${escala.length?"<h3>Projeção mensal</h3>"+grupo(escala):""}
      ${r.opcionais.length?avancado("<p>Inclua contagens da mesma base para ver mais médias.</p>"+grupo(r.opcionais),"Mais indicadores · opcional"):""}
      <section id="estimativa"></section></div>`,()=>{
        const calculo=Motor.estimar(estado);
        const chave=Object.keys(calculo.erros)[0]||calculo.faltam[0];
        if(chave)erro("p-"+chave,campos[chave][0]+" · "+(calculo.erros[chave]||"Preencha para projetar o mês."));
        if(calculo.pronto)revisao(calculo);
      },prever,"Revisar");
    if(Object.values(estado.valores).some(Boolean))el("mudanca").hidden=false;
    if(el("p-dias")){anexarSemana(estado,"p-dias",mesDoPlano(novo));prever()}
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
    for(const input of editor.querySelectorAll('input[name^="p-"]'))estado.valores[input.name.slice(2)]=input.value.trim();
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
    editarDados(novo);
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
      const incluir=el("incluirEtanol");
      const grupo=incluir.closest(".toggle");
      const preco=el("novoPreco").closest(".campo"),consumo=el("novoConsumo").closest(".campo");
      preco.before(grupo);
      configurarNovo(grupo);
      incluir.checked=false;
      incluir.onchange=()=>{preco.hidden=consumo.hidden=!incluir.checked};
      incluir.onchange();
    }
  }
  escolher();
}
