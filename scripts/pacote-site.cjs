// MPL-2.0 · FT-050 · Workflow do site. Usa a seleção documental e os ZIPs da governança.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {inventory,hash}=require('../.ia.rules/hooks/release')
const {runReleaseHook}=require('../.ia.rules/scenarios/release/scripts/release-hooks')
const {documentationAsset,inspectCommitForRelease}=require('../.ia.rules/scenarios/release/scripts/release-workflow')
const {createZipFromDirectory}=require('../.ia.rules/core/runtime/scripts/archive')
const {version,homepage,license,name}=require('../package.json')
const {previous,items}=require('./notas.json')
const tag='v'+version
const command=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8',timeout:120000}).trim()
const revision=command('git','rev-parse','HEAD')
const api=route=>JSON.parse(command('gh','api','repos/LucroDeBordo/core/'+route))
const mode=process.argv[2]
assert.ok(['local','build','upload'].includes(mode))
const root=path.resolve('.ia.rules/cache')
fs.mkdirSync(root,{recursive:true})
assert.equal(fs.realpathSync(root),root)
const dir=mode==='local'?fs.mkdtempSync(path.join(root,'preview-')):path.join(root,'site-'+revision)
const json=path.join(dir,'manifest.json')
if(mode!=='local'){
  assert.equal(process.env.GITHUB_REPOSITORY,'LucroDeBordo/core')
  assert.equal(process.env.GITHUB_REF,'refs/heads/dev')
  assert.equal(process.env.GITHUB_SHA,revision)
  assert.equal(inspectCommitForRelease(revision)?.version,version)
}
runReleaseHook('prepare',{version})
if(mode!=='upload'){
  if(mode==='build')fs.mkdirSync(dir)
  const {asset,sha256,files,revision:docCommit}=documentationAsset(process.cwd(),version,revision)
  assert.equal(docCommit,revision)
  const site='lucro-de-bordo-v'+version+'.zip'
  const docs=path.basename(asset)
  const notes='release-note.txt'
  fs.copyFileSync(asset,path.join(dir,docs))
  createZipFromDirectory('dist',path.join(dir,site))
  fs.writeFileSync(path.join(dir,notes),['Lucro de Bordo '+version,'',...items.map(t=>'- '+t),'','Revisão '+revision,homepage,''].join('\n'))
  const assets={[site]:hash(path.join(dir,site)),[docs]:sha256,[notes]:hash(path.join(dir,notes))}
  const manifest={name,license,homepage,version,tag,revision,previous,selection:'Versão estável explícita confirmada pelo mantenedor',site,files:inventory('dist'),documentation:files,assets}
  fs.writeFileSync(json,JSON.stringify(manifest,null,2)+'\n')
  console.log(runReleaseHook('verify',{dir,manifest,version}).result)
  console.log('Artefatos verificados em '+dir)
}else{
  const manifest=JSON.parse(fs.readFileSync(json,'utf8'))
  assert.equal(manifest.revision,revision)
  assert.equal(manifest.tag,tag)
  runReleaseHook('verify',{dir,manifest,version})
  const existing=api('releases?per_page=100')
  if(!existing.some(r=>r.tag_name===tag)){
    assert.equal(existing.find(r=>!r.draft&&!r.prerelease)?.tag_name??null,previous)
    assert.equal(api('git/matching-refs/tags/'+tag).some(r=>r.ref==='refs/tags/'+tag),false)
    assert.equal(api('git/ref/heads/dev').object.sha,revision)
    command('gh','release','create',tag,'-R','LucroDeBordo/core','--target',revision,'--latest',
      '--title','Lucro de Bordo '+version,'--notes-file',path.join(dir,'release-note.txt'),
      ...Object.keys(manifest.assets).map(f=>path.join(dir,f)),json)
  }
  const release=api('releases/tags/'+tag)
  const latest=api('releases/latest').tag_name
  const commit=api('git/ref/tags/'+tag).object.sha
  console.log(runReleaseHook('published',{dir,version,manifest,release,latest,commit}).result)
}
