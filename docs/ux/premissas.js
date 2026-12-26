/*! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · FT-022 · _RCF/cenarios.md · oficina.tsx · LICENCAS.md */
"use strict";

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
