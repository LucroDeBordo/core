// MPL-2.0 · FT-050 · _RCF/evolucao.md · Perfil de entrega do site estático.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {execFileSync} = require('node:child_process')
const {extractZip} = require('../core/runtime/scripts/archive')
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex')
function inventory(root) {
  const files = fs.readdirSync(root,{recursive:true,withFileTypes:true})
  return Object.fromEntries(files.filter(f=>!f.isDirectory()).map(f=>{
    assert.ok(f.isFile())
    const file = path.join(f.parentPath,f.name)
    return [path.relative(root,file).split(path.sep).join('/'),hash(file)]
  }).sort(([a],[b])=>a.localeCompare(b,'en')))
}

exports.prepare = ({payload:{version}}) => {
  const pkg = require('../../package.json')
  const lock = require('../../package-lock.json')
  assert.match(version,/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
  for(const metadata of [pkg,lock,lock.packages['']]){
    assert.equal(metadata.version,version)
    assert.equal(metadata.name,'@lucrodebordo/core')
  }
  assert.ok(pkg.private && pkg.license==='MPL-2.0')
  return {version,site:pkg.homepage}
}

// A montagem qualifica o site antes que o núcleo acrescente dist/releases.
exports.assemble = ({payload:{plan,commit}}) => {
  const input = plan.files[0].source
  fs.mkdirSync(path.dirname(input), {recursive:true})
  execFileSync(process.execPath,['scripts/pacote-site.cjs','build'],{stdio:'inherit'})
  fs.copyFileSync(path.join('.ia.rules/cache','site-'+commit,plan.files[0].name),input)
}

exports.verify = ({payload:{dir,manifest,assets,commit,directory}}) => {
  if (assets) {
    const base=path.join('.ia.rules/cache','site-'+commit)
    const qualified=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'))
    assert.equal(qualified.revision,commit)
    for(const file of [qualified.site,...Object.keys(qualified.assets).filter(name=>name.endsWith('.pkzip'))]){
      const measured=assets.find(item=>item.name===file)
      assert.equal(measured.sha256,qualified.assets[file])
      assert.equal(hash(path.join(directory,file)),measured.sha256)
    }
    return {revision:commit,verified:assets.map(item=>item.name)}
  }
  execFileSync(process.execPath,['scripts/verify-dist.mjs'])
  assert.deepEqual(inventory('dist'),manifest.files)
  for(const [name,digest] of Object.entries(manifest.assets)){
    const file=path.join(dir,name)
    assert.equal(hash(file),digest)
    if(name.endsWith('zip')){
      const check=fs.mkdtempSync(path.join(dir,'check-'))
      extractZip(fs.readFileSync(file),check)
      const actual=inventory(check)
      if(name===manifest.site)assert.deepEqual(actual,manifest.files)
      else{
        assert.deepEqual(Object.keys(actual).sort(),[...manifest.documentation].sort())
        assert.ok(actual['RCF.md']&&actual['README.md'])
      }
    }
  }
  return {revision:manifest.revision,verified:Object.keys(manifest.assets)}
}

exports.published = ({payload:{manifest,release,dir,latest,commit}}) => {
  if (!manifest) {
    execFileSync(process.execPath,['scripts/pacote-site.cjs','confirm'],{stdio:'inherit'})
    return {confirmed:true}
  }
  assert.equal(commit,manifest.revision)
  assert.equal(latest,manifest.tag)
  assert.equal(release.tag_name,latest)
  assert.ok(!release.draft&&!release.prerelease)
  const expected={...manifest.assets,'manifest.json':hash(path.join(dir,'manifest.json'))}
  assert.equal(release.assets.length,Object.keys(expected).length)
  for(const file of release.assets){
    assert.equal(file.state,'uploaded')
    assert.ok(file.size>0&&Object.hasOwn(expected,file.name))
    assert.equal(file.digest,'sha256:'+expected[file.name])
  }
  return {url:release.html_url,commit}
}

exports.inventory=inventory
exports.hash=hash
