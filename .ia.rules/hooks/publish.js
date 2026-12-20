// MPL-2.0 · Composição do gatilho oficial com o workflow do consumidor.
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: wait } = require('node:timers/promises');

exports.execute = async function ({ args, rootDir }) {
  if (args.some(arg => arg !== '--')) throw new Error('Uso: npm run publish');
  const cmd = (name, argv) => execFileSync(name, argv, { cwd: rootDir, encoding: 'utf8', windowsHide: true }).trim();
  cmd(process.execPath, ['scripts/verificar-login.mjs']);
  const repo = 'LucroDeBordo/core';
  const sha = cmd('git', ['rev-parse', 'HEAD']);
  const remote = cmd('gh', ['api', 'repos/' + repo + '/git/ref/heads/main', '--jq', '.object.sha']);
  if (cmd('git', ['status', '--porcelain']) || sha !== remote) throw new Error('A publicação exige árvore limpa e HEAD sincronizado com main no destino.');
  const id = randomUUID();
  cmd('gh', ['workflow', 'run', 'pages.yml', '--repo', repo, '--ref', 'main', '-f', 'request_id=' + id, '-f', 'expected_sha=' + sha]);
  for (let attempt = 0; attempt < 30; attempt++) {
    const runs = JSON.parse(cmd('gh', ['run', 'list', '--repo', repo, '--workflow', 'pages.yml', '--event', 'workflow_dispatch',
      '--branch', 'main', '--json', 'displayTitle,databaseId,headSha', '--limit', '50']));
    const run = runs.find(item => item.displayTitle === 'Publicação do Lucro de Bordo ' + id);
    if (run) {
      if (run.headSha !== sha) throw new Error('A revisão remota mudou durante o despacho.');
      const url = 'https://github.com/' + repo + '/actions/runs/' + run.databaseId;
      try {
        cmd('gh', ['run', 'watch', String(run.databaseId), '--repo', repo, '--exit-status', '--compact', '--interval', '8']);
      } catch {
        throw new Error('Publicação ainda sem confirmação de sucesso. Consulte ' + url);
      }
      console.log('Publicação verificada em ' + url);
      return;
    }
    await wait(2000);
  }
  throw new Error('Workflow despachado, mas ainda sem execução identificável: ' + id);
};
