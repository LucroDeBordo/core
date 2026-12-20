/** MPL-2.0 · FT-053 · _RCF/evolucao.md */
import {expect,it} from 'vitest'
import {configuracaoWebValida} from './acesso'

const web={projectId:'demo-teste',apiKey:'AIza'+'0'.repeat(35),authDomain:'demo-teste.firebaseapp.com',appId:'1:123:web:abcdef'}
it('aceita a estrutura pública padrão do app Web e exige os quatro campos',()=>{
  expect(configuracaoWebValida(web)).toBe(true)
  for(const key of Object.keys(web))expect(configuracaoWebValida({...web,[key]:''})).toBe(false)
})
it('rejeita domínio trocado, identificador de outro tipo de app e campos extras',()=>{
  expect(configuracaoWebValida({...web,authDomain:'outro.firebaseapp.com'})).toBe(false)
  expect(configuracaoWebValida({...web,appId:'1:123:android:abcdef'})).toBe(false)
  const extra={...web,other:'campo'}
  expect(configuracaoWebValida(extra)).toBe(false)
})
