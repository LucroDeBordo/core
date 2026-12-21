// MPL-2.0 · Seleciona o Node da aplicação no hook do ciclo de vida instalado.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { delimiter, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import semver from 'semver';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const npm = process.env.npm_execpath;

function selectNode() {
  if (semver.satisfies(process.versions.node, manifest.engines.node)) return process.execPath;

  const pin = readFileSync(new URL('../.node-version', import.meta.url), 'utf8').trim();
  if (semver.valid(pin) !== pin || !semver.satisfies(pin, manifest.engines.node)) {
    throw new Error('A versão de .node-version precisa atender a engines.node.');
  }
  console.log(`dev-live: selecionando Node ${pin} pelo cache do npm (terminal: ${process.version}).`);
  const executable = execFileSync(process.execPath, [npm, 'exec', '--yes', '--prefer-offline',
    '--package=node@' + pin, '--', 'node', '-p', 'process.execPath'], {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
  }).trim();
  if (!isAbsolute(executable) || execFileSync(executable, ['--version'], { encoding: 'utf8' }).trim() !== 'v' + pin) {
    throw new Error('O npm não disponibilizou o executável da versão fixada.');
  }
  return executable;
}

export function relaunchIfNeeded(args, {protocol,host,port}) {
  if (!npm || !isAbsolute(npm)) throw new Error('Inicie pelo comando npm run dev-live.');
  const node = selectNode();
  if (node === process.execPath) {
    const hostname = host.includes(':') && !host.startsWith('[') ? '[' + host + ']' : host;
    console.log(`dev-live: endereço configurado ${protocol}://${hostname}:${port}/ · Ctrl+C para encerrar.`);
    return false
  }
  const env = { ...process.env };
  const pathKey = Object.keys(env).find(key => key.toUpperCase() === 'PATH') ?? 'PATH';
  env[pathKey] = dirname(node) + delimiter + (env[pathKey] ?? '');
  const result = spawnSync(node, [npm, 'run', 'shared:dev-live', '--', ...args],
    { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('dev-live encerrado sem sucesso.')
  return true
}
