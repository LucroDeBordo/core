/* MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/jcempro/uber · FT-018 · _RCF/prototipo-responsivo.md */
"use strict";

// Dados de demonstração, em reais inteiros e litros. Os três perfis usam
// premissas independentes de preço. Não há leitura do arquivo de cálculo.
const perfis = ["Otimista", "Equilibrado", "Pessimista"];
const horas = [3, 6, 8];
const precos = [400, 400, 400];
const exemplos = [
  [[3020, 118, 291], [5460, 239, 413], [6580, 312, 544]],
  [[2560, 125, 311], [4820, 250, 486], [5940, 335, 630]],
  [[2110, 137, 351], [3950, 267, 512], [4830, 370, 690]]
];
const metas = [24315, 162100];
const rubricas = [
  ["Fuel", "Combustível"], ["ShieldCheck", "Custos fixos"],
  ["Wrench", "Manutenção"], ["HeartHandshake", "Dízimo"], ["HandCoins", "Outras despesas"]
];
const destinos = {resumo: "Resumo do mês", jornadas: "Comparar jornadas", custos: "Custos do mês", relatorio: "Relatório mensal"};
const moeda = new Intl.NumberFormat("pt-BR", {style: "currency", currency: "BRL"});
const percentual = new Intl.NumberFormat("pt-BR", {style: "percent", maximumFractionDigits: 1});
/** Busca um elemento obrigatório na estrutura estática. */
const el = id => document.getElementById(id);
/** Compõe só símbolos internos com identidade definida na demonstração. */
const icone = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
/** Formata o valor inteiro em centavos sem alterar a fonte. */
const dinheiro = valor => moeda.format(valor / 100);
/** Limita o fragmento a destinos conhecidos antes de montar a tela. */
const destino = () => Object.hasOwn(destinos, location.hash.slice(1)) ? location.hash.slice(1) : "resumo";

/** Projeta a amostra do perfil escolhido, usando centavos também na prévia. */
function amostra(indice, preco) {
  const perfil = el("perfil").selectedIndex;
  const [repasse, litros, manutencao] = exemplos[perfil][indice];
  const receita = repasse * 100;
  const valores = [litros * preco, 82500, manutencao * 100, receita / 10, 18500];
  const total = valores.reduce((soma, valor) => soma + valor, 0);
  const lucro = receita - total;
  return {indice, perfil: perfis[perfil], jornada: horas[indice] + " h/dia", preco, litros,
    receita, valores, total, lucro, margem: percentual.format(lucro / receita)};
}

/** Nomeia inclusive a igualdade para dispensar o uso de cores na leitura. */
function situacao(saldo) {
  if (saldo === 0) return "Na meta";
  return (saldo > 0 ? "Sobra " : "Falta ") + dinheiro(Math.abs(saldo));
}

/** Mantém os números essenciais à vista, reservando a ajuda para a definição. */
function destaque(d) {
  const saldo = d.lucro - metas[1];
  return `<section class="hero">
    <div class="scene">
      <div class="concept">Lucro líquido projetado
        <span class="hint">
          <button class="square" data-open="ajuda" aria-haspopup="dialog" aria-label="Entender o lucro líquido" aria-describedby="tip">${icone("CircleHelp")}</button>
          <span id="tip" role="tooltip">Repasse do mês menos custos e dízimo. Toque para ver a conta.</span>
        </span>
      </div>
      <strong class="profit">${dinheiro(d.lucro)}</strong>
      <p class="balance ${saldo < 0 ? "low" : ""}">${icone(saldo < 0 ? "CircleMinus" : "CircleCheck")}${saldo === 0 ? "Meta atingida" : dinheiro(Math.abs(saldo)) + (saldo < 0 ? " abaixo" : " acima") + " da meta"}</p>
      <p class="target">Meta de 100% do salário mínimo · ${dinheiro(metas[1])}</p>
    </div>
    <div class="stats">
      <div>${icone("TrendingUp")}Repasse<strong>${dinheiro(d.receita)}</strong></div>
      <div>${icone("TrendingDown")}Custos<strong>${dinheiro(d.total)}</strong></div>
      <div>${icone("Percent")}Margem<strong>${d.margem}</strong></div>
    </div>
  </section>`;
}

/** Reaproveita a matriz em duas larguras e indica a combinação selecionada. */
function comparacao(lista, indice, resumo) {
  return `<section class="card comparison">
    <div class="row"><h2>${resumo ? "Comparar jornadas" : "Objetivos mensais"}</h2>
      ${resumo ? '<a href="#jornadas">Ver detalhes ' + icone("ArrowRight") + '</a>' : ""}
    </div>
    <p>Lucro projetado em relação a cada meta do salário mínimo.</p>
    <div class="matrix labels"><span>Jornada</span><span>Lucro líquido</span><span>Meta de 15%</span><span>Meta de 100%</span></div>
    ${lista.map(d => `<button class="matrix" data-choice="${d.indice}" aria-pressed="${d.indice === indice}">
      <b>${icone(d.indice === indice ? "CircleCheck" : "Clock3")}${d.jornada}</b>
      <strong><small>Lucro líquido</small>${dinheiro(d.lucro)}</strong>
      ${metas.map((m,i) => `<span class="${d.lucro >= m ? "good" : "bad"}"><small>Meta de ${i ? 100 : 15}%</small>${situacao(d.lucro - m)}</span>`).join("")}
    </button>`).join("")}
    ${resumo ? "" : `<p>Selecione uma jornada para atualizar o relatório. Metas mensais de ${dinheiro(metas[0])} e ${dinheiro(metas[1])}. As projeções usam as mesmas despesas fixas e volumes de uso distintos.</p>`}
  </section>`;
}

/** Gera o anel proporcional com uma legenda textual independente da cor. */
function custos(d) {
  let inicio = 0;
  const arcos = d.valores.map((valor, i) => {
    const parte = 100 * valor / d.total;
    const arco = `<circle pathLength="100" cx="60" cy="60" r="52" stroke="var(--c${i})"
      stroke-dasharray="${parte} ${100-parte}" stroke-dashoffset="${-inicio}"/>`;
    inicio += parte;
    return arco;
  });
  return `<section class="card costs">
    <div class="row"><h2>Custos do mês</h2><a href="#custos">Detalhar ${icone("ArrowRight")}</a></div>
    <div class="ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">${arcos.join("")}</svg>
      <div>Total<strong>${dinheiro(d.total)}</strong></div>
    </div>
    ${rubricas.map(([,nome],i) => `<div class="item"><i style="background:var(--c${i})"></i>${nome}<b>${dinheiro(d.valores[i])}</b></div>`).join("")}
  </section>`;
}

/** Expõe a origem do combustível nos destinos que dependem desse preço. */
function veiculo(d) {
  return `<section class="card vehicle">
    <div class="row"><h2>${icone("CarFront")}Toyota Yaris</h2><button class="text" data-open="editor">${icone("Pencil")}Editar preço</button></div>
    <p>Etanol a ${dinheiro(d.preco)}/L · 6,8 km/L</p>
  </section>`;
}

/** Expande o detalhamento localmente sem sobrepor a consulta. */
function detalhes(d) {
  const origem = [`${d.litros} litros de etanol × ${dinheiro(d.preco)}/L. A mudança de preço vale para as três jornadas deste perfil.`,
    "Seguro de R$ 275,00 e financiamento de R$ 550,00, ambos mensais.",
    "Reserva mensal para revisões e desgaste, conforme a jornada do exemplo.",
    "10% do repasse projetado, antes dos custos.",
    "Lavagem de R$ 105,00 e plano de dados de R$ 80,00 por mês."];
  return `<section class="card details"><div class="row"><h2>Deduções mensais</h2><strong>${dinheiro(d.total)}</strong></div>
    ${rubricas.map(([id,nome],i) => `<details ${i===0 ? "open" : ""}>
      <summary>${icone(id)}${nome}<b>${dinheiro(d.valores[i])}</b>${icone("ChevronDown")}</summary>
      <p>${origem[i]}</p>
    </details>`).join("")}
  </section>`;
}

/** Produz a folha com os mesmos valores das seções, inclusive na impressão direta. */
function relatorio(d) {
  return `<div class="letterhead">${icone("Route")}Planejador <small>Exemplo fictício · Dezembro de 2026</small></div>
    <h2>Orçamento mensal</h2>
    <p>Pirassununga, SP · Perfil ${d.perfil.toLowerCase()} · ${d.jornada}</p>
    <div class="result">Lucro líquido projetado <strong>${dinheiro(d.lucro)}</strong></div>
    <p>Margem de ${d.margem} sobre o repasse projetado ao motorista.</p>
    <table><caption>Composição do resultado</caption>
      <thead><tr><th scope="col">Item</th><th scope="col">Valor mensal</th></tr></thead>
      <tbody><tr><th scope="row">Repasse projetado</th><td>${dinheiro(d.receita)}</td></tr>
        ${rubricas.map(([,nome],i) => `<tr><th scope="row">${nome}</th><td>${dinheiro(d.valores[i])}</td></tr>`).join("")}
        <tr><th scope="row">Total de deduções</th><td>${dinheiro(d.total)}</td></tr></tbody>
    </table>
    <table><caption>Objetivos de lucro líquido</caption>
      <thead><tr><th scope="col">Salário mínimo</th><th scope="col">Meta</th><th scope="col">Projeção</th></tr></thead>
      <tbody>${metas.map((m,i) => `<tr><th scope="row">${i ? 100 : 15}%</th><td>${dinheiro(m)}</td><td>${situacao(d.lucro - m)}</td></tr>`).join("")}</tbody>
    </table>
    <h3>Premissas da simulação</h3>
    <p>Toyota Yaris Sedan 1.5 · Etanol a ${dinheiro(d.preco)}/L · Consumo de 6,8 km/L · ${d.litros} L no mês.</p>
    <p>Dízimo de 10% do repasse. Outras despesas incluem lavagem e plano de dados.</p>
    <p class="note">Estudo de interface com dados fictícios. A projeção considera apenas as rubricas listadas. A cobertura integral dos custos não foi verificada.</p>`;
}

/** Atualiza todas as vistas a partir de uma única seleção já confirmada. */
function mostrar() {
  const atual = destino();
  const lista = horas.map((_,i) => amostra(i, precos[el("perfil").selectedIndex]));
  const d = lista[el("horas").selectedIndex];
  const painel = el("painel");
  document.querySelector("h1").textContent = destinos[atual];
  document.querySelectorAll("nav a").forEach(a => {
    if (a.hash === "#" + atual) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  painel.className = atual;
  if (atual === "resumo") {
    painel.innerHTML = destaque(d) + custos(d) + comparacao(lista, d.indice, true) + veiculo(d);
  } else if (atual === "jornadas") {
    painel.innerHTML = comparacao(lista, d.indice, false) + destaque(d) + veiculo(d);
  } else if (atual === "custos") {
    painel.innerHTML = detalhes(d) + veiculo(d);
  } else {
    painel.innerHTML = `<button class="primary" id="imprimir">${icone("Printer")}Imprimir ou salvar PDF</button>`;
  }
  el("folha").innerHTML = relatorio(d);
  el("folha").hidden = atual !== "relatorio";
  el("conta").textContent = `${dinheiro(d.receita)} − ${dinheiro(d.total)} = ${dinheiro(d.lucro)}.`;
  document.querySelector('[role="status"]').textContent =
    `${d.perfil}, ${d.jornada}. Lucro projetado de ${dinheiro(d.lucro)}.`;
}

/** Valida o preço sem arredondar casas extras nem converter vazio em zero. */
function prever() {
  const campo = el("preco");
  const texto = campo.value.trim();
  const centavos = /^\d{1,2}([,.]\d{1,2})?$/.test(texto)
    ? Math.round(Number(texto.replace(",", ".")) * 100) : 0;
  campo.setAttribute("aria-invalid", String(!centavos));
  el("efeito").textContent = centavos
    ? "Novo lucro mensal projetado de " + dinheiro(amostra(el("horas").selectedIndex, centavos).lucro) + "."
    : "Informe um preço positivo com até duas casas decimais.";
  return centavos;
}

el("preco").oninput = prever;
el("editor").querySelector("form").onsubmit = evento => {
  evento.preventDefault();
  const centavos = prever();
  if (!centavos) return el("preco").focus();
  precos[el("perfil").selectedIndex] = centavos;
  el("editor").close();
  const origem = document.activeElement;
  mostrar();
  // A seção foi recomposta. Se o disparador antigo saiu, focar seu equivalente.
  if (!origem.isConnected) document.querySelector('[data-open="editor"]').focus();
};

// Mantém o controle focado acima da navegação inferior no telefone.
document.addEventListener("focusin", ({target}) => {
  if (!target.closest("main") || target === el("conteudo")) return;
  const nav = document.querySelector("nav").getBoundingClientRect();
  if (nav.top > innerHeight / 2 && target.getBoundingClientRect().bottom > nav.top - 6)
    target.scrollIntoView({block:"center"});
});
el("tema").onchange = e => document.body.classList.toggle("dark", e.target.checked);
el("movimento").onchange = e => document.body.classList.toggle("quiet", e.target.checked);
el("perfil").onchange = el("horas").onchange = mostrar;
window.onhashchange = () => {
  mostrar();
  document.querySelector("h1").focus({preventScroll:true});
  window.scrollTo(0,0);
};

// Delegação preserva os controles estáticos e dispensa listeners por linha.
document.addEventListener("click", evento => {
  const alvo = evento.target.closest("button");
  if (!alvo) {
    if (evento.target.matches("dialog")) {
      const r = evento.target.getBoundingClientRect();
      if (evento.clientX < r.left || evento.clientX > r.right ||
          evento.clientY < r.top || evento.clientY > r.bottom) evento.target.close();
    }
    return;
  }
  if (alvo.matches(".close")) return alvo.closest("dialog").close();
  if (alvo.id === "imprimir") return window.print();
  if (alvo.hasAttribute("data-choice")) {
    el("horas").selectedIndex = Number(alvo.dataset.choice);
    mostrar();
    document.querySelector('[aria-pressed="true"]').focus();
  }
  const nome = alvo.dataset.open;
  if (!nome) return;
  if (nome === "editor") {
    const perfil = el("perfil").selectedIndex;
    el("escopo").textContent = "Ajuste para as três jornadas do perfil " + perfis[perfil].toLowerCase() + ".";
    el("preco").value = (precos[perfil]/100).toFixed(2).replace(".",",");
    prever();
  }
  if (nome === "ajuda") alvo.parentElement.classList.add("dismissed");
  el(nome).showModal();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") document.querySelector(".hint")?.classList.add("dismissed");
});
// O diálogo devolve foco ao botão. Não reabrir a dica nesse retorno.
el("ajuda").addEventListener("close", () => {
  document.querySelector(".hint")?.classList.add("dismissed");
});
for (const evento of ["pointerenter", "focusin"]) {
  document.addEventListener(evento, e => {
    if (e.target.matches?.(".hint, .hint button") && !document.querySelector("dialog[open]"))
      e.target.closest(".hint").classList.remove("dismissed");
  },true);
}
mostrar();
