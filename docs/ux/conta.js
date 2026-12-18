/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-030 · _RCF/identidade.md · demonstração isolada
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
  // Apenas posição da prévia de perfil único. A aplicação futura depende do SDK.
  const chave="estudo-ft030:etapa", revisao=2;
  const aceito="aviso-"+revisao, pendente="aguardando";
  const resumo=el("resumo-aviso").textContent;
  const restrito="O navegador bloqueou o armazenamento da sessão. Ao recarregar, talvez seja preciso entrar e aceitar de novo.";
  let espera, emMemoria=false;
  const duracaoPadrao=el("duracao-conta").textContent;

  /** Um registro único evita combinar o aceite anterior com uma nova entrada. */
  function ler(){
    try{return sessionStorage.getItem(chave)}
    catch{return null}
  }
  function guardar(valor){
    try{
      sessionStorage.removeItem(chave);
      if(valor)sessionStorage.setItem(chave,valor);
      return true;
    }catch{return false}
  }
  function revisar(atualizado=false){
    emMemoria=!guardar(atualizado?"aviso-"+(revisao-1):pendente);
    el("titulo-aviso").textContent=atualizado?"O aviso mudou":"Sua privacidade";
    el("resumo-aviso").textContent=atualizado
      ?"Sua sessão continua ativa. Revise como a entrada e o aceite ficam salvos nesta aba para continuar."
      :resumo;
    el("duracao-conta").textContent=emMemoria?restrito:duracaoPadrao;
    etapa(true);
  }
  function liberar(){
    iniciarPlanejador();
    document.body.classList.remove("bloqueado");
    if(inicio.open)inicio.close();
    el("conteudo").focus({preventScroll:true});
    if(emMemoria){
      el("estado-sessao").textContent=restrito;
      avisar(restrito);
    }
  }
  function retomar(){
    const valor=ler();
    if(valor===aceito)return liberar();
    if(valor===pendente)return revisar();
    if(/^aviso-[1-9]\d*$/.test(valor))return revisar(true);
    if(valor!==null)guardar(null);
    etapa(false);
  }
  /** Cancela também uma tentativa em curso. */
  function informar(texto){
    clearTimeout(espera);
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
    if(!doc)etapa(false);
  };
  document.addEventListener("keydown",event=>{
    if(event.key!=="Escape"||!inicio.open||el("about-screen")?.open)return;
    event.preventDefault();
    if(entrar.disabled)informar(falhas.cancelada);
    else if(!aviso.hidden)recusar();
  });
  function recusar(){
    guardar(null);
    etapa(false,"Você saiu sem aceitar. Para usar o planejador, entre e aceite o aviso.");
  }
  el("recusar-aviso").onclick=recusar;
  el("aceitar-aviso").onclick=()=>{
    if(!inicio.open||aviso.hidden)return;
    emMemoria=!guardar(aceito);
    liberar();
  };
  entrar.onclick=()=>{
    informar("Simulando a identificação…");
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
  /** Se um registro salvo não puder ser removido, não o reabra pela recarga. */
  function encerrar(){
    document.body.classList.add("bloqueado");
    const limpo=guardar(null);
    if(!limpo&&!emMemoria){
      el("falha-saida").hidden=false;
      el("repetir-saida").focus();
      return;
    }
    location.reload();
  }
  el("repetir-saida").onclick=encerrar;
  el("acao-conta").onclick=()=>{
    menu.hidePopover();
    mensagem("Sair da conta?","O rascunho aberto será descartado. Salve o JSON antes de sair. Os cálculos já salvos neste navegador continuarão acessíveis neste dispositivo.","Sair e descartar",encerrar);
  };
  // O histórico pode devolver uma página anterior à saída da conta.
  window.addEventListener("pagehide",event=>{
    if(event.persisted)document.body.classList.add("bloqueado");
  });
  window.addEventListener("pageshow",event=>{
    if(!event.persisted)return;
    if(!el("falha-saida").hidden)return;
    if(doc&&ler()===aceito)document.body.classList.remove("bloqueado");
    else location.reload();
  });
  retomar();
})();
