/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-020 · _RCF/gestao.md
 */
import notices from '../assets/icon-licenses.txt?raw'
import react from '../../node_modules/react/LICENSE?raw'
import dom from '../../node_modules/react-dom/LICENSE?raw'
import scheduler from '../../node_modules/scheduler/LICENSE?raw'
import decimal from '../../node_modules/decimal.js/LICENCE.md?raw'
import fraction from '../../node_modules/fraction.js/LICENSE?raw'
import valibot from '../../node_modules/valibot/LICENSE.md?raw'

import privacyLicense from '../../node_modules/vanilla-cookieconsent/LICENSE?raw'
import apache from '../assets/Apache-2.0.txt?raw'

const licenses = [
  ['vanilla-cookieconsent · Orest Bida · MIT',privacyLicense],
  ['Firebase JS SDK · Google · Apache-2.0 (login opcional)',apache],
  ['React, React DOM e Scheduler · MIT', [...new Set([react,dom,scheduler])].join('\n')],
  ['Decimal.js · MIT',decimal],['Fraction.js · MIT',fraction],['Valibot · MIT',valibot],
  ['Ícones · MIT, ISC e CC BY 4.0',notices]
]

/** Mantém os textos originais disponíveis mesmo sem rede. */
export function About({study=false}:{study?:boolean}){
  return <dialog className="about-screen" id="about-screen" aria-labelledby="about-title">
    <div><form method="dialog"><button type="submit" aria-label="Fechar Sobre">Fechar</button></form>
    <small>Sobre o projeto</small>
    <h2 id="about-title">Lucro de Bordo</h2>
    <p>Planejamento de custos, jornadas e resultados mensais.</p>
    <p>Criação original de <a href="https://www.jeancarloem.com" target="_blank" rel="noreferrer">JeanCarloEM</a></p>
    <p><a href="https://github.com/LucroDeBordo/core" target="_blank" rel="noreferrer">Código-fonte no GitHub ↗</a> · <a href="https://www.mozilla.org/MPL/2.0/" target="_blank" rel="noreferrer">MPL-2.0</a></p>
    <h3>Créditos e licenças</h3>
    <p>Interface com React. Cálculos com Decimal.js e Fraction.js. Validação com Valibot.</p>
    <p>Fluent UI System Icons, Bootstrap Icons via Iconify, Lucide e Font Awesome Free. <a href="https://fontawesome.com/icons/floppy-disk" target="_blank" rel="noreferrer">Floppy Disk</a> de Fonticons, Inc., sem alterações · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
    {study&&<p>Estudo de interface com ilustração Estrada criada para o protótipo e símbolos adicionais do Lucide.</p>}
    {licenses.map(([title,text])=><details key={title}><summary>{title}</summary><pre>{text}</pre></details>)}
    </div>
  </dialog>
}

/** A abertura modal nativa mantém foco e retorno ao acionador. */
export function openAbout(){
  const dialog=document.getElementById('about-screen')
  if(dialog instanceof HTMLDialogElement) dialog.showModal()
}
