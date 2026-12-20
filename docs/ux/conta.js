/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-032 · _RCF/identidade.md · demonstração isolada
 */
"use strict";
/** Máquina visual isolada. Nenhuma URL, cookie ou dado persistido autentica um visitante. */
(() => {
  const inicio=el("entrada"), menu=el("menu-conta"), entrar=el("identificar");
  const login=el("login"), aviso=el("aviso-essencial"), retorno=el("retorno-conta"), estados=el("estados-conta");
  const tema=el("tema-entrada");
  const falhas={
    cancelada:"Entrada cancelada. Nenhuma conta foi conectada.",
    bloqueada:"Janela bloqueada. Libere as janelas deste site e tente novamente.",
    rede:"Sem conexão. Tente entrar novamente quando a rede voltar."
  };
  // Os perfis são fictícios. Estes valores nunca autenticam alguém.
  const chave="estudo-ft030:etapa", pessoal="estudo-ft032:pessoal", revisao=4;
  const aceito="aviso-"+revisao, pendente="aguardando", prazo=30*86400000;
  const opcao=el("permanecer"), resumo=el("resumo-aviso").textContent;
  const restrito="O navegador bloqueou o armazenamento da sessão. Ao recarregar, talvez seja preciso entrar e aceitar de novo.";
  const soAba="Não foi possível manter a entrada após fechar o navegador. A sessão vale só nesta aba.";
  const duracaoPadrao=el("duracao-conta").textContent;
  let espera, emMemoria=false, registro=null, alarme;
  opcao.checked=false;

  const pessoa=el("pessoa");
  function identificar(id){
    pessoa.value=id==="rui"?"rui":"ana";
    const nome=pessoa.selectedOptions[0].textContent;
    el("nome-conta").textContent=nome;
    el("perfil-conta").setAttribute("aria-label",nome+", conta simulada, abrir menu");
    document.querySelector(".quem").textContent=nome.split(" ")[0];
    document.querySelectorAll(".monograma").forEach(n=>n.textContent=pessoa.value==="rui"?"RC":"AM");
    aviso.querySelector(".selo-demo").textContent=nome+" · Perfil fictício";
  }
  pessoa.onchange=()=>identificar(pessoa.value);
  function ler(){
    try{
      const value=JSON.parse(sessionStorage.getItem(chave)||"null");
      if(!["ana","rui"].includes(value?.perfil)||typeof value.estado!=="string")return null;
      identificar(value.perfil);
      return value.estado;
    }
    catch{return null}
  }
  function guardar(valor){
    try{
      if(valor)sessionStorage.setItem(chave,JSON.stringify({perfil:pessoa.value,estado:valor}));
      else sessionStorage.removeItem(chave);
      return true;
    }catch{return false}
  }
  function esquecer(){
    try{localStorage.removeItem(pessoal);return true}
    catch{return false}
  }
  function vigente(item){
    const agora=Date.now();
    return ['ana','rui'].includes(item?.perfil)&&Number.isSafeInteger(item?.desde)&&item.desde>0&&item.desde<=agora&&agora-item.desde<prazo
      &&Number.isSafeInteger(item.revisao)&&item.revisao>0;
  }
  function lerPessoal(){
    try{
      const bruto=localStorage.getItem(pessoal);
      if(!bruto)return null;
      const item=JSON.parse(bruto);
      if(vigente(item))return item;
    }catch{ /* Registro ilegível ou armazenamento indisponível. */ }
    esquecer();
    return null;
  }
  function limite(){
    return new Date(registro.desde+prazo).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});
  }
  function acompanhar(){
    clearTimeout(alarme);
    if(!registro)return;
    if(!vigente(registro))return encerrar();
    // Um único temporizador de 30 dias excede o limite dos navegadores.
    alarme=setTimeout(acompanhar,Math.min(86400000,registro.desde+prazo-Date.now()));
  }
  function mostrarModo(){
    emMemoria=false;
    el("modo-conta").textContent="Dispositivo pessoal";
    el("estado-sessao").textContent="Entrada e aceite mantidos neste navegador até "+limite()+".";
    el("acao-conta").textContent="Sair e esquecer";
    acompanhar();
  }
  function revisar(atualizado=false){
    const estado=atualizado?"aviso-"+(revisao-1):pendente;
    if(!registro)emMemoria=!guardar(opcao.checked?"pessoal:"+estado:estado);
    el("titulo-aviso").textContent=atualizado?"O aviso mudou":"Sua privacidade";
    el("resumo-aviso").textContent=atualizado
      ?"Sua sessão continua ativa. Revise como a entrada e o aceite ficam salvos para continuar."
      :resumo;
    el("tipo-acesso").textContent=opcao.checked?"Dispositivo pessoal":"Sessão nesta aba";
    el("duracao-conta").textContent=registro?"Seu acesso continua válido até "+limite()+". O novo aceite mantém esse prazo."
      :opcao.checked?"Ao aceitar, você continuará conectado neste navegador por até 30 dias. Para encerrar antes, use Sair e esquecer."
      :emMemoria?restrito:duracaoPadrao;
    etapa(true);
  }
  function liberar(alerta=""){
    if(registro)mostrarModo();
    Motor.escopo("estudo-ft035-"+pessoa.value);
    iniciarPlanejador();
    abrirAcervo(pessoa.value);
    document.body.classList.remove("bloqueado");
    if(inicio.open)inicio.close();
    el("conteudo").focus({preventScroll:true});
    if(alerta){
      el("estado-sessao").textContent=alerta;
      avisar(alerta);
    }
  }
  function retomar(){
    registro=lerPessoal();
    if(registro){
      identificar(registro.perfil);
      guardar(null);
      opcao.checked=true;
      if(registro.revisao===revisao)return liberar();
      acompanhar();
      return revisar(true);
    }
    const valor=ler();
    if(valor===aceito)return liberar();
    opcao.checked=valor?.startsWith("pessoal:")??false;
    const etapaSalva=opcao.checked?valor.slice(8):valor;
    if(etapaSalva===pendente)return revisar();
    if(/^aviso-[1-9]\d*$/.test(etapaSalva))return revisar(true);
    if(valor!==null)guardar(null);
    opcao.checked=false;
    etapa(false);
  }
  /** Cancela também uma tentativa em curso. */
  function informar(texto){
    clearTimeout(espera);
    opcao.disabled=false;
    entrar.disabled=false;
    entrar.removeAttribute("aria-busy");
    retorno.hidden=!texto;
    retorno.textContent=texto;
    estados.open=false;
  }
  /** As duas etapas usam o mesmo diálogo para manter o restante da página inerte. */
  function etapa(revisar,texto=""){
    informar(texto);
    login.hidden=revisar;
    aviso.hidden=!revisar;
    const titulo=revisar?"titulo-aviso":"titulo-entrada";
    inicio.setAttribute("aria-labelledby",titulo);
    if(!inicio.open)inicio.showModal();
    el(titulo).focus({preventScroll:true});
    inicio.scrollTop=0;
  }
  tema.onclick=()=>{
    const ativo=document.body.classList.toggle("dark");
    tema.setAttribute("aria-pressed",String(ativo));
  };
  inicio.oncancel=event=>event.preventDefault();
  inicio.onclose=()=>{
    if(!doc&&el("falha-saida").hidden)etapa(false);
  };
  document.addEventListener("keydown",event=>{
    if(event.key!=="Escape"||!inicio.open||el("about-screen")?.open)return;
    event.preventDefault();
    if(entrar.disabled)informar(falhas.cancelada);
    else if(!aviso.hidden)recusar();
  });
  function recusar(){
    if(registro)return encerrar();
    guardar(null);
    opcao.checked=false;
    etapa(false,"Você saiu sem aceitar. Para usar o planejador, entre e aceite o aviso.");
  }
  el("recusar-aviso").onclick=recusar;
  el("aceitar-aviso").onclick=()=>{
    if(!inicio.open||aviso.hidden)return;
    if(opcao.checked){
      if(registro&&!vigente(registro))return encerrar();
      const escolha={perfil:pessoa.value,desde:registro?.desde??Date.now(),revisao};
      try{
        localStorage.setItem(pessoal,JSON.stringify(escolha));
        registro=escolha;
      }catch{
        if(registro)return encerrar();
      }
      if(registro){
        guardar(null);
        return liberar();
      }
    }
    emMemoria=!guardar(aceito);
    liberar(emMemoria?restrito:opcao.checked?soAba:"");
  };
  entrar.onclick=()=>{
    informar("Simulando a identificação…");
    opcao.disabled=true;
    entrar.disabled=true;
    entrar.setAttribute("aria-busy","true");
    espera=setTimeout(()=>revisar(),650);
  };
  for(const botao of estados.querySelectorAll("button")){
    botao.onclick=()=>{
      if(botao.dataset.estado==="revisao")return revisar(true);
      informar(falhas[botao.dataset.estado]);
      entrar.focus();
    };
  }
  /** Se a limpeza falhar, bloquear até uma nova tentativa. */
  function encerrar(){
    clearTimeout(alarme);
    document.body.classList.add("bloqueado");
    if(inicio.open)inicio.close();
    el("falha-saida").hidden=false;
    const limpo=registro?esquecer():guardar(null);
    if(!limpo&&(registro||!emMemoria)){
      el("repetir-saida").focus();
      return;
    }
    location.reload();
  }
  el("repetir-saida").onclick=encerrar;
  el("acao-conta").onclick=()=>{
    menu.hidePopover();
    const avisoSaida=registro?"O acesso terminará nas abas deste perfil do navegador. Salve seus rascunhos antes de sair.":"Alterações ainda não aplicadas serão descartadas.";
    mensagem(registro?"Sair e esquecer este dispositivo?":"Sair da conta?",avisoSaida+" Os cálculos já salvos serão mantidos.",registro?"Sair e esquecer":"Sair da conta",encerrar);
  };
  /** As abas da prévia compartilham o mesmo perfil fictício no modo pessoal. */
  function atualizar(){
    if(!el("falha-saida").hidden)return;
    const item=lerPessoal();
    if(registro&&(!item||item.perfil!==registro.perfil||item.desde!==registro.desde||item.revisao!==registro.revisao)){
      document.body.classList.add("bloqueado");
      location.reload();
      return;
    }
    if(!registro&&item){
      guardar(null);
      if(!doc||item.perfil!==pessoa.value||item.revisao!==revisao)return location.reload();
      registro=item;
      mostrarModo();
    }
    if(doc)document.body.classList.remove("bloqueado");
  }
  window.addEventListener("storage",event=>{
    if(event.key===pessoal||event.key===null)atualizar();
  });
  document.addEventListener("visibilitychange",()=>{
    if(!document.hidden)atualizar();
  });
  window.addEventListener("pagehide",event=>{
    if(event.persisted)document.body.classList.add("bloqueado");
  });
  window.addEventListener("pageshow",event=>{
    if(!event.persisted)return;
    if(!registro&&ler()!==aceito)return location.reload();
    atualizar();
  });
  retomar();
})();
