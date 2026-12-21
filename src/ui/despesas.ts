/** MPL-2.0 · FT-080 · _RCF/premissas.md e custos-e-arquivo-do-calculo.md */
import {contractExpenses} from '../components/contract-expenses'
import {usagePresets} from '../components/usage-expense-references'

export const servicos=["Pastilhas de freio","Alinhamento","Balanceamento","Filtro de cabine","Filtro de ar do motor","Bateria auxiliar","Fluido de freio"]
const contratos={
  financing:['Financiamento',''],
  'incremental-phone':['Telefonia de trabalho','Plano de dados'],
  'rotapro-subscription':['Assinatura de aplicativo',''],
  'recurring-cleaning':['Lavagem recorrente','Lavagem']
}
const aluguel={id:'aluguel',name:'Aluguel do veículo',grupo:'fixos',hint:'Confira o período do contrato e desconte serviços já cobertos.',modelo:{name:'Aluguel do veículo'}}
export const comuns=[
  ...contractExpenses.flatMap(({category,hint,name:original})=>{
    if(category==='insurance')return []
    const [name,alias]=contratos[category]
    const financiamento=category==='financing'
    return [{id:category,name,alias,original,grupo:financiamento?'fixos':'recorrentes',modelo:{name,category},
      hint:hint+(financiamento?' A prestação suspende a reserva de depreciação.':'')},...financiamento?[aluguel]:[]]
  }),
  ...usagePresets.flatMap(({category,unit,hint,name:original})=>{
    if(category!=='parking'&&category!=='trip-cleaning')return []
    const name=category==='parking'?original:'Lavagem avulsa'
    return [{id:category,name,original,hint,grupo:'variaveis',modelo:{name,category,unit}}]
  }),
  {id:'pedagio',name:'Pedágio',grupo:'variaveis',hint:'Considere apenas passagens sem reembolso.',modelo:{name:'Pedágio',unit:'passage'}},
  ...servicos.map((name,i)=>({id:'servico'+i,name,grupo:'variaveis',modelo:{name,unit:'km',byDistance:true},
    hint:name==='Alinhamento'?'Inclua somente o valor cobrado à parte, sem repetir o que já foi pago nos pneus.':
    'Use o preço deste serviço dividido pelos km entre trocas. Para uma cobrança avulsa, escolha Evento.'}))
]
export const normalizarCusto=(s:string)=>(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase().replace(/\s+/g," ");
export function erroIndividual(nome:string,tipo?:string){
  const n=normalizarCusto(nome);
  if(!n||/^(?:(?:demais|outras?|reserva(?: de| para)?) )?(?:manutencoes|manutencao|despesas?|custos?|servicos?|reparos?)(?: em geral| geral| do veiculo| preventiva| corretiva)?$|^(?:outros?|diversos?|reserva)$/.test(n))
    return "Identifique um único serviço, como alinhamento. Cadastre cada despesa separadamente.";
  if(/^(?:troca (?:de |do )?)?(?:oleo(?: do motor)? (?:e |\+ )?filtro(?: de oleo)?|filtro (?:de |do )?oleo|oleo(?: (?:do |de )?motor| lubrificante)?)$/.test(n))
    return tipo==="eletrico"?"Óleo do motor e filtro não se aplicam a este veículo.":tipo?"Use o campo Óleo do motor e filtro de óleo para a troca conjunta.":n.includes("oleo")&&/oleo.*filtro/.test(n)?"":"Lance a troca como Óleo do motor e filtro de óleo.";
  if(tipo&&/^(?:seguro(?: do (?:carro|veiculo))?|ipva|licenciamento|combustivel|gasolina|etanol|diesel|depreciacao)$/.test(n))
    return "Confira esta despesa nos campos próprios do veículo.";
  const partes=n.split(/\s+e\s+|[+,;&/]/).filter(t=>/\b(?:oleo|filtros?|pneus?|alinhamento|balanceamento|pastilhas?|discos?|bateria|velas?|fluidos?|correias?|freios?|lavagem|estacionamento|pedagio|telefone|financiamento|seguro|ipva|licenciamento|gasolina|combustivel)\b/.test(t));
  if(partes.length>1)return "Separe as despesas. Informe um item e adicione os demais individualmente.";
  if(tipo&&/\bpneus?\b/.test(n)&&!/(?:rodizio|reparo|conserto|montagem|calibragem)/.test(n))
    return "Use o campo Pneus para esta despesa.";
  if(tipo==="eletrico"&&/filtro (?:de |do )?(?:oleo|ar do motor)/.test(n))return "Confira a aplicação deste filtro ao veículo elétrico.";
  return "";
}

export function correspondeAoModelo(row:{name:string,category?:string},id:string){
  if(row.category)return row.category===id
  const s=comuns.find(item=>item.id===id)
  const n=normalizarCusto(row.name.replace(/ · Recorrente$/,''))
  return !!s&&!!n&&[s.name,'alias' in s?s.alias:'','original' in s?s.original:''].some(v=>typeof v==='string'&&normalizarCusto(v)===n)
}

/** Mesma proteção no cadastro rápido e no orçamento avançado. Arquivos anteriores ficam legíveis. */
export function erroOpcionais(c:{[key:string]:string},rows:readonly {name:string,enabled:boolean}[]){
  if(!c.manutencaoNome)return ''
  const servico=normalizarCusto(c.manutencaoNome)
  for(const r of rows){
    if(!r.enabled||!r.name.trim())continue
    const nome=r.name.replace(/ · Recorrente$/,'').replace(/ · (Quinzenal|Bimestral|Trimestral|Semestral) R\$ \d+(?:,\d+)?$/,'')
    const erro=erroIndividual(nome,c.tipo)
    if(erro)return erro
    if(normalizarCusto(nome)===servico)return 'Serviço repetido nos opcionais. Revise o lançamento do veículo.'
  }
  return ''
}
