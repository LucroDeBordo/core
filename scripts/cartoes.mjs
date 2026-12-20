/** MPL-2.0 · FT-051 · Arte original do Lucro de Bordo e símbolo Route do Lucide (src/assets/icon-licenses.txt). */
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const css=readFileSync('src/ui/identidade.css','utf8')
const road=readFileSync('src/ui/estrada.svg').toString('base64')
const icon=readFileSync('src/assets/simbolos.svg','utf8').match(/<symbol id="Route"[^>]*>(.*?)<\/symbol>/)[1]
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
      svg{background:var(--hero-icon);color:var(--hero);padding:10px;border-radius:16px}
      h1{margin:0;font-size:86px;line-height:1.04;letter-spacing:-4px;font-weight:750}
      span{color:var(--sunlight)}
      footer{font-size:31px;font-weight:500;color:var(--hero-light)}
      .square img{width:125%;height:auto;mask-image:linear-gradient(transparent,black 38%)}
      .square main{height:43%;padding:7% 8%}
      .square h1{font-size:100px}
      </style><body class="${square?'square':''}"><img alt="" src="data:image/svg+xml;base64,${road}">
      <main><header><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${icon}</svg>Lucro de Bordo</header>
      <h1>Quanto sobra<br><span>no fim do mês?</span></h1>
      <footer>Compare jornadas, custos e lucro.</footer></main></body></html>`)
    await page.locator('img').evaluate(img=>img.decode())
    if(square){
      const [bg,fg]=await page.evaluate(()=>['--hero','--hero-icon'].map(v=>{
        const node=document.createElement('span')
        document.body.append(node)
        node.style.color='var('+v+')'
        const color=getComputedStyle(node).color
        node.remove()
        return color
      }))
      writeFileSync('src/public/icone.svg',`<!-- Route · Lucide, licença em Sobre e src/assets/icon-licenses.txt -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="96" height="96">
  <rect width="32" height="32" rx="8" fill="${bg}"/>
  <g transform="translate(4 4)" fill="none" stroke="${fg}" stroke-width="2.2" stroke-linecap="round">${icon}</g>
</svg>\n`)
    }
    const bytes=await page.screenshot({type:'jpeg',quality:92,path:'src/public/social/'+file+'.jpg'})
    assert.ok(bytes.length<180000)
    console.log(file,bytes.length)
    await page.close()
  }
}finally{await browser.close()}
