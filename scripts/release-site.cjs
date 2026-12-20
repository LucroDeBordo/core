// MPL-2.0 · FT-050 · Extensão do ciclo de release para o consumidor web.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {setTimeout:wait}=require('node:timers/promises')
const {inspectPreflight,runReleaseTrigger}=require('../.ia.rules/scenarios/release/scripts/release-publish')
const {inspectCommitForRelease,finalizeRelease}=require('../.ia.rules/scenarios/release/scripts/release-workflow')
const {runReleaseHook}=require('../.ia.rules/scenarios/release/scripts/release-hooks')
const repo='LucroDeBordo/core'
const cmd=(program,...args)=>execFileSync(program,args,{encoding:'utf8',timeout:120000,windowsHide:true}).trim()
const git=(...args)=>cmd('git',...args)
const api=route=>JSON.parse(cmd('gh','api','repos/'+repo+'/'+route))
const head=()=>git('rev-parse','HEAD')

async function main(version,mode,...extra){
  assert.ok(version&&!extra.length&&[undefined,'--dry-run','--resume'].includes(mode),'Informe a versão explícita [--dry-run|--resume]')
  runReleaseHook('prepare',{version})
  const check=inspectPreflight(version,{branch:'dev',workflow:'release.yml'})
  if(mode==='--dry-run'){console.log(check);return}
  cmd(process.execPath,'scripts/verificar-login.mjs')
  assert.ok(check.gh&&check.workflow&&!check.dirty.length&&check.branch==='dev','Use dev limpo com GitHub CLI.')
  assert.equal(git('remote','get-url','--push','origin').replace(/\.git$/,''),'https://github.com/'+repo)
  const tag='v'+version
  assert.equal(api('git/ref/heads/dev').object.sha,head())
  git('merge-base','--is-ancestor',api('git/ref/heads/main').object.sha,head())
  if(mode!=='--resume'){
    assert.ok(!fs.existsSync('release')&&!check.localTag)
    assert.ok(!api('git/matching-refs/tags/'+tag).some(x=>x.ref==='refs/tags/'+tag))
    const releases=api('releases?per_page=100')
    assert.ok(!releases.some(r=>r.tag_name===tag))
    assert.equal(releases.find(r=>!r.draft&&!r.prerelease)?.tag_name??null,require('./notas.json').previous)
    runReleaseTrigger(version)
    assert.equal(fs.readFileSync('release','utf8').trim(),version)
    git('add','--','release')
    git('commit','-m','chore: aciona release '+tag,'--','release')
    assert.equal(inspectCommitForRelease(head())?.version,version)
    git('push','origin','dev')
  }
  const revision=head()
  assert.equal(inspectCommitForRelease(revision)?.version,version)
  for(let i=0;i<90;i++){
    const runs=api('actions/runs?head_sha='+revision+'&per_page=50').workflow_runs
    const run=runs.find(r=>r.path==='.github/workflows/release.yml'&&r.event==='push')
    if(run&&i%5===0)console.log(run.html_url,run.status)
    if(run?.status==='completed'){
      assert.equal(run.conclusion,'success','Confira '+run.html_url)
      const result=api('releases/latest')
      assert.equal(result.tag_name,tag)
      assert.equal(api('git/ref/tags/'+tag).object.sha,revision)
      assert.equal(result.assets.length,4)
      assert.equal(head(),revision)
      assert.equal(git('status','--porcelain'),'')
      assert.equal(api('git/ref/heads/dev').object.sha,revision)
      finalizeRelease([version,'release'])
      git('push','--atomic','origin','HEAD:dev','HEAD:main')
      for(const branch of ['main','dev'])assert.equal(api('git/ref/heads/'+branch).object.sha,head())
      console.log(result.html_url,head())
      return
    }
    await wait(10000)
  }
  throw Error('Sem confirmação remota. Verifique o workflow e retome com --resume.')
}
main(...process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1})
