/** MPL-2.0 · FT-049 · _RCF/evolucao.md · Chrome com Playwright de validação. */
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { createServer, preview } from 'vite'
import { acesso } from '../src/config/acesso.ts'
const { chromium }=createRequire(import.meta.url)('playwright')
const live=process.argv.includes('--publicado')
const development=process.argv.includes('--desenvolvimento')
const login=acesso.exigirLogin&&!development
const entry=process.argv.includes('--entrada')||login
const parallelum=process.argv.includes('--parallelum')
assert.ok(!(live&&development))
const server=live?null:development?await createServer({server:{host:'127.0.0.1',port:4273}}):await preview({preview:{host:'127.0.0.1',port:4273}})
if(server&&'listen' in server)await server.listen()
const target=server?.resolvedUrls.local[0]??'https://lucrodebordo.jcem.pro/'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 for(const width of [390,768,1366]){
  const page=await browser.newPage({viewport:{width,height:880},acceptDownloads:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  const consultas=[]
  const api='https://fipe.parallelum.com.br/api/v2/'
  page.on('request',r=>{if(new URL(r.url()).hostname.endsWith('.bcb.gov.br')||r.url().startsWith(api))consultas.push(r.url())})
  const resposta=await page.goto(entry?target+'#jornadas':target,{waitUntil:'domcontentloaded'})
  assert.equal(resposta.status(),200)
  console.log(width,page.url(),await page.locator('script[src]').first().getAttribute('src'))

  const marca=page.locator('#entrada .brand')
  await marca.waitFor({state:'visible'})
  assert.equal(await marca.innerText(),'Lucro de Bordo')
  assert.equal(await marca.locator('use').getAttribute('href'),'#Dobra')
  for(const dark of [true,false]){
    await page.click('#tema-entrada')
    assert.equal(await page.locator('body').evaluate(body=>body.classList.contains('dark')),dark)
    assert.ok(await marca.locator('svg').isVisible())
    assert.ok(await marca.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  if(login){
    await page.waitForSelector('#entrada[open] #login #identificar:enabled')
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#entrada[open] #login').isVisible())
    assert.equal(await page.isChecked('#permanecer'),false)
    assert.ok(await page.locator('#aviso-essencial').isHidden())
    assert.equal(await page.locator('#painel .matrix').count(),0)
    assert.ok(await page.locator('body.bloqueado').count())
    const button=await page.innerText('#identificar')
    if(live)assert.match(button,/Entrar com Google/)
    else assert.match(button,/Tentar novamente/)
    assert.deepEqual(consultas,[])
    assert.deepEqual(errors,[])
    console.log('Entrada bloqueada antes dos cálculos e do BCB.',button)
    await page.close()
    continue
  }
  const click=s=>page.locator(s).first().click(),go=()=>click('#editor .base .primary')
  await page.waitForSelector('#aviso-essencial #aceitar-aviso')
  await page.keyboard.press('Escape')
  assert.ok(await page.isVisible('#aviso-essencial'))
  assert.ok(await page.isHidden('#login'))
  assert.equal(await page.locator('#painel .matrix').count(),0)
  assert.deepEqual(consultas,[])
  if(entry){await page.close();continue}
  await click('#aceitar-aviso')
  await page.reload()
  if(parallelum&&width===390){
    await click('[data-act=novo]:visible')
    await click('[data-origem=mes]')
    await page.fill('#p-km','1200');await page.fill('#p-repasse','4600')
    await go();await page.fill('#mes','2026-11');await go()
    await page.selectOption('#tipo','combustao')
    await click('.ficha summary')
    await page.fill('#codigo','001004-9')
    assert.ok(!consultas.some(url=>url.startsWith(api)))
    await click('#buscarFipe')
    await page.selectOption('#retornoFipe select','1998-1')
    await page.waitForSelector('#retornoFipe button')
    assert.match(await page.innerText('#retornoFipe'),/Palio.*1998.*Gasolina.*novembro de 2026/)
    assert.equal(await page.inputValue('#fipe'),'')
    await click('#retornoFipe button')
    assert.equal(await page.inputValue('#fipe'),'7434,00')
    assert.match(await page.innerText('#origemFipe'),/Parallelum.*tabela 339/)
    assert.deepEqual(consultas.filter(url=>url.startsWith(api)),['references','cars/001004-9/years?reference=339','cars/001004-9/years/1998-1?reference=339'].map(s=>api+s))
    console.log('FIPE real',await page.inputValue('#modelo'),await page.inputValue('#fipe'),await page.innerText('#origemFipe'))
    await page.fill('#fipe','7500');assert.match(await page.innerText('#origemFipe'),/manualmente/)
    await page.keyboard.press('Escape')
  }
  await click('[data-act=novo]:visible')
  await click('[data-origem=dia]')
  await page.fill('#p-km','120')
  await page.fill('#p-repasse','240')
  assert.equal(await page.isChecked('#usarSemana'),true)
  await page.fill('#mesSemana','2026-12')
  await click('[data-semana="12345"]')
  await page.fill('#folgasSemana','3')
  console.log(await page.innerText('#contagemSemana'))
  assert.equal(await page.inputValue('#p-dias'),'20')
  await click('#editor .advanced summary')
  await page.fill('#p-horas','6')
  await go()
  assert.equal(await page.inputValue('#jornadaNova'),'1')
  await page.locator('#usarExemplo').check()
  assert.ok(await page.isChecked('#novoDizimo'))
  assert.equal(await page.isChecked('#pactoAtivo'),false)
  await page.check('#pactoAtivo')
  await page.selectOption('#tipoPacto','percent')
  await page.fill('#taxaPacto','5')
  await page.locator('#compararTurnos').check()
  await click('#editor .advanced summary')
  await page.locator('#ambas').check()
  for(const id of [0,2,3])await page.locator('[data-turno="'+id+'"]').check()
  await go()
  // A mesma base de regressão, com R$ 1.010 fixos e R$ 0,30/km discriminados.
  await page.fill('#fipe','50000')
  await go()
  for(const [id,value] of Object.entries({pneus:'0,05',oleo:'0,03',manutencao:'0,22',seguro:'265'}))await page.fill('#'+id,value)
  await page.selectOption('#ipvaPeriodo','na')
  await page.fill('#ipvaMotivo','Isenção no exemplo de teste')
  await page.selectOption('#licencaPeriodo','year')
  await page.fill('#licenca','120')
  await go()
  await click('#pendencia button')
  await page.waitForSelector('#pendencia',{state:'hidden',timeout:15000})
  await click('a:visible[href="#jornadas"]')
  await page.waitForSelector('#painel.jornadas .matrix')
  const rows=page.locator('#painel.jornadas .matrix')
  await page.waitForSelector("#painel.jornadas .matrix strong")
  assert.equal(await rows.count(),4)
  for(const [i,expected] of ['288,82','938,24','1.587,65','2.237,06'].entries()) {
    const row=rows.nth(i); assert.ok((await row.locator('strong').innerText()).includes(expected))
    const texto=await row.innerText();assert.ok(!texto.includes("Sem dados"));assert.ok(texto.includes("Oferta (5%)"));console.log(i,expected)
  }
  assert.equal(await rows.nth(1).getAttribute('aria-pressed'),'true')
  const download=page.waitForEvent('download')
  await click('[data-act=salvar]:visible')
  const file=await download
  await page.setInputFiles('#arquivo',await file.path())
  await click('#confirmar')
  await click('#pendencia button')
  await page.waitForSelector('#pendencia',{state:'hidden',timeout:15000})
  await click('a:visible[href="#jornadas"]')
  assert.match(await rows.nth(1).innerText(),/938,24/)
  for(const route of ['resumo','custos','relatorio']){
    await click('a:visible[href="#'+route+'"]')
    await page.waitForSelector('#painel.'+route)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route)
  }
  assert.equal(await page.locator('#painel :is(input,textarea,select)').count(),0)
  assert.ok(await page.locator('header .brand use[href="#Dobra"]').count())
  assert.ok(await page.locator('#folha .letterhead use[href="#Dobra"]').count())
  const pdf=await page.pdf({format:'A4',preferCSSPageSize:true})
  const pages=pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length
  console.log('A4',pages,'páginas',file.suggestedFilename())
  assert.equal(pages,1)
  assert.deepEqual(errors,[])
  await page.close()
 }
} finally {
 await browser.close()
 await server?.close()
}
