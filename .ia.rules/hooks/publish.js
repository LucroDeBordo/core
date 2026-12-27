// MPL-2.0 · LucroDeBordo/core · FT-085 · _RCF/distribuicao.md
const {execFileSync}=require('node:child_process')
const {randomUUID}=require('node:crypto')
const {setTimeout:esperar}=require('node:timers/promises')
const assert=require('node:assert/strict')
exports.execute=async({args,rootDir})=>{
 assert.ok(args.every(a=>a==='--'))
 const {versao,sha256}=require('../../scripts/paridade.cjs').exigir()
 const repo='LucroDeBordo/core'
 const cmd=(bin,...a)=>execFileSync(bin,a,{cwd:rootDir,encoding:'utf8',windowsHide:true}).trim()
 const head=cmd('git','rev-parse','HEAD')
 assert.equal(cmd('git','status','--porcelain'),'')
 assert.equal(cmd('git','remote','get-url','--push','origin').replace(/\.git$/,''),'https://github.com/'+repo)
 const remoto=cmd('gh','api','repos/'+repo+'/git/ref/heads/main','--jq','.object.sha')
 assert.equal(head,remoto)
 const tag='v'+versao
 const release=JSON.parse(cmd('gh','release','view',tag,'-R',repo,'--json','assets,isDraft,isPrerelease'))
 assert.ok(!release.isDraft&&!release.isPrerelease)
 assert.equal(release.assets.find(a=>a.name==='lucrodebordo-core-'+tag+'.zip')?.digest,'sha256:'+sha256)
 const id=randomUUID()
 cmd('gh','workflow','run','pages.yml','-R',repo,'--ref','main','-f','request_id='+id,'-f','expected_sha='+head)
 for(let i=0;i<10;i++){
  await esperar(6000)
  const runs=JSON.parse(cmd('gh','run','list','-R',repo,'-w','pages.yml','-b','main','--json','headSha,displayTitle,databaseId'))
  const r=runs.find(r=>r.displayTitle==='Publicação do Lucro de Bordo '+id&&r.headSha===head)
  if(!r)continue
  cmd('gh','run','watch',String(r.databaseId),'-R',repo,'--exit-status','--compact','--interval','40')
  console.log('https://github.com/'+repo+'/actions/runs/'+r.databaseId)
  return
 }
 throw Error('Despacho sem confirmação '+id)
}
