/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-041 · _RCF/jornadas.md
 */
"use strict";

/** Rótulos sobre a origem acompanham a seleção, inclusive após ler um arquivo. */
function origemDaJornada(j){
  const texto=dados().projectionsByContext[contexto(j)]?.assumption||"";
  if(!texto)return "";
  const nome=texto.startsWith("Exemplo fictício")?"Exemplo":
    texto.startsWith("Hipótese")?"Hipótese":
    texto.includes("Ritmo constante")?"Por hora":texto.includes("Mesma duração")?"Histórico":"Informada";
  return `<span class="tipo-origem">${nome}</span>`;
}

/** Em telas estreitas mover o cartão real para antes dos comandos, sem duplicar controles. */
const estreito=matchMedia("screen and (max-width: 48rem)");
function posicionarResumo(){
  const painel=el("painel"),slot=el("resultado-curto");
  const cartao=painel.querySelector(".hero,.missing")||slot.firstElementChild;
  if(!cartao||!painel.classList.contains("resumo"))return;
  if(estreito.matches)slot.append(cartao);
  else if(slot.contains(cartao))painel.prepend(cartao);
}
estreito.addEventListener("change",posicionarResumo);

function orientarResumo(rota,ok){
  el("resultado-curto").replaceChildren();
  const texto=atual()?.assumption||"";
  el("localReferencia").hidden=!texto.startsWith("Exemplo fictício");
  if(rota==="resumo")posicionarResumo();
  const ajuda=el("conteudo").querySelector(".missing");
  if(ajuda&&!ok&&!atual()?.revenue)ajuda.insertAdjacentHTML("beforeend",acao("premissas","Informar premissas","Calculator"));
  if(rota==="jornadas"||rota==="resumo"){
    const lista=el("painel").querySelector(".comparison");
    const dica=texto.startsWith("Exemplo fictício")?"Os valores são fictícios. Comece com os km e o repasse de um dia.":
      "Só os horários escolhidos recebem a estimativa. Refaça a projeção após mudar suas premissas.";
    const anteriores=grade.hours.filter((hora,j)=>{
      const memo=dados().projectionsByContext[contexto(j)]?.assumption||"";
      const anterior=memo.match(/× (\d+(?:,\d+)?) h\/d ÷/);
      return anterior&&numero(anterior[1])!==hora.value;
    });
    if(anteriores.length)lista.insertAdjacentHTML("afterbegin",`<p class="nota">Horas alteradas em ${anteriores.map(duracao).join(", ")} h/d. Os totais foram mantidos. Revise as premissas dessas jornadas.</p>`);
    lista.insertAdjacentHTML("beforeend",`<div class="comparar-cta"><p>${dica}</p>${acao("premissas","Projetar jornadas","Clock3","secondary")}</div>`);
    if(rota==="jornadas"&&atual()?.revenue)lista.querySelector(".row").insertAdjacentHTML("afterend",
      '<div class="linha-semana">'+acao("semana","Semana de trabalho","CalendarDays","secondary")+
      '<span>'+esc(atual().week?textoSemana(atual().week,grade.hours[jornada()].value):"Escolha os dias que pretende trabalhar.")+'</span></div>');
    if(rota==="jornadas"&&ok)lista.querySelector(".comparar-cta button").insertAdjacentHTML("beforebegin",
      acao("contribuir","Dízimo e oferta","SlidersHorizontal","secondary"));
    if(ok&&atual()?.excludedGroups?.fixed&&atual()?.excludedGroups?.usage){
      const aviso=document.createElement("p");
      aviso.className="nota aviso-custos";
      aviso.innerHTML='Fixos e variáveis estão fora do lucro. '+acao("opcoes","Revisar grupos","Settings2","text");
      document.querySelector(".hero").append(aviso);
    }
  }
}

/** Descreve o alcance das sete ferramentas sem duplicar os respectivos formulários. */
let observador;
function orientarFerramenta(host){
  const orientacoes=[
    "Quanto fica disponível depois de separar as reservas? Simule antes de aplicar.",
    "Revise primeiro o perfil e a jornada. Os custos do perfil afetam mais de um horário.",
    "Inclua o caminho até o passageiro e o retorno. Compare o repasse com o tempo total.",
    "Quantas corridas cabem na jornada? Considere também a espera entre ofertas.",
    "Compare o custo por km no mesmo tipo de percurso.",
    "Use despesas de manutenção já conhecidas e confira o que já foi reservado.",
    "Este cadastro é separado da biblioteca do resumo. Para baixar ou nomear uma cópia, volte e escolha Salvar."
  ];
  const nav=host.querySelector(".dock nav"),antes=host.querySelector(".surface");
  if(!nav||!antes)return;
  const guia=document.createElement("div");
  guia.className="contexto-ferramenta";
  antes.before(guia);
  const atualizar=()=>{
    const botoes=Array.from(nav.querySelectorAll("button"));
    const atual=botoes.findIndex(b=>b.getAttribute("aria-pressed")==="true");
    guia.textContent=orientacoes[atual]||"";
  };
  observador?.disconnect();
  observador=new MutationObserver(atualizar);
  observador.observe(nav,{subtree:true,attributes:true,attributeFilter:["aria-pressed"]});
  atualizar();
}
function retomarFerramenta(aba){
  observador?.disconnect();
  el("oficina").querySelector(".contexto-ferramenta")?.remove();
  const origem=document.querySelector(`.quick-tools [data-act="${aba}"]`);
  const botao=origem?.getClientRects().length?origem:document.querySelector('header [data-act="config"]');
  botao.focus();
}
