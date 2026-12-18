/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-028 · _RCF/identidade.md · demonstração isolada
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
  let espera;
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
    etapa(false,"Você saiu sem aceitar. Para usar o planejador, entre e aceite o aviso.");
  }
  el("recusar-aviso").onclick=recusar;
  el("aceitar-aviso").onclick=()=>{
    if(!inicio.open||aviso.hidden)return;
    iniciarPlanejador();
    document.body.classList.remove("bloqueado");
    inicio.close();
    el("conteudo").focus({preventScroll:true});
  };
  entrar.onclick=()=>{
    informar("Simulando a identificação…");
    entrar.disabled=true;
    entrar.setAttribute("aria-busy","true");
    espera=setTimeout(()=>etapa(true),650);
  };
  for(const botao of estados.querySelectorAll("button")){
    botao.onclick=()=>{
      informar(falhas[botao.dataset.estado]);
      entrar.focus();
    };
  }
  el("acao-conta").onclick=()=>{
    menu.hidePopover();
    mensagem("Sair da conta?","O rascunho aberto será descartado. Salve o JSON antes de sair. Os cálculos já salvos neste navegador continuarão acessíveis neste dispositivo.","Sair e descartar",()=>location.reload());
  };
  etapa(false);
})();
