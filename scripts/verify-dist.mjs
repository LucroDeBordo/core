// MPL-2.0 · Verificação da superfície pública declarada pelo build Vite.
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import assert from 'node:assert/strict';

const root = resolve('dist');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const manifest = JSON.parse(readFileSync(resolve(root, '.vite/manifest.json'), 'utf8'));
const entry = manifest['index.html'];
assert.ok(entry?.isEntry && entry.css?.length, 'Entrada JS/CSS ausente.');
const assets = new Set();
for (const item of Object.values(manifest)) {
  for (const file of [item.file, ...(item.css ?? []), ...(item.assets ?? [])]) {
    assert.match(file, /^assets\/[\w.-]+$/);
    const location = resolve(root, file);
    assert.ok(lstatSync(location).isFile() && lstatSync(location).size > 0, file);
    assets.add(file);
  }
}
for (const file of [entry.file, ...entry.css]) assert.ok(html.includes('"./' + file + '"'), file);
assert.ok(html.includes('Lucro de Bordo'));
assert.ok(html.includes('<script data-cfasync="false" type="module"'), 'O proxy deve preservar o módulo de entrada.');
const expected = new Set(['.vite/manifest.json', 'index.html', 'robots.txt', 'sitemap.xml', 'icone.svg',
  'social/horizontal.jpg', 'social/amplo.jpg', 'social/quadrado.jpg', ...assets]);
for (const item of readdirSync(root, { recursive: true, withFileTypes: true })) {
  const name = relative(root, resolve(item.parentPath, item.name)).split(sep).join('/');
  if (item.isDirectory()) {
    assert.ok([...expected].some(path => path.startsWith(name + '/')), name);
    continue;
  }
  assert.ok(item.isFile() && expected.has(name), 'Arquivo inesperado em dist: ' + name);
}
console.log('Saída validada com ' + assets.size + ' recursos e caminhos relativos.');

/** A publicação deve conter a navegação real, sem controles exclusivos da prévia. */
for(const id of ['resumo','jornadas','custos','relatorio']) assert.ok(html.includes('href="#'+id+'"'),id);
assert.match(html,/class="bloqueado"/);
assert.doesNotMatch(html,/Simular entrada|Ana Martins|id="biblioteca"|acervo\.js|docs\/ux/);
const symbols=new Set(Array.from(html.matchAll(/<symbol id="(\w+)"/g),m=>m[1]));
assert.ok(symbols.has('Route') && symbols.has('Dobra'));
assert.equal(html.match(/<use href="#Dobra"/g)?.length, 2, 'Dobra ausente na entrada ou no cabeçalho');
const logo=html.match(/<symbol id="Dobra"[^>]*>([^]*?)<\/symbol>/)?.[1];
const favicon=readFileSync(resolve(root,'icone.svg'),'utf8');
const paths=[...logo.matchAll(/ d="([^"]+)"/g)];
assert.equal(paths.length,2);
for(const [,path] of paths) assert.ok(favicon.includes('d="'+path+'"'),'Regere o ícone com scripts/cartoes.mjs');
for(const match of html.matchAll(/<use href="#(\w+)"/g))assert.ok(symbols.has(match[1]),match[1]);
for(const file of assets)if(file.endsWith('.js'))assert.doesNotMatch(readFileSync(resolve(root,file),'utf8'),/estudo-ft035|estudo-ft032|Simular entrada com Google/);

// SEO e compartilhamento independem de JavaScript, sessão e dados do cálculo.
const url='https://lucrodebordo.jcem.pro/';
const app=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
assert.equal(app.url,url);
assert.equal(app.name,'Lucro de Bordo');
assert.equal(JSON.parse(readFileSync('package.json','utf8')).homepage,url);
for (const tag of ['name="application-name"','property="og:site_name"']) {
  assert.ok(html.includes(tag+' content="'+app.name+'"'),tag);
}
assert.ok(html.includes('<title>'+app.name+' |'));
assert.equal(app.isAccessibleForFree,true);
assert.ok(html.includes('rel="canonical" href="'+url+'"'));
assert.ok(html.includes('name="description" content="'+app.description+'"'));
assert.ok(readFileSync(resolve(root,'robots.txt'),'utf8').includes('Sitemap: '+url+'sitemap.xml'));
assert.ok(readFileSync(resolve(root,'sitemap.xml'),'utf8').includes('<loc>'+url+'</loc>'));
for(const [i,[file,width,height]] of [['horizontal',1200,630],['quadrado',1080,1080],['amplo',1200,600]].entries()){
  const link=url+'social/'+file+'.jpg';
  assert.equal(app.image[i],link);
  assert.ok(html.includes((i===2?'name="twitter:image"':'property="og:image"')+' content="'+link+'"'));
  const bytes=readFileSync(resolve(root,'social',file+'.jpg'));
  assert.ok(bytes.length<180000&&bytes.readUInt16BE(0)===0xffd8);
  let offset=2;
  while(offset<bytes.length && ![0xffc0,0xffc2].includes(bytes.readUInt16BE(offset)))offset+=2+bytes.readUInt16BE(offset+2);
  assert.equal(bytes.readUInt16BE(offset+5),height);
  assert.equal(bytes.readUInt16BE(offset+7),width);
}
