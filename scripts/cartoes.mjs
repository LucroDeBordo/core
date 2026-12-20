/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM · github.com/LucroDeBordo/core · _RCF/identidade.md · FT-051 e FT-059 */
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const css=readFileSync('src/ui/identidade.css','utf8')
const road=readFileSync('src/ui/estrada.svg').toString('base64')
const icon=readFileSync('src/assets/simbolos.svg','utf8').match(/<symbol id="Dobra"[^>]*>([^]*?)<\/symbol>/)[1]
/** Resolve as variáveis do tema no navegador para exportar vetores independentes da folha de estilos. */
async function exportarMarca(page){
  const folder='docs/marca/oficial'
  mkdirSync(folder,{recursive:true})
  const header='<!-- Lucro de Bordo · JeanCarloEM · github.com/LucroDeBordo/core · MPL-2.0 https://mozilla.org/MPL/2.0/ · FT-059 · Gerado por scripts/cartoes.mjs -->'
  for(const variant of ['claro','escuro','mono']){
    await page.emulateMedia({media:variant==='mono'?'print':'screen'})
    const {paths,ink,hero}=await page.evaluate(dark=>{
      document.body.classList.toggle('dark',dark)
      const paths=[...document.querySelectorAll('header svg path')].map(p=>{
        const copy=p.cloneNode()
        copy.setAttribute('fill',getComputedStyle(p).fill)
        return copy.outerHTML
      }).join('\n  ')
      const title=document.querySelector('header')
      title.style.color='var(--ink)'
      const ink=getComputedStyle(title).color
      title.style.removeProperty('color')
      return {paths,ink,hero:getComputedStyle(document.body).backgroundColor}
    },variant==='escuro')
    for(const signed of [false,true]){
      const name=signed?'assinatura':'simbolo'
      const label=signed?`\n  <text x="115" y="69" font-family="Segoe UI, Arial, sans-serif" font-size="56" font-weight="700" letter-spacing="-2" textLength="371" lengthAdjust="spacingAndGlyphs" fill="${ink}">Lucro de Bordo</text>`:''
      writeFileSync(`${folder}/${name}-${variant}.svg`,`${header}
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${signed?493:100} 100" role="img" aria-label="Lucro de Bordo">
  <title>Lucro de Bordo · Dobra</title>
  ${paths}${label}
</svg>\n`)
    }
    if(variant==='escuro')writeFileSync('src/public/icone.svg',`${header}
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="96" height="96">
  <rect width="120" height="120" rx="29" fill="${hero}"/>
  <g transform="translate(11 8)">
  ${paths}
  </g>
</svg>\n`)
  }
  await page.emulateMedia({media:'screen'})
  await page.locator('body').evaluate(body=>body.classList.add('dark'))
}

const browser=await chromium.launch({channel:'chrome'})
mkdirSync('src/public/social',{recursive:true})
try{
  for(const [file,width,height] of [['horizontal',1200,630],['amplo',1200,600],['quadrado',1080,1080]]){
    const square=width===height
    const page=await browser.newPage({viewport:{width,height}})
    await page.setContent(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>
      ${css}
      body{margin:0;background:var(--hero);color:var(--inverse);font:600 38px "Segoe UI",sans-serif;letter-spacing:-1px}
      main{position:absolute;inset:0;padding:5% 6%;display:flex;flex-direction:column;justify-content:space-between}
      img{position:absolute;bottom:0;right:0;height:100%;mask-image:linear-gradient(90deg,transparent 26%,rgba(0,0,0,.45) 53%,black 67%)}
      header,footer{display:flex;align-items:center;gap:18px}
      h1{margin:0;font-size:86px;line-height:1.04;letter-spacing:-4px;font-weight:750}
      span{color:var(--sunlight)}
      footer{font-size:31px;font-weight:500;color:var(--hero-light)}
      .square img{width:125%;height:auto;mask-image:linear-gradient(transparent,black 38%)}
      .square main{height:43%;padding:7% 8%}
      .square h1{font-size:100px}
      </style><body class="dark ${square?'square':''}"><img alt="" src="data:image/svg+xml;base64,${road}">
      <main><header><svg width="58" height="58" viewBox="0 0 100 100">${icon}</svg>Lucro de Bordo</header>
      <h1>Quanto sobra<br><span>no fim do mês?</span></h1>
      <footer>Compare jornadas, custos e lucro.</footer></main></body></html>`)
    await page.locator('img').evaluate(img=>img.decode())
    if(square)await exportarMarca(page)
    const bytes=await page.screenshot({type:'jpeg',quality:92,path:'src/public/social/'+file+'.jpg'})
    assert.ok(bytes.length<180000)
    console.log(file,bytes.length)
    await page.close()
  }
}finally{await browser.close()}
