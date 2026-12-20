/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-035 · _RCF/evolucao.md
 */
"use strict";
/** Dois perfis fictícios. O acervo desta experiência não integra o build do aplicativo. */
function abrirAcervo(perfilAtivo){
  const base="estudo-ft035:"+perfilAtivo+":";
  const draft=base+"atual",prefix=base+"livro:";
  const box=el("biblioteca"),status=el("estado-acervo");
  let last=null, paused=false, name="", activeId=doc.calculationId;
  const nameslot=el("nome-atual");
  const allowed=s=>typeof s==="string"&&s===s.trim()&&s.length>0&&s.length<=64&&
    !/[\\/:*?"<>|\x00-\x1f]/.test(s)&&!/[. ]$/.test(s)&&! /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(s);
  const date=s=>new Date(s).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});
  const label=()=>name||"Cálculo "+doc.calculationId.slice(0,8);
  const notify=text=>{nameslot.textContent=label();nameslot.setAttribute("aria-label","Abrir biblioteca · "+label());status.textContent=text};
  const warn="Não foi possível gravar neste navegador. Baixe o JSON para preservar as alterações.";
  /** Valida vínculo, versão, nome, dados e identidade antes de exibir até mesmo a prévia. */
  function read(text){
    const record=JSON.parse(text);
    if(!record||record.v!==1||record.owner!==perfilAtivo||!allowed(record.name)||typeof record.data!=="string")throw Error();
    const parsed=Motor.readCalculationFile(record.data);
    if(parsed.status!=="preview"||parsed.header.calculationId!==record.id)throw Error();
    return {...record,parsed};
  }
  function packed(title){
    const file=serializar();
    if(file.status!=="ready")throw new TypeError(file.reason);
    return JSON.stringify({v:1,owner:perfilAtivo,name:title,id:doc.calculationId,data:file.text});
  }
  /** Nunca sobrescreve uma gravação de outra aba. O arquivo continua disponível em caso de cota. */
  function persist(){
    if(activeId!==doc.calculationId){activeId=doc.calculationId;name=""}
    if(paused)return notify("Retomada pausada. Baixe o JSON ou revise o rascunho na biblioteca.");
    try{
      if(localStorage.getItem(draft)!==last){
        paused=true;return notify("Outra aba alterou o rascunho. Baixe o JSON antes de reabrir.");
      }
      const raw=packed(label());
      localStorage.setItem(draft,raw);
      if(localStorage.getItem(draft)!==raw)throw Error();
      last=raw;
      notify("Rascunho guardado neste perfil · "+date(Date.now()));
    }catch(e){notify(e instanceof TypeError && e.message?e.message:warn)}
  }
  /** As alterações já aplicadas e a combinação selecionada compõem o rascunho. */
  function restore(record,opening){
    const {header,inputs}=record.parsed;
    name=record.name;activeId=header.calculationId;
    doc={calculationId:activeId,competence:header.competence,inputs};
    carregarGrade();
    el("perfil").selectedIndex=Math.max(0,Motor.cenarios.findIndex(s=>s.id===inputs.dashboardScenarioId));
    origem=opening?"Biblioteca":"Retomado";
    pendente=true;
    mostrar();
    if(opening){persist();location.hash="resumo"}
    else notify("Retomado · "+date(header.exportedAt)+" · Recalcule para imprimir.");
  }
  function list(){
    return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).sort();
  }
  /** Fluxos de arquivo e biblioteca têm escolhas, confirmação e destino próprios. */
  function page(title,body){
    box.innerHTML='<div class="row"><h2 id="acervo-titulo">'+title+'</h2>'+fechar()+'</div>'+body+
      '<p id="erro-acervo" role="status"></p>';
    if(!box.open)box.showModal();
    box.scrollTop=0;
    box.querySelector("input")?.focus();
  }
  function error(message){el("erro-acervo").textContent=message}
  function choose(download){
    page(download?"Baixar arquivo JSON":"Salvar na biblioteca",
      '<p>'+(download?"O arquivo ficará na pasta de downloads.":"Uma cópia ficará neste perfil do navegador, separada do rascunho.")+
      '</p><form><label>Nome do cálculo<input id="titulo-calculo" required maxlength="64" value="'+esc(label())+'"></label>'+
      '<small id="destino-calculo"></small><button class="primary">'+(download?"Baixar JSON":"Salvar cópia")+'</button></form>');
    const field=el("titulo-calculo");
    field.oninput=()=>el("destino-calculo").textContent=download?field.value.trim().replace(/\.json$/i,"")+".json":"Identificador · "+doc.calculationId.slice(0,8);
    field.oninput();field.select();
    box.querySelector("form").onsubmit=e=>{
      e.preventDefault();
      const title=field.value.trim().replace(/\.json$/i,"").trim();
      if(!allowed(title))return error("Use de 1 a 64 caracteres, sem barras, caracteres reservados ou ponto final.");
      if(download){
        const file=serializar();
        if(file.status!=="ready")return error(file.reason);
        const link=document.createElement("a");
        link.href=URL.createObjectURL(new Blob([file.text],{type:"application/json"}));
        link.download=title+".json";box.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        box.close();name=title;persist();avisar("Download solicitado · "+link.download);return;
      }
      try{
        const key=prefix+encodeURIComponent(title.toLocaleLowerCase("pt-BR"));
        const before=localStorage.getItem(key);
        if(!before&&list().length>=20)return error("Limite de 20 cálculos. Baixe uma cópia antes de excluir um item.");
        if(before!==null&&!confirm("Substituir a cópia de mesmo nome?"))return;
        const text=packed(title);
        if(localStorage.getItem(key)!==before)return error("A cópia mudou em outra aba. Abra novamente a biblioteca.");
        localStorage.setItem(key,text);
        if(localStorage.getItem(key)!==text)throw Error();
        name=title;box.close();persist();avisar("Cópia salva na biblioteca.");
      }catch{error(warn)}
    };
  }
  function browse(){
    page("Minha biblioteca",'<p id="total-livros"></p><div id="livros"></div>'+acao("guardar-copia","Salvar na biblioteca","Plus","secondary"));
    try{
      const keys=list();
      el("total-livros").textContent=keys.length+" de 20 cópias · "+el("nome-conta").textContent;
      if(!keys.length)el("livros").textContent="Nenhuma cópia nomeada. O rascunho automático fica separado.";
      if(paused)keys.unshift(draft);
      for(const key of keys){
        const saved=localStorage.getItem(key);
        let record;
        try{
          const item=read(saved);
          if(key===draft||key===prefix+encodeURIComponent(item.name.toLocaleLowerCase("pt-BR")))record=item;
        }catch{ /* Preservar o item inválido para remoção explícita. */ }
        const row=document.createElement("div");row.className="livro";
        const open=document.createElement("button");
        open.disabled=!record;
        open.textContent=record?record.name:"Registro inválido";
        const detail=document.createElement("small");
        detail.textContent=record?date(record.parsed.header.exportedAt)+" · "+record.id.slice(0,8):"Restaure a partir de um arquivo JSON.";
        open.append(detail);
        open.onclick=()=>{
          if(!confirm("Abrir esta cópia e substituir o rascunho atual?"))return;
          if(localStorage.getItem(key)!==saved)return browse();
          if(key===draft){last=saved;paused=false}
          box.close();restore(record,true);
        };
        const remove=document.createElement("button");
        remove.innerHTML=icone("Trash2");remove.setAttribute("aria-label","Excluir "+open.textContent);
        remove.onclick=()=>{
          if(!confirm("Excluir esta cópia local? Esta ação não pode ser desfeita."))return;
          if(localStorage.getItem(key)===saved){
            localStorage.removeItem(key);
            if(key===draft){paused=false;last=null;persist()}
          }
          browse();
        };
        row.append(open,remove);el("livros").append(row);
      }
    }catch{error(warn)}
  }
  document.addEventListener("click",e=>{
    const action=e.target.closest("button")?.dataset.act;
    if(!["abrir","salvar","arquivo-json","baixar-copia","guardar-copia","abrir-livro"].includes(action))return;
    e.stopImmediatePropagation();
    if(action==="abrir"||action==="salvar"){
      const save=action==="salvar";
      page(save?"Salvar cálculo":"Abrir cálculo",'<p>Escolha onde '+(save?"guardar a cópia.":"buscar o cálculo.")+'</p>'+
        acao(save?"baixar-copia":"arquivo-json",save?"Baixar arquivo JSON":"Abrir arquivo JSON",save?"Download":"FolderOpen","secondary")+
        acao(save?"guardar-copia":"abrir-livro",save?"Salvar na biblioteca":"Abrir da biblioteca","FolderOpen","primary"));
    }else if(action==="arquivo-json"){box.close();el("arquivo").click()}
    else if(action==="abrir-livro")browse();
    else choose(action==="baixar-copia");
  },true);
  window.addEventListener("storage",event=>{
    if(event.key===draft||event.key===null){paused=true;notify("O rascunho mudou em outra aba. Revise a biblioteca.")}
  });
  const change=mudou;
  mudou=()=>{change();persist()};
  const selecionarContexto=selecionar;
  selecionar=()=>{selecionarContexto();persist()};
  for(const id of ["perfil","horas","objetivo"])el(id).onchange=selecionar;
  try{
    last=localStorage.getItem(draft);
    if(last!==null)restore(read(last),false);
    else notify("Rascunho salvo ao aplicar alterações.");
  }catch{paused=true;notify("Rascunho indisponível. Revise a biblioteca ou abra um JSON.")}
}
