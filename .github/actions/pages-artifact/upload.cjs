// MPL-2.0 · Protocolo de artefatos do runner. Nenhum token ou URL assinada vai ao log.
const { readFileSync, appendFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');

async function main() {
  const token = process.env.ACTIONS_RUNTIME_TOKEN;
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
  const scope = claims.scp.split(' ').find(item => item.startsWith('Actions.Results:'));
  const [, run, job] = (scope || '').split(':');
  if (!run || !job) throw new Error('Identidade do artefato ausente no runner.');
  const identity = { workflow_run_backend_id: run, workflow_job_run_backend_id: job, name: 'github-pages' };
  async function request(method, params) {
    const url = new URL('/twirp/github.actions.results.api.v1.ArtifactService/' + method, process.env.ACTIONS_RESULTS_URL);
    const response = await fetch(url, { method: 'POST', redirect: 'error',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...identity, ...params }), signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(method + ' HTTP ' + response.status);
    const result = await response.json();
    if (!result.ok) throw new Error(method + ' recusado.');
    return result;
  }
  const archive = readFileSync(join(process.env.RUNNER_TEMP, 'pages.zip'));
  const created = await request('CreateArtifact', { version: 4 });
  const target = new URL(created.signed_upload_url);
  if (target.protocol !== 'https:') throw new Error('Destino temporário inseguro.');
  const sent = await fetch(target, { method: 'PUT', redirect: 'error',
    headers: { 'x-ms-blob-type': 'BlockBlob', 'Content-Type': 'application/zip' },
    body: archive, signal: AbortSignal.timeout(120000) });
  if (!sent.ok) throw new Error('Envio do artefato HTTP ' + sent.status);
  const final = await request('FinalizeArtifact', { size: String(archive.length),
    hash: 'sha256:' + createHash('sha256').update(archive).digest('hex') });
  if (!/^\d+$/.test(String(final.artifact_id))) throw new Error('Identificador de artefato ausente.');
  appendFileSync(process.env.GITHUB_OUTPUT, 'artifact_id=' + final.artifact_id + '\n');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
