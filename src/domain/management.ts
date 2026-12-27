/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-020 · _RCF/gestao.md
 */
import Decimal from 'decimal.js'

const D = Decimal.clone({ precision: 48, rounding: Decimal.ROUND_HALF_UP })
export const sources = {
  "s1": "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026",
  "inss": "https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal",
  "mei": "https://www8.receita.fazenda.gov.br/SIMPLESNACIONAL/noticias/NoticiaCompleta.aspx?id=c3b2044c-ff97-432a-b33c-ecf2a3df6dc3",
  "sn": "https://www8.receita.fazenda.gov.br/simplesnacional/arquivos/manual/PerguntaoSN.pdf",
  "res": "https://www.gov.br/investidor/pt-br/investir/antes-de-investir/defina-seus-objetivos/emergencias-e-aposentadoria",
  "seg": "https://www.gov.br/susep/pt-br/assuntos/meu-futuro-seguro/seguros-previdencia-e-capitalizacao/seguros/seguro-de-vida-e-acidentes-pessoais",
  "pj": "https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/tributos/IRPJ",
  "bcb": "https://api.bcb.gov.br/dados/serie/bcdata.sgs.1619/dados/ultimos/3?formato=json"
}
export type Reference = { month: string; amount: string; checked: string }
export type Plan = Record<string, string>
export const money = (value: Decimal) => 'R$ ' + value.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.')
const round = (v: Decimal) => v.toDecimalPlaces(2)
const positive = (v: Decimal) => D.max(0, v)
const portion = (v: Decimal, rate: Decimal.Value) => round(v.times(rate).div(100))

/** Usa a data brasileira mesmo quando o dispositivo está em outro fuso. */
export function currentMonth(now = new Date()) {
  const parts = new Intl.DateTimeFormat('pt-BR', {timeZone:'America/Sao_Paulo', year:'numeric', month:'2-digit'}).formatToParts(now)
  return parts.find(p=>p.type==='year')!.value + '-' + parts.find(p=>p.type==='month')!.value
}

/** Só uma observação do mês corrente pode ser apresentada como consultada. */
export async function minimum(now = new Date(), request = fetch): Promise<Reference> {
  const response = await request(sources.bcb, {credentials:'omit',referrerPolicy:'no-referrer', signal:AbortSignal.timeout(10000)})
  if (!response.ok) throw Error('BCB indisponível')
  return interpretarMinimo(now, await response.json())
}

/** A competência e os dados são fornecidos pelo consumidor da calculadora independente. */
export function interpretarMinimo(now: Date, rows: unknown): Reference {
  const month = currentMonth(now)
  const date = '01/' + month.slice(5) + '/' + month.slice(0,4)
  const found = Array.isArray(rows) ? rows.filter(r => r?.data === date) : []
  const amount = found[0]?.valor
  if (found.length !== 1 || typeof amount !== 'string' || !/^[1-9]\d{0,7}(\.\d{1,2})?$/.test(amount))
    throw Error('Sem referência válida no mês')
  return {month, amount, checked:now.toISOString()}
}

/** Entrada sem separador de milhar, limites antes de construir o decimal. */
export function numberOf(value: string | undefined, label: string) {
  if (!value || !/^\d{1,13}([,.]\d{1,2})?$/.test(value)) throw Error('Revise ' + label + '. Use valores positivos ou zero, sem separador de milhar.')
  return new D(value.replace(',','.'))
}

/** Combina a parcela nominal e a parcela proporcional, sem indexar contratos. */
export function combined(brl: string, percent: string, wage: string | undefined, label: string) {
  if (!percent) return numberOf(brl,label)
  if (!wage) throw Error('Consulte o mínimo ou selecione a referência documentada antes de usar proporções.')
  return numberOf(brl || '0', label).plus(portion(new D(wage), numberOf(percent,label)))
}

/** Receita Federal, incidência mensal ordinária. A redução usa a renda antes das deduções. */
export function irpf(income: Decimal, deductions: Decimal) {
  const base = positive(income.minus(deductions))
  const [rate, offset] = base.lte('2428.80') ? [0,0] : base.lte('2826.65') ? [7.5,182.16]
    : base.lte('3751.05') ? [15,394.16] : base.lte('4664.68') ? [22.5,675.49] : [27.5,908.73]
  const gross = positive(portion(base,rate).minus(offset))
  const cap = income.lte(5000) ? new D('312.89') : income.lte(7350)
    ? positive(round(new D('978.62').minus(income.times('0.133145')))) : new D(0)
  const reduction = D.min(gross, cap)
  return {base,rate,offset,gross,reduction,due:gross.minus(reduction)}
}

/** Cada valor já reconhecido reduz só sua rubrica. Nunca gera crédito novo. */
export function evaluate(p: Plan, wage?: string) {
  const val = (key:string, label:string) => combined(p[key], p[key+'Pct'], wage, label)
  function rate(key:string, label:string) {
    const v = numberOf(p[key],label)
    if (v.gt(100)) throw Error(label + ' deve ficar entre 0 e 100%.')
    return v
  }
  function months(key:string, label:string, max=600) {
    const v = numberOf(p[key],label)
    if (!v.isInteger() || v.lt(1) || v.gt(max)) throw Error(label+' exige entre 1 e '+max+' meses inteiros.')
    return v
  }
  const revenue=val('revenue','receita'), costs=val('costs','custos'), commitments=val('commitments','compromissos adicionais')
  const before = revenue.minus(costs).minus(commitments)
  const zero = new D(0)
  const rows: [string,Decimal][] = []
  const notes: string[] = []
  const add = (name:string, amount:Decimal) => {rows.push([name,amount])}
  const regime=p.regime, social=p.social
  if (!['none','manual','pf','mei','cargo','sn','real','presumed'].includes(regime)) throw Error('Escolha como tratar os tributos.')
  if (!['none','normal','simple','custom'].includes(social)) throw Error('Escolha como tratar o INSS.')
  const mei=regime==='mei'||regime==='cargo'
  if ((!['none','manual'].includes(regime) || ['simple','normal'].includes(social)) && !/^2026-(0[1-9]|1[0-2])$/.test(p.month))
    throw Error('Regras padronizadas apenas para competências de 2026. Informe o mês ou use valores personalizados.')
  if (mei && social!=='none') throw Error('O DAS já inclui INSS. Retire a segunda contribuição ou revise as atividades separadamente.')
  let tax = zero, ir = zero
  if (regime==='pf') {
    if (!['simple','legal'].includes(p.deduction)) throw Error('Escolha a dedução do IRPF.')
    const table=irpf(val('income','rendimentos tributáveis'),p.deduction==='simple'?new D('607.20'):val('deduct','deduções legais'))
    ir=table.due
    notes.push('Base '+money(table.base)+' × '+table.rate+'% − '+money(new D(table.offset))+' = '+money(table.gross)+'. Redução de '+money(table.reduction)+'.')
  } else if (mei) {
    if (!['both','iss','icms','neither'].includes(p.incidence)) throw Error('Informe a incidência de ISS e ICMS.')
    tax=portion(new D(1621),regime==='cargo'?12:5).plus(['both','iss'].includes(p.incidence)?5:0).plus(['both','icms'].includes(p.incidence)?1:0)
    notes.push('DAS com INSS incluído. O IR pessoal deve ser avaliado à parte.')
  } else if (regime==='sn') {
    tax=portion(val('base','receita segregada'),rate('effective','Alíquota efetiva'))
  } else if (regime==='real'||regime==='presumed') {
    const base=val('base','base fiscal'), span=months('span','Período fiscal',12)
    if(regime==='presumed' && !span.eq(3)) throw Error('Para lucro presumido informe o trimestre completo. Em períodos especiais use o modo manual.')
    ir=round(base.times('0.15').plus(positive(base.minus(span.times(20000))).times('0.10')).div(span))
  } else if (regime==='manual') ir=val('manual','IR mensal apurado')
  if (p.additional==='yes') tax=tax.plus(val('other','demais tributos'))
  if (mei || regime==='sn' || p.additional==='yes') {
    const covered=val('taxCovered','tributos já cobertos')
    if (covered.gt(tax)) throw Error('Tributos já cobertos superam a estimativa. Confira o período.')
    add('Tributos adicionais sem IR separado',tax.minus(covered))
  }
  let exposure=zero
  if (['pf','manual','real','presumed'].includes(regime)) {
    const covered=val('irCovered','IR retido ou já reservado')
    const net=positive(ir.minus(covered))
    if (!['full','hybrid','skip'].includes(p.mode)) throw Error('Escolha a cobertura do IR.')
    const direct=p.mode==='full'?net:p.mode==='skip'?zero:portion(net,rate('direct','Parcela direta'))
    const rest=net.minus(direct)
    const buffer=p.mode==='hybrid'?portion(rest,rate('buffer','Reserva do restante')):zero
    exposure=rest.minus(buffer)
    add('IR provisionado diretamente',direct)
    if (p.mode==='hybrid') add('Reserva complementar de IR',buffer)
    notes.push('IR estimado '+money(ir)+' antes das coberturas. Necessidade líquida '+money(net)+'. Retenções excedentes não geram crédito nesta simulação.')
  }
  if(social!=='none'){
    let amount=portion(new D(1621),11)
    if(social==='normal'){
      const base=val('socialBase','salário de contribuição')
      if (base.lt(1621)||base.gt('8475.55')) throw Error('Base do INSS fora de R$ 1.621,00 a R$ 8.475,55.')
      amount=portion(base,20)
    } else if(social==='custom') amount=val('socialAmount','INSS')
    add('INSS adicional',positive(amount.minus(val('socialCovered','INSS já coberto'))))
  }
  for(const [key,name] of [['life','Seguro de vida'],['accident','Acidentes pessoais'],['pension','Aposentadoria'],['risk','Imprevisto específico']]){
    if(p[key+'On']!=='yes') continue
    if(key==='risk'&&!p.reason?.trim()) throw Error('Descreva o risco que o fundo ou a apólice ainda não cobre.')
    add(name,val(key,name))
  }
  const capacity=rows.reduce((v,[,cost])=>v.minus(cost),before)
  let target=zero, gap=zero, ideal=zero, suggested=zero
  if(p.fund==='yes'){
    const essential=val('essential','despesas essenciais')
    if(essential.gt(costs.plus(commitments))) throw Error('A parcela essencial supera custos e compromissos. Confira a base.')
    target=essential.times(months('duration','Cobertura'))
    gap=positive(target.minus(val('saved','fundo constituído')))
    ideal=round(gap.div(months('deadline','Prazo')))
    suggested=D.min(ideal,positive(capacity.minus(exposure)))
    add('Fundo de continuidade',p.override==='yes'?val('deposit','aporte escolhido'):suggested)
  }
  const total=rows.reduce((sum,[,v])=>sum.plus(v),zero)
  return {before,rows,notes,ir,exposure,total,target,gap,ideal,suggested,free:before.minus(total)}
}
