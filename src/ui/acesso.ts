/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
import * as consent from 'vanilla-cookieconsent'
import { acesso, configuracaoWebValida } from '../config/acesso'
import type { connect } from './firebase'
type Account=NonNullable<Awaited<ReturnType<typeof connect>>['restored']>
const el=(id:string)=>document.getElementById(id)!
const key='planejador:aceite:1'
/** O componente visual é o diálogo nativo do planejador. Só o botão afirmativo registra o aceite. */
async function preferences(){
  await consent.run({autoShow:false,mode:'opt-in',revision:acesso.revisao,manageScriptTags:false,
    disablePageInteraction:true,hideFromBots:false,
    cookie:{name:'planejador_cc',useLocalStorage:true,expiresAfterDays:400},
    categories:{necessarios:{enabled:true,readOnly:true}},
    language:{default:'pt',translations:{pt:{
      consentModal:{title:'Sua privacidade',description:'Armazenamento essencial no navegador.',acceptAllBtn:'Aceitar e continuar'},
      preferencesModal:{title:'Privacidade',sections:[{title:'Essenciais',linkedCategory:'necessarios'}]}
    }}}})
}
/** O modo livre nunca carrega o módulo federado. A sessão não é inferida do aceite. */
export async function entrada(open:(id:string)=>void){
  // Somente o servidor local do Vite usa a entrada livre durante o desenvolvimento.
  const local=import.meta.env.DEV && ['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  const exigirLogin=acesso.exigirLogin&&!local
  const dialog=el('entrada') as HTMLDialogElement
  const login=el('identificar') as HTMLButtonElement
  const stay=el('permanecer') as HTMLInputElement
  stay.checked=false
  const accept=el('aceitar-aviso') as HTMLButtonElement
  const decline=el('recusar-aviso') as HTMLButtonElement
  const logout=el('acao-conta')
  let account:Account|null=null
  let opened=false
  let transient=false
  let unavailable=false
  const receipt=()=>JSON.stringify([acesso.revisao,account?.id??'livre'])
  const storage=()=>account&&!account.personal?sessionStorage:localStorage
  function accepted(){
    try{return consent.validConsent()&&storage().getItem(key)===receipt()}
    catch{return false}
  }
  function status(id:string,message:string){el(id).textContent=message;el(id).hidden=!message}
  /** Mantém toda a navegação do planejador inerte até a conclusão das duas verificações. */
  function stage(privacy:boolean){
    el('login').hidden=privacy
    el('aviso-essencial').hidden=!privacy
    const title=privacy?'titulo-aviso':'titulo-entrada'
    dialog.setAttribute('aria-labelledby',title)
    if(!dialog.open)dialog.showModal()
    el(title).focus()
  }
  dialog.oncancel=e=>e.preventDefault()
  el('tema-entrada').onclick=e=>{
    const dark=document.body.classList.toggle('dark')
    ;(e.currentTarget as HTMLElement).setAttribute('aria-pressed',String(dark))
  }
  function verify(){
    if(!opened)return
    if((account&&!account.valid())||(!transient&&!accepted())){
      document.body.classList.add('bloqueado')
      location.reload()
      return
    }
    document.body.classList.remove('bloqueado')
  }
  window.addEventListener('pagehide',()=>document.body.classList.add('bloqueado'))
  window.addEventListener('pageshow',verify)
  window.addEventListener('storage',verify)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)verify()})
  function start(){
    if(opened||exigirLogin&&!account?.valid())return
    const personal=account?.personal
    el('modo-conta').textContent=personal?'Dispositivo pessoal':account?'Sessão nesta aba':'Acesso sem login'
    el('estado-sessao').textContent=transient?'Aceite válido apenas nesta página.':personal?'Entrada por até 30 dias.':account?'Ao fechar esta aba a sessão termina.':'Aceite válido neste navegador até a revisão do aviso.'
    logout.textContent=personal?'Sair e esquecer':account?'Sair da conta':'Retirar aceite'
    open(account?.id??'')
    opened=true
    dialog.close()
    document.body.classList.remove('bloqueado')
    el('conteudo').focus()
  }
  async function leave(){
    if(opened&&!confirm('Encerrar o acesso? Alterações não salvas serão perdidas.'))return
    try{storage().removeItem(key)}catch{/* A sessão do SDK ainda deve encerrar. */}
    if(account)return account.leave()
    if(opened){location.reload();return}
    status('erro-aviso','Acesso bloqueado. Para usar o Lucro de Bordo, aceite o aviso essencial.')
    accept.focus()
  }
  logout.onclick=decline.onclick=leave
  accept.onclick=async()=>{
    if(opened||el('aviso-essencial').hidden||exigirLogin&&!account?.valid())return
    accept.disabled=decline.disabled=true
    try{
      if(!unavailable)consent.acceptCategory('necessarios')
      if(account&&stay.checked&&!account.personal)await account.remember()
      if(!unavailable)storage().setItem(key,receipt())
      transient=!accepted()
    }catch{transient=true}
    if(transient){
      const note='Preferência não guardada. Ao recarregar, será preciso aceitar de novo.'
      document.querySelector('.lembrete-conta')!.textContent=note
      el('aviso').hidden=false
      el('aviso').textContent=note
    }
    start()
  }
  async function privacy(){
    const name=account?.name||'Acesso livre'
    const remember=account&&(account.personal||stay.checked)
    el('nome-conta').textContent=name
    el('origem-conta').textContent=account?'Google · Firebase':'Neste navegador'
    el('perfil-conta').setAttribute('aria-label',name+', abrir menu')
    if(account){
      document.querySelector('.quem')!.textContent=name.split(' ')[0]
      document.querySelectorAll('.monograma').forEach(e=>e.textContent=name[0].toUpperCase())
    }
    el('tipo-acesso').textContent=remember?'Dispositivo pessoal':account?'Sessão nesta aba':'Sem login'
    el('duracao-conta').textContent=remember?'Entrada por até 30 dias. Sair e esquecer encerra o acesso neste navegador.':account?
      'Recarregar mantém o acesso. Saia ao terminar.':'Guardamos apenas a preferência essencial deste navegador. Se o aviso mudar, pediremos novo aceite.'
    try{await preferences()}
    catch{
      try{localStorage.getItem(key)}catch{unavailable=true}
      if(!unavailable){stage(true);accept.textContent='Tentar novamente';accept.onclick=()=>location.reload();status('erro-aviso','Falha ao iniciar o aviso.');return}
    }
    if(accepted())return start()
    stage(true)
    if(unavailable)status('erro-aviso','O navegador restringiu o armazenamento. O aceite vale só nesta página.')
  }
  if(!exigirLogin)return privacy()
  stage(false)
  login.disabled=true
  status('retorno-conta','Verificando sessão…')
  const template=(el('info-estudo') as HTMLTemplateElement).content
  template.getElementById('politica')!.textContent='Google e Firebase processam dados da conta e da conexão. A sessão fica nesta aba ou, por escolha, por até 30 dias no dispositivo pessoal.'
  try{
    if(location.origin!==acesso.origem||!configuracaoWebValida(acesso.firebase))throw Error()
    const provider=await (await import('./firebase')).connect()
    account=provider.restored
    if(account)return privacy()
    status('retorno-conta','')
    login.disabled=false
    login.onclick=async()=>{
      login.disabled=stay.disabled=true
      try{account=await provider.login();await privacy()}
      catch{
        login.disabled=stay.disabled=false
        status('retorno-conta','Não foi possível entrar. Permita pop-ups neste site, confira a conexão e tente de novo.')
      }
    }
  }catch{
    status('retorno-conta','Não foi possível iniciar o login. Verifique a origem e a configuração do Firebase.')
    login.textContent='Tentar novamente'
    login.disabled=false
    login.onclick=()=>location.reload()
  }
}
