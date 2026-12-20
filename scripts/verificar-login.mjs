/** MPL-2.0 · FT-053 · _RCF/evolucao.md · Verificação anterior à distribuição. */
import { acesso, configuracaoWebValida } from '../src/config/acesso.ts'
if(acesso.exigirLogin){
  if(acesso.origem!=='https://lucrodebordo.jcem.pro'||!configuracaoWebValida(acesso.firebase)){
    console.error('Publicação interrompida. Confira a origem e os quatro campos públicos em src/config/acesso.ts. Consulte README.md, seção Acesso e privacidade.')
    process.exitCode=1
  }else console.log('Configuração Web presente. Confirme o Google e lucrodebordo.jcem.pro no Firebase Authentication.')
}else console.log('A configuração central está com o login desativado.')
