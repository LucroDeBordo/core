/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
import { initializeApp } from '@firebase/app'
import { initializeAuth, GoogleAuthProvider, signInWithPopup, signOut, setPersistence,
  browserSessionPersistence, indexedDBLocalPersistence, browserPopupRedirectResolver, onAuthStateChanged } from '@firebase/auth'
import { acesso } from '../config/acesso'

const personal='planejador:pessoal:1'
const lifetime=30*86400000
/** Um identificador opaco vincula a preferência ao projeto, sem guardar nome ou token. */
async function subject(uid:string) {
  const bytes=new TextEncoder().encode(JSON.stringify([acesso.firebase.projectId,uid]))
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
}
/** Uma preferência não constitui sessão. Dados inválidos impedem a restauração persistente. */
function preference(){
  try{
    const p=JSON.parse(localStorage.getItem(personal)??'null')
    if(p&&typeof p.id==='string'&&Number.isSafeInteger(p.start)&&p.start<=Date.now()&&Date.now()-p.start<lifetime)
      return {id:p.id as string,start:p.start as number}
  }catch{ /* Sem persistência local. */ }
  return null
}
/** Resolver primeiro o SDK. O cliente não aceita UID, nome ou token recebido pela URL. */
export async function connect(){
  const app=initializeApp(acesso.firebase)
  let record=preference()
  const auth=initializeAuth(app,{persistence:record?indexedDBLocalPersistence:browserSessionPersistence})
  await auth.authStateReady()
  const initial=auth.currentUser
  if(record&&(!initial||record.id!==await subject(initial.uid))){
    await signOut(auth)
    localStorage.removeItem(personal)
    record=null
    await setPersistence(auth,browserSessionPersistence)
  }
  let exiting=false
  /** Bloqueia antes de limpar e nunca volta ao documento da conta anterior. */
  async function leave(){
    exiting=true
    document.body.classList.add('bloqueado')
    try{
      await signOut(auth)
      if(record)localStorage.removeItem(personal)
      location.reload()
    }catch{
      document.querySelectorAll('dialog[open]').forEach(d=>(d as HTMLDialogElement).close())
      document.getElementById('falha-saida')!.hidden=false
      document.getElementById('repetir-saida')!.onclick=leave
    }
  }
  /** Confirma a identidade, monitora troca de conta, expiração e saída entre abas. */
  async function identify(){
    const user=auth.currentUser
    if(!user||!user.providerData.some(p=>p.providerId==='google.com'))throw Error('Sessão indisponível')
    const id=await subject(user.uid)
    const valid=()=>auth.currentUser?.uid===user.uid&&(!record||(
      preference()?.id===id&&preference()?.start===record.start&&Date.now()<record.start+lifetime))
    function check(){
      if(!exiting&&!valid()){
        document.body.classList.add('bloqueado')
        location.reload()
      }
    }
    function timer(){
      if(!record||exiting)return
      if(!valid()){void leave();return}
      setTimeout(timer,Math.min(86400000,record.start+lifetime-Date.now()))
    }
    onAuthStateChanged(auth,check)
    window.addEventListener('storage',check)
    window.addEventListener('pageshow',check)
    document.addEventListener('visibilitychange',check)
    timer()
    return {id,name:user.displayName||'Conta Google',leave,valid,
      get personal(){return !!record},
      async remember(){
        if(record||!valid())return
        const next={id,start:Date.now()}
        localStorage.setItem(personal,JSON.stringify(next))
        try{
          await setPersistence(auth,indexedDBLocalPersistence)
          if(auth.currentUser?.uid!==user.uid||preference()?.id!==id)throw Error('Sessão alterada')
          record=next
          timer()
        }catch(error){
          localStorage.removeItem(personal)
          await setPersistence(auth,browserSessionPersistence)
          throw error
        }
      }}
  }
  return {restored:auth.currentUser?await identify():null,
    async login(){
      await signInWithPopup(auth,new GoogleAuthProvider(),browserPopupRedirectResolver)
      return identify()
    }}
}
