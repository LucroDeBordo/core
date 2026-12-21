/** MPL-2.0 · FT-061 · _RCF/premissas.md · dados fictícios */
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({channel:'chrome',headless:true})
async function fluxo(width,dark,tipo){
  const p=await browser.newPage({viewport:{width,height:width===320?640:850},reducedMotion:'reduce',hasTouch:width<800})
  const errors=[]
  p.setDefaultTimeout(3500)
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.on('dialog',d=>d.accept())
  const click=s=>p.locator(s).first().click()
  const go=()=>click('#editor .base .primary')
  const back=()=>click('#editor .base .secondary')
  const fill=async values=>{for(const [id,v] of Object.entries(values))await p.fill('#'+id,v)}
  const select=(id,value)=>p.selectOption('#'+id,value)
  const snap=async stage=>{
    const overflow=await p.locator('#editor .campos').evaluate(n=>n.scrollWidth-n.clientWidth)
    assert.ok(overflow<=1,stage+' overflow '+overflow)
    await p.screenshot({path:'.cache/guia-'+width+'-'+stage+'.png'})
  }
  try{
    await p.route('https://api.bcb.gov.br/**',r=>r.fulfill({json:[{data:'01/12/2026',valor:'1621.00'}]}))
    await p.route('https://fipe.parallelum.com.br/**',r=>{
      const url=new URL(r.request().url())
      if(url.pathname.endsWith('/references'))return r.fulfill({json:[{code:'339',month:'novembro/2026'},{code:'340',month:'dezembro/2026'}]})
      assert.equal(url.searchParams.get('reference'),'340')
      return r.fulfill({json:url.pathname.endsWith('/years')?
        [{code:'1998-1',name:'1998 Gasolina'}]:{vehicleType:1,brand:'Fiat',model:'Palio EX',modelYear:1998,codeFipe:'001004-9',fuel:'Gasolina',referenceMonth:'dezembro de 2026',price:'R$ 7.508,00'}})
    })
    await p.goto(new URL('./index.html',import.meta.url).href)
    if(dark)await click('#tema-entrada')
    await click('#identificar');await click('#aceitar-aviso')
    await click('[data-act=novo]')
    assert.equal(await p.locator('[data-origem]').count(),9)
    await click('[data-origem=mes]')
    await fill({'p-km':'300','p-repasse':'1000'})
    await go();await go();await p.keyboard.press('Escape')
    assert.equal(await p.locator('#editor').isVisible(),false)
    if(tipo==='combustao'){
      await click('[data-act=novo]');await click('[data-origem=combustivel]')
      await fill({'p-valor':'60','p-preco':'6','p-rendimento':'12','p-repasse':'240',mesSemana:'2026-12'})
      await go();await go()
      await select('tipo','combustao');await select('fonte','gasolina')
      assert.equal(await p.inputValue('#preco'),'')
      await click('#medido')
      assert.equal(await p.inputValue('#preco'),'6')
      assert.equal(await p.inputValue('#rendimento'),'12')
      await p.keyboard.press('Escape')
    }
    await click('[data-act=novo]')
    await click('[data-origem=mes]')
    await fill({'p-km':'1200','p-repasse':'4600'})
    await go();await fill({mes:'2026-12'})
    assert.ok(await p.isVisible('#semana'))
    assert.deepEqual(await p.locator('[data-dia]:checked').evaluateAll(a=>a.map(x=>Number(x.dataset.dia))),[1,2,3,4,5])
    if(tipo==='plugin'){
      await click('[data-semana="67"]')
      assert.equal(await p.inputValue('#diasAlvo'),'8')
      for(const i of [6,7])await click('[data-dia="'+i+'"]')
      await go();assert.ok(await p.isVisible('#semana'))
      await click('[data-semana="67"]')
    }
    await go()
    await go();assert.equal(await p.getAttribute('#tipo','aria-invalid'),'true')
    await select('tipo',tipo)
    await back();assert.equal(await p.inputValue('#km'),'1200')
    assert.equal(await p.inputValue('#diasAlvo'),tipo==='plugin'?'8':'23')
    await go()
    assert.equal(await p.inputValue('#tipo'),tipo)
    if(tipo==='combustao'){
      await click('.ficha summary');await fill({codigo:'001004-9'});await click('#buscarFipe')
      await p.fill('#fipe','10000')
      assert.equal(await p.inputValue('#fipe'),'10000')
      assert.equal(await p.locator('#retornoFipe select').count(),0)
      await click('#buscarFipe')
      await p.selectOption('#retornoFipe select','1998-1')
      await click('#retornoFipe button')
      assert.equal(await p.inputValue('#fipe'),'7508,00')
    }else{
      if(tipo==='eletrico'){
        await p.route('https://fipe.parallelum.com.br/**',r=>r.abort())
        await click('.ficha summary');await fill({codigo:'001004-9'});await click('#buscarFipe')
        await p.getByText(/Consulta indisponível/).waitFor()
      }
      await fill({modelo:'Veículo de estudo',fipe:'50000'})
    }
    if(tipo!=='eletrico'){
      await select('fonte','gasolina');await fill({preco:'6',rendimento:'12'})
    }else assert.equal(await p.locator('#preco').count(),0)
    if(['eletrico','plugin'].includes(tipo))await fill({tarifaKwh:'1',autonomia:'5'})
    if(tipo==='plugin'){
      await fill({parcela:'100'});await go()
      assert.equal(await p.getAttribute('#parcela','aria-invalid'),'true')
      await fill({parcela:'40'})
    }
    await p.locator('.campos').evaluate(e=>e.scrollTop=0);await snap('veiculo')
    await go()
    assert.ok((await p.innerText('.ficha .orientacao')).includes(({eletrico:'240,00',plugin:'456,00'})[tipo]||'600,00'))
    await go()
    assert.equal(await p.getAttribute('#pneus','aria-invalid'),'true')
    await select('pneusBase','ciclo')
    await fill({pneus:'2000',pneusKm:'40000',manutencao:'0,10'})
    if(tipo!=='eletrico')await fill({oleo:'0,03'})
    else assert.equal(await p.locator('#oleo').count(),0)
    await select('seguroPeriodo','month');await fill({seguro:'180'})
    await select('ipvaPeriodo','na');await go()
    assert.equal(await p.getAttribute('#ipvaMotivo','aria-invalid'),'true')
    await fill({ipvaMotivo:'Isenção informada'})
    await click('[data-sugestao=licenca]')
    assert.equal(await p.inputValue('#licencaPeriodo'),'year')
    assert.ok(await p.inputValue('#licenca'))
    await fill({licenca:'120'})
    await back();await go()
    assert.equal(await p.inputValue('#pneusKm'),'40000')
    await click('[data-extra=recorrentes]');await fill({nome:'Lavagem',valor:'60'});await go()
    await click('[data-rever]');await fill({valor:'75'});await go()
    await click('[data-tirar]');assert.equal(await p.locator('[data-tirar]').count(),0)
    await snap('custos')
    await go()
    const calcular=async()=>{
      assert.equal(await p.locator('#editor').isVisible(),false,await p.innerText('#previa').catch(()=>''))
      await click('#pendencia button')
      await p.waitForSelector('#pendencia',{state:'hidden',timeout:15000})
    }
    await calcular()
    const lucro=({eletrico:'3.530,00',plugin:'3.278,00'})[tipo]||'3.134,00'
    assert.ok((await p.innerText('.profit')).includes(lucro),await p.innerText('.profit'))
    await click('header [data-act=config]');await click('#editor [data-act=budget]')
    assert.ok((await p.innerText('#oficina .projection-results')).includes(lucro))
    assert.equal(await p.locator('#budget-source-ethanol').count(),0)
    await click('.go-back')
    await click('[data-act=essenciais]')
    await fill({pneus:'0'});await go()
    assert.equal(await p.getAttribute('#pneus','aria-invalid'),'true')
    await fill({pneus:'2400'});await go();await calcular()
    assert.ok(!(await p.innerText('.profit')).includes(lucro))
    await click('[data-act=salvar]:visible')
    await click('[data-act=baixar-copia]')
    await p.fill('#titulo-calculo','Teste de criação')
    const download=p.waitForEvent('download')
    await click('#biblioteca form button')
    const file=await download
    await p.setInputFiles('#arquivo',await file.path())
    await click('#confirmar');await calcular()
    await click('[data-act=essenciais]')
    assert.equal(await p.inputValue('#pneus'),'2400')
    await p.keyboard.press('Escape')
    await click('a:visible[href="#relatorio"]')
    await p.waitForSelector('#folha .ride-guide')
    assert.match(await p.innerText('#folha'),tipo==='plugin'?/8 dias/:/23 dias/)
    assert.deepEqual(errors,[])
    console.log(width,dark,tipo,'ok')
  }catch(e){console.error(width,tipo,await p.innerText('#editor').catch(()=>''),e.message);throw e}
  finally{await p.close()}
}
try{
  await Promise.all([[320,false,'eletrico'],[390,true,'plugin'],[768,false,'hibrido'],[1366,true,'combustao']].map(a=>fluxo(...a)))
}finally{await browser.close()}
