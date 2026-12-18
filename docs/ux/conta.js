/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-026 · _RCF/identidade.md · demonstração isolada
 */
"use strict";
/** Máquina visual isolada. Nenhuma URL, cookie ou dado persistido autentica um visitante. */
(() => {
  const inicio=el("entrada"), conta=el("perfil-conta"), menu=el("menu-conta"), entrar=el("identificar");
  const local=el("visitante"), retorno=el("retorno-conta"), estados=el("estados-conta");
  const tema=el("tema-entrada");
  const falhas={
    cancelada:"Entrada cancelada. Nenhuma conta foi conectada.",
    bloqueada:"Janela bloqueada. Libere as janelas deste site e tente novamente.",
    rede:"Sem conexão. Continue sem conta ou tente novamente quando a rede voltar."
  };
  let espera, identificada=false;
  /** Mantém a opção local disponível se a simulação for cancelada. */
  function informar(texto){
    clearTimeout(espera);
    entrar.disabled=false;
    entrar.removeAttribute("aria-busy");
    retorno.hidden=!texto;
    retorno.textContent=texto;
    estados.open=false;
  }
  /** Atualiza nome, origem e ação sem projetar esses dados no documento do cálculo. */
  function continuar(comPerfil){
    informar("");
    identificada=comPerfil;
    const nome=comPerfil?"Ana Martins":"Sem conta";
    conta.querySelector(".quem").textContent=comPerfil?"Ana":"Sem conta";
    conta.setAttribute("aria-label",comPerfil?"Ana Martins, conta simulada, abrir menu":"Sem conta, abrir menu");
    const avatar=conta.querySelector(".monograma");
    if(comPerfil)avatar.textContent="AM";
    else avatar.innerHTML=icone("ShieldCheck");
    menu.querySelector(".monograma").replaceChildren(...Array.from(avatar.childNodes,n=>n.cloneNode(true)));
    el("nome-conta").textContent=nome;
    el("origem-conta").textContent=comPerfil?"Google · Perfil fictício":"Modo local";
    el("situacao-conta").textContent=comPerfil?"A identificação vale só nesta prévia. Os arquivos salvos no navegador continuam locais, sem sincronização.":"Você está usando o planejador neste dispositivo. Simule a entrada sem perder o rascunho.";
    el("acao-conta").textContent=comPerfil?"Sair da conta":"Experimentar com conta";
    inicio.close();
    if(comPerfil)conta.focus({preventScroll:true});
    else el("conteudo").focus({preventScroll:true});
  }
  /** Tela inicial ou retorno pelo menu. A aparência segue a escolha da página. */
  function abrir(){
    informar("");
    tema.setAttribute("aria-pressed",String(document.body.classList.contains("dark")));
    inicio.showModal();
    inicio.scrollTop=0;
  }
  tema.onclick=()=>{
    const ativo=document.body.classList.toggle("dark");
    tema.setAttribute("aria-pressed",String(ativo));
  };
  inicio.oncancel=event=>{
    event.preventDefault();
    if(entrar.disabled)informar(falhas.cancelada);
    else continuar(false);
  };
  local.onclick=()=>continuar(false);
  entrar.onclick=()=>{
    informar("Simulando a identificação…");
    entrar.disabled=true;
    entrar.setAttribute("aria-busy","true");
    espera=setTimeout(()=>continuar(true),650);
  };
  for(const botao of estados.querySelectorAll("button")){
    botao.onclick=()=>{
      informar(falhas[botao.dataset.estado]);
      entrar.focus();
    };
  }
  el("acao-conta").onclick=()=>{
    menu.hidePopover();
    if(!identificada)return abrir();
    mensagem("Sair da conta?","O rascunho aberto será descartado. Salve o JSON antes de sair. Os cálculos já salvos neste navegador continuarão acessíveis neste dispositivo.","Sair e descartar",()=>location.reload());
  };
  abrir();
})();
