// MPL-2.0 · Adaptador do consumidor para o contrato shared:dev-live.
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');

exports.execute = async function ({ args, configuration, rootDir }) {
  if (args.some(arg => arg !== '--')) throw new Error('Configure devLive na configuração central.');
  const { relaunchIfNeeded } = await import('../../scripts/dev-live.mjs');
  if (relaunchIfNeeded(args,configuration.devLive)) return;
  execFileSync(process.execPath, [join(rootDir, 'scripts/check-runtime.mts')], { stdio: 'inherit' });
  const { host, port, protocol, proxy, reload } = configuration.devLive;
  if (protocol !== 'http' || proxy !== '' || reload !== 'watch') {
    throw new Error('O Lucro de Bordo usa HTTP direto com recarga por alteração. Confira devLive.');
  }
  if (typeof host !== 'string' || !host || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Host ou porta devLive inválidos.');
  }
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: join(rootDir, 'vite.config.mts'),
    logLevel: 'error',
    server: { host, port, strictPort: true, open: false, hmr: true },
  });
  try {
    await server.listen();
    await new Promise(resolve => server.httpServer.once('close', resolve));
  } finally {
    await server.close();
  }
};
