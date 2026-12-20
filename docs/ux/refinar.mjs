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
    usar('Toyota Yaris · Compartilhado por todos os perfis','Preço e rendimento valem para todos os perfis')
    usar('A referência é 6,8.', 'O exemplo usa 6,8 km/L.')
    usar('"Cálculos salvos","Abrir ou salvar neste navegador"', '"Arquivos das ferramentas","Cadastro separado da biblioteca de cálculos"')
    usar('"Jornada e receita","Mês, repasse, distância e origem"', '"Premissas da jornada","Informar dados ou projetar outros horários"')
    usar('document.querySelector(".quick-tools button").focus({preventScroll:true});','retomarFerramenta(destino);')
    usar('host.querySelector("button").focus();','orientarFerramenta(host);\n  host.querySelector("button").focus();')
    usar('Object.assign(r,{revenue,totalDistanceKm,assumption});','Object.assign(r,{revenue,totalDistanceKm,assumption});\n        if(novo) r.titheEnabled=el("novoDizimo").checked;')
  }
  return corpo
}
