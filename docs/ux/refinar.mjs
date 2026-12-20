/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/jcempro/uber · FT-041 · _RCF/jornadas.md
 */
/** Pontos de adaptação locais. Falhar na geração se a origem comum mudar. */
export function refinar(nome,corpo){
  const usar=(antes,depois)=>{
    if(corpo.split(antes).length!==2)throw Error("Revise a adaptação "+antes)
    corpo=corpo.replace(antes,()=>depois)
  }
  if(nome==="interacoes"){
    // Não criar cenários ou depender da grade anterior ao preencher um novo orçamento.
    usar('function amostra() {','function amostra(soCustos=false) {')
    usar('x.offer.contextId=contexto(1,1,1);','if(!soCustos)x.offer.contextId=contexto(1,1,1);')
    usar('valores[p].forEach','if(soCustos)return;\n    valores[p].forEach')
    usar('"Dízimo","Extraordinárias"', '"Dízimo (10%)","Extraordinárias"')
    usar('"Manutenção vinculada","Retorno"]', '"Manutenção vinculada","Retorno","Oferta / pacto"]')
    usar('!sem.returns];', '!sem.returns,!!x.pledge];')
    usar('let resultados;', 'let resultados,perfilCalculado;')
    usar('function matriz(fonte=doc) {', 'function matriz(fonte=doc) {\n  const lote=new Map();')
    usar('Motor.projetar(fonte,perfil(),contexto(j,o))','Motor.projetar(fonte,perfil(),contexto(j,o),lote)')
    usar('function mostrar() {','function mostrar() {\n  if(!pendente)perfilCalculado=perfil();')
    usar('<h3>Premissas da simulação</h3><p>', '<h3>Premissas da simulação</h3>${x.week?"<p>"+textoSemana(x.week,grade.hours[jornada()].value)+" · Projeção baseada em "+x.week.basis.count+" dias.</p>":""}<p>')
    usar('Objetivos mensais','Lucro líquido por jornada')
    usar('nome:nomes[i],valor', 'nome:i===9&&x.pledge?nomes[i]+(x.pledge.mode==="amount"?" (fixa)":" ("+esc(x.pledge.value)+"%)"):nomes[i],valor')
    usar('<span class="goal-list">', '${resumo?"":resumoDeducoes(par[objetivo()],j)}<span class="goal-list">')
    usar('Repasse do mês menos custos e dízimo.','Repasse menos os custos e as deduções incluídas.')
    usar('Lucro para ${Motor.label(grade.goals[objetivo()].value)} e saldo por meta.', 'O valor em destaque é o lucro do mês. Veja abaixo quanto falta ou sobra para cada meta.')
    usar('h/dia</b>','h/dia${origemDaJornada(j)}</b>')
    usar('Selecione a jornada e a meta no topo para editar suas premissas. Os custos cadastrados pertencem ao perfil.', 'Toque na jornada para selecioná-la. Em Premissas, use os dados de um dia para comparar horários. Confira os custos por uso do perfil.')
    usar('Toyota Yaris</h2>', 'Veículo e consumo</h2>')
    usar('cobertos.</p>', 'cobertos · adicional ${reais(Motor.exibir(Motor.extraordinaryItemCost(key,a)))}.</p>')
    usar('<p>Fora do cálculo', '${!x.excludedGroups?.extraordinary&&numero(x.extraordinary)>0?"<p>Outras despesas do mês · "+moeda(x.extraordinary)+"</p>":""}<p>Fora do cálculo')
    usar('  el("conta").textContent=', '  orientarResumo(rota,ok);\n  el("conta").textContent=')
  }
  if(nome==="editores"){
    usar('case "cenarios":return gerenciar();','case "semana":return planejarSemana();\n    case "cenarios":return gerenciar();')
    usar('["veiculo","Fuel","Veículo e combustível"', '["semana","CalendarDays","Semana de trabalho","Dias da semana, folgas e projeção mensal"],\n    ["veiculo","Fuel","Veículo e combustível"')
    usar('if(!pendente) resultados=matriz();','if(!pendente&&perfilCalculado!==perfil()) resultados=matriz();')
    usar('const novas=[];', 'const novas=[],lote=new Map(),inicio=performance.now();')
    usar('setTimeout(resolve,32)','setTimeout(resolve,Math.max(0,560*(n+1)/etapas.length-(performance.now()-inicio)))')
    usar('Motor.projetar(doc,perfil(),contexto(n-1,o))','Motor.projetar(doc,perfil(),contexto(n-1,o),lote)')
    usar('case "opcoes":return opcoes();','case "contribuir":return compararContribuicoes();\n    case "opcoes":return opcoes();')
    usar('moeda(numero(x.revenue)*0.1)','reais(Motor.previaPacto(x.revenue,{mode:"percent",value:"10"}))')
    usar('Toyota Yaris · Compartilhado por todos os perfis','Preço e rendimento valem para todos os perfis')
    usar('A referência é 6,8.', 'O exemplo usa 6,8 km/L.')
    usar('"Cálculos salvos","Abrir ou salvar neste navegador"', '"Arquivos das ferramentas","Cadastro separado da biblioteca de cálculos"')
    usar('"Jornada e receita","Mês, repasse, distância e origem"', '"Premissas da jornada","Informar dados ou projetar outros horários"')
    usar('document.querySelector(".quick-tools button").focus({preventScroll:true});','retomarFerramenta(destino);')
    usar('host.querySelector("button").focus();','orientarFerramenta(host);\n  host.querySelector("button").focus();')
    usar('Object.assign(r,{revenue,totalDistanceKm,assumption});','Object.assign(r,{revenue,totalDistanceKm,assumption});\n        delete r.week;\n        if(novo) r.titheEnabled=el("novoDizimo").checked;')
    usar('"Despesas, impostos e grupos opcionais"', '"Oferta / pacto, despesas, impostos e grupos"')
    usar('Incide sobre o repasse antes das despesas. Ativo por padrão.")+', 'Sobre o repasse líquido da plataforma, antes das despesas. Ativo por padrão.")+camposPacto(x.pledge)+')
    usar('const taxPercent=decimal', 'const pacto=pactoInformado();\n      const taxPercent=decimal')
    usar('Object.assign(r,{titheEnabled', 'definirPacto(r,pacto);\n        Object.assign(r,{titheEnabled')
    usar('el("aliquota").disabled', 'preverPacto();\n      el("aliquota").disabled')
    usar('const competencia=el("mes").value;', 'const pacto=novo?pactoInformado():undefined;\n      const competencia=el("mes").value;')
    usar('dados().dashboardScenarioId=cenario().id;\n        dados().offer.contextId=contexto();', 'dados().dashboardScenarioId=cenario().id;\n        if(el("usarExemplo").checked)custosDeExemplo();\n        dados().offer.contextId=contexto();')
    usar('if(novo) r.titheEnabled=el("novoDizimo").checked;', 'if(novo){\n          r.titheEnabled=el("novoDizimo").checked;\n          definirPacto(r,pacto);\n          if(el("usarExemplo").checked)r.excludedGroups={returns:true};\n        }')
    usar('Novo orçamento sem despesas cadastradas.', 'Comece sem despesas ou use os custos do exemplo.')
    usar('const v=r.valuesByUnit[r.unit];', 'const v=daJornada(r).valuesByUnit[r.unit];')
    usar('${esc(v?.quantity)} ×', '${esc(v?.quantity)}${r.byDistance?" km da jornada":""} ×')
    usar('Motor.mensal(r,perfil()', 'Motor.mensal(daJornada(r),perfil()')
    usar('campo("quantidade","Quantidade no mês"', 'liga("porKm","Usar os km de cada jornada",base.byDistance,"A tarifa acompanha a distância total projetada. Substitui a quantidade manual em todo o perfil.")+\n    campo("quantidade","Quantidade no mês"')
    usar('return {...linha,unit,valuesByUnit:{...valores,[unit]:{rate:valor("tarifa"),quantity:valor("quantidade")}}};', 'if(unit==="km"&&el("porKm").checked)linha.byDistance=true;\n      else delete linha.byDistance;\n      const quantity=linha.byDistance?(base.valuesByUnit?.km?.quantity||""):valor("quantidade");\n      return {...linha,unit,valuesByUnit:{...valores,[unit]:{rate:valor("tarifa"),quantity}}};')
    usar('const item=ler(false);', 'if(variavel)preverDistancia();\n    const item=ler(false);')
    usar('Motor.exibir(Motor.mensal(item,perfil()', 'Motor.exibir(Motor.mensal(daJornada(item),perfil()')
    usar('const m=Motor.mensal(item,perfil()', 'const m=Motor.mensal(daJornada(item),perfil()')
    usar('const fator=variavel?', 'const fator=item?.byDistance?"Tarifa × "+atual()?.totalDistanceKm+" km":variavel?')
  }
  return corpo
}
