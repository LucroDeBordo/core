/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
/** Configuração pública da instância. Para ativar, cadastrar a origem e preencher a configuração Web. */
export const acesso = {
  // FT-063 · manter o aviso essencial até a ativação verificada da FT-053.
  exigirLogin: false,
  revisao: 2,
  origem: 'https://lucrodebordo.jcem.pro',
  firebase: { projectId: '', apiKey: '', authDomain: '', appId: '' }
}

/** A instância usa o domínio padrão do Firebase, inclusive quando o app roda no Pages. */
export function configuracaoWebValida(config:typeof acesso.firebase){
  const {projectId,apiKey,authDomain,appId}=config
  return Object.keys(config).length===4 &&
    /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) &&
    authDomain===projectId+'.firebaseapp.com' &&
    /^AIza[A-Za-z0-9_-]{35}$/.test(apiKey) &&
    /^1:[0-9]+:web:[a-f0-9]+$/i.test(appId)
}
