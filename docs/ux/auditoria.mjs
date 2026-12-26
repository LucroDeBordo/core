/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-041 · _RCF/jornadas.md
 */
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
const { chromium }=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({channel:'chrome',headless:true,downloadsPath:resolve('.auditoria-downloads')})
const address=new URL('./index.html',import.meta.url).href

/** Percorre a entrega local, com navegador efêmero e sem dados externos. */
async function executar(width,escuro){
  const context=await browser.newContext({acceptDownloads:true,viewport:{width,height:width===320?660:900},reducedMotion:'reduce'})
  const p=await context.newPage(), problemas=[], telas=new Set(), controles=new Set()
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>problemas.push(e.message))
  p.on('dialog',dialog=>dialog.accept())
  let chamadas=0
  await p.route('https://api.bcb.gov.br/**',route=>{
    chamadas++
    return route.fulfill({json:[{data:'01/12/2026',valor:'1621.00'}],headers:{'access-control-allow-origin':'*'}})
  })
  const click=s=>p.locator(s).first().click()
  const act=(id,scope='')=>click(scope+' [data-act="'+id+'"]')
  const ver=s=>p.waitForSelector(s)
  const fechar=()=>p.keyboard.press('Escape')
  const editor=()=>click('#editor .cap [data-act=fechar]')
  const aplicar=()=>click('#editor .base .primary')
  const painel=()=>click('header [data-act=config]')
  const ir=async rota=>{
    await click('header nav a[href="#'+rota+'"]')
    await ver('#painel.'+rota)
  }
  async function tela(nome){
    telas.add(nome)
    const dados=await p.evaluate(()=>{
      const raiz=document.querySelector('dialog:modal')||document.body
      const visivel=e=>e.checkVisibility({visibilityProperty:true})&&!e.closest('details:not([open]) > :not(summary)')
      const problemas=[]
      for(const e of [document.documentElement,...raiz.querySelectorAll('.campos,.base,.cap,.surface,.tool-head')]){
        if(visivel(e)&&e.scrollWidth>e.clientWidth+2)problemas.push(e.className+' +'+(e.scrollWidth-e.clientWidth))
      }
      const nomes=[]
      for(const e of raiz.querySelectorAll('input,select,textarea,button,a[href]')){
        if(!visivel(e))continue
        const label=e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||e.labels?.[0]?.textContent||e.innerText||e.textContent||e.title
        if(!label?.trim())problemas.push(e.outerHTML.slice(0,85))
        nomes.push(e.tagName+':'+(e.dataset.act||e.id||label))
      }
      for(const use of raiz.querySelectorAll('svg use')){
        const id=use.getAttribute('href')
        if(id?.startsWith('#')&&!document.getElementById(id.slice(1)))problemas.push(id)
      }
      return {nomes,problemas}
    })
    dados.nomes.forEach(n=>controles.add(n))
    problemas.push(...dados.problemas.map(x=>nome+' '+x))
  }
  try{
    await p.goto(address)
    if(escuro)await click('#tema-entrada')
    await tela('Entrada')
    for(const estado of ['bloqueada','rede','cancelada']){
      await click('#estados-conta summary');await click('[data-estado='+estado+']')
      await ver('#retorno-conta')
    }
    await act('privacidade');await ver('#about-screen');await tela('Privacidade');await fechar()
    await click('#identificar');await ver('#aceitar-aviso');await tela('Aviso')
    assert.equal(chamadas,0)
    await click('#recusar-aviso');await ver('#login')
    await click('#identificar');await click('#aceitar-aviso');await ver('.profit')
    await tela('Resumo')
    await click('#perfil-conta');await tela('Conta');await fechar()
    await click('[data-open=ajuda]');await tela('Explicação');await fechar()
    await ir('jornadas');await tela('Jornadas');await click('[data-choice="2"]');await click('[data-choice="1"]')
    await act('contribuir');await tela('Contribuições')
    await click('#pactoAtivo');await p.selectOption('#tipoPacto','percent')
    await p.fill('#taxaPacto','105')
    assert.ok(await p.isDisabled('#editor .base .primary'))
    await p.fill('#taxaPacto','5')
    assert.equal(await p.locator('#efeitoPacto tbody tr').count(),1)
    await p.selectOption('#alcance','meta')
    assert.match(await p.innerText('#previa'),/4 de 4/)
    await p.selectOption('#alcance','perfil')
    assert.match(await p.innerText('#previa'),/12 de 12/)
    await click('.ver-impacto');assert.ok(await p.isVisible('#efeitoPacto'))
    await tela('Prévia por jornada')
    await editor();assert.ok(!await p.isVisible('#pendencia'))
    await act('cenarios');await tela('Cenários');await act('add-hours','#editor');await aplicar()
    await ver('#editor input[aria-invalid=true]');await editor()
    await ir('relatorio');await ver('.ride-guide');await tela('Relatório')
    assert.equal(await p.locator('#folha :is(input,select,textarea)').count(),0)
    const pdf=await p.pdf({format:'A4',preferCSSPageSize:true,printBackground:true})
    const paginas=pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length
    assert.equal(paginas,1)
    assert.ok(await p.isVisible('#barra [data-act=salvar]'))
    await act('analitico');await ver('.ride-guide');await tela('Detalhado');await act('analitico')
    await ir('resumo')
    for(const id of ['veiculo','opcoes','retorno','incluir','dados']){
      await painel();await ver('#editor .atalho');await act(id,'#editor');await tela(id);await editor()
    }
    for(const id of ['finance','budget','offer','flow','fuel','maintenance','files']){
      await painel();await act(id,'#editor');await ver('#oficina .surface');await tela(id)
      if(await p.isVisible('.current-tool')){
        await click('.current-tool');await tela('Seletor');await fechar()
      }
      await click('.go-back')
    }
    await act('sobre','footer');await ver('#about-screen');await tela('Sobre');await fechar()
    await act('premissas')
    await act('reusar','#editor');await tela('Reutilizar');await aplicar()
    await click('#compararTurnos');await p.fill('#exposicao','100');await click('#usarSemana');await p.fill('#diasAlvo','20')
    await click('[data-turno="0"]');await tela('Substituição');await editor()
    // A demonstração atual não contém a antiga reserva genérica de R$ 486.
    assert.match(await p.innerText('.profit'),/2\.328/)
    await act('premissas')
    for(const fonte of ['dia','periodo','lote','viagens','horas','combustivel','mes','inicio','historico']){
      const total=['dia','mes'].includes(fonte)
      await click('[data-origem='+(total?'periodo':fonte)+']')
      if(total)await p.selectOption('#base',fonte)
      await tela('Origem '+fonte)
      if(fonte==='inicio')await act('simular','#editor')
      if(fonte==='historico'){
        await act('adicionarGrupo');await act('retirar')
        for(const [k,v] of Object.entries({km:'120',horas:'6',repasse:'240',dias:'1'}))await p.fill('#g-0-'+k,v)
        await click('#usarSemana');await p.fill('#diasPlano','20');await aplicar();await tela('Prioridade do histórico')
        assert.equal(await p.locator('[data-turno]').count(),0)
        await click('#extrapolar');assert.equal(await p.locator('[data-turno]').count(),3)
        await click('#retomarEntrada');await click('#origens')
      }else await click('#outraFonte')
    }
    await editor()
    await act('salvar');await tela('Salvar');await act('guardar-copia');await p.fill('#titulo-calculo','Teste')
    await click('#biblioteca form button');await act('abrir');await tela('Abrir');await act('abrir-livro','#biblioteca')
    await ver('.livro');await tela('Biblioteca');await fechar()
    await act('salvar');await act('baixar-copia');await p.fill('#titulo-calculo','Base mensal')
    const baixar=p.waitForEvent('download')
    await click('#biblioteca form button')
    const arq=await baixar
    assert.equal(arq.suggestedFilename(),'Base mensal.json')
    assert.equal(await arq.failure(),null)
    const partes=[]
    for await(const parte of await arq.createReadStream())partes.push(parte)
    for(const buffer of [Buffer.from('{"invalido":1}'),Buffer.concat(partes)]){
      await act('abrir');const escolha=p.waitForEvent('filechooser')
      await act('arquivo-json')
      await (await escolha).setFiles({name:'Base.json',mimeType:'application/json',buffer})
      await ver('#confirmar');await tela(buffer.length>100?'Importação':'Arquivo inválido')
      if(buffer.length>100)assert.match(await p.innerText('#opTitle'),/Abrir cálculo/)
      await click('#confirmar')
    }
    await act('cenarios');await act('add-hours','#editor')
    await p.locator('#hours input').last().fill('7,5');await aplicar()
    await act('premissas');await click('[data-origem=periodo]');await p.selectOption('#base','dia')
    await click('#usarSemana')
    for(const [k,v] of Object.entries({km:'120',repasse:'240',dias:'20'}))await p.fill('#p-'+k,v)
    await click('#usarSemana');await p.fill('#mesSemana','2026-12')
    await click('[data-semana="12345"]');await p.fill('#folgasSemana','3')
    assert.equal(await p.inputValue('#p-dias'),'20')
    await tela('Dias da semana')
    await aplicar();await click('#compararTurnos');await p.fill('#exposicao','6')
    await click('[data-turno="4"]');await aplicar()
    await p.selectOption('#horas',{index:4})
    assert.match(await p.innerText('#estado-acervo'),/Rascunho guardado/)
    await p.reload();await ver('#pendencia')
    assert.equal(await p.locator('#horas option:checked').innerText(),'7,5 h/dia')
    assert.match(await p.innerText('.stats'),/6\.000/)
    await tela('Jornada personalizada')
    await ir('jornadas');await act('cenarios')
    await p.locator('#hours input').last().fill('7');await aplicar()
    await ver('.comparison .nota')
    assert.match(await p.innerText('.comparison .nota'),/Horas alteradas/)
    await ir('custos');await tela('Custos')
    for(const id of ['recorrentes','variaveis','fixos']){
      await act(id,'.grupos');await act('adicionar');await tela('Editar '+id)
      await p.fill('#nome','Teste '+id)
      if(id==='variaveis'){await p.fill('#tarifa','0,20');await p.fill('#quantidade','100')}
      else{await p.selectOption('#periodo','fortnight');await p.fill('#valor','80');await act('converter','#editor');await ver('#converter');await tela('Conversor');await fechar()}
      await aplicar();await ver('#pendencia')
      const linha=p.locator('.lancamento').filter({hasText:'Teste '+id})
      await linha.locator('[data-act=editar]').click();await editor()
      await linha.locator('[data-toggle]').click();await linha.locator('[data-toggle]').click()
      await linha.locator('[data-act=remover]').click();await click('#confirmar');await linha.locator('[data-act=restaurar]').click()
    }
    await ir('relatorio');await tela('Pendente');assert.ok(!await p.isVisible('#folha'))
    await ir('resumo');await click('#pendencia button');await ver('progress');await tela('Progresso')
    await click('#operacao [data-act=fechar]');await ver('#pendencia')
    await act('novo');await click('[data-origem=periodo]');await p.selectOption('#base','dia')
    await click('[data-help="p-km"]');await ver('#guia');await fechar()
    assert.deepEqual(await p.locator('[data-dia]').evaluateAll(xs=>xs.map(x=>Number(x.dataset.dia))),[7,1,2,3,4,5,6])
    assert.deepEqual(await p.locator('[data-dia]:checked').evaluateAll(xs=>xs.map(x=>Number(x.dataset.dia))),[1,2,3,4,5])
    for(const [k,v] of Object.entries({km:'120',repasse:'240'}))await p.fill('#p-'+k,v)
    await p.fill('#mesSemana','2026-12')
    await click('[data-semana="12345"]');await p.fill('#folgasSemana','3')
    await click('#editor .advanced summary');await p.fill('#p-horas','6')
    await aplicar();await p.selectOption('#jornadaNova','2');await tela('Projeção')
    await click('#usarExemplo');await click('#pactoAtivo')
    await p.selectOption('#tipoPacto','percent');await p.fill('#taxaPacto','5')
    await aplicar()
    await p.fill('#fipe','50000');await aplicar()
    await p.fill('#pneus','0,05');await p.fill('#oleo','0,03');await p.fill('#manutencaoNome','Alinhamento');await p.fill('#manutencao','0,30')
    await p.selectOption('#ipvaPeriodo','na');await p.fill('#ipvaMotivo','Isenção no exemplo de teste')
    await p.selectOption('#licencaPeriodo','year');await p.fill('#licenca','120');await aplicar()
    await p.waitForSelector('#editor',{state:'hidden'})
    await p.waitForSelector('#pendencia',{state:'hidden',timeout:13000})
    await ir('jornadas');await click('[data-choice="2"]')
    assert.match(await p.innerText('.stats'),/6\.400/)
    await act('semana');await click('[data-semana="67"]');await p.fill('#folgasSemana','0')
    await click('.ver-impacto');await tela('Alterar escala')
    assert.match(await p.innerText('#resultadoSemana'),/2\.560,00/)
    await editor()
    await ir('resumo')
    const cores=await p.locator('.costs').first().evaluate(e=>[...e.querySelectorAll('.ring circle')].map((c,i)=>[
      getComputedStyle(c).stroke,getComputedStyle(e.querySelectorAll('.item i')[i]).backgroundColor]))
    assert.equal(cores.length,5)
    assert.equal(new Set(cores.map(([c])=>c)).size,5)
    assert.ok(cores.every(([c,l])=>c!=='none'&&c===l))
    await ir('relatorio');await ver('.ride-guide');assert.match(await p.innerText('#folha'),/Ritmo constante/)
    assert.match(await p.innerText('#folha'),/160,0 h\/mês/)
    await p.reload();await ver('#pendencia')
    assert.equal(await p.locator('#horas option:checked').innerText(),'8 h/dia')
    await tela('Retomada')
    await click('#perfil-conta');await click('#acao-conta');await tela('Sair');await click('#confirmar');await ver('#login')
    await p.selectOption('#pessoa','rui')
    await click('#identificar');await click('#aceitar-aviso');await ver('#nome-atual')
    await click('#nome-atual');await ver('#total-livros')
    assert.match(await p.innerText('#total-livros'),/^0 de 20/)
    await tela('Biblioteca de outro perfil')
    console.log({width,escuro,telas:telas.size,controles:controles.size,paginas,problemas:[...new Set(problemas)].slice(0,14)})
    assert.equal(problemas.length,0)
  }catch(e){console.error(width,[...telas].at(-1),problemas.slice(0,8),e.message.slice(0,380));process.exitCode=1}
  finally{await context.close()}
}

try{
  const larguras=process.argv.slice(2).map(Number)
  for(const width of larguras.length?larguras:[320,390,768,1366])
    await Promise.all([false,true].map(dark=>executar(width,dark)))
}finally{await browser.close()}
