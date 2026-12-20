/** MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
 * github.com/LucroDeBordo/core · FT-034 · _RCF/evolucao.md
 */
import Download from 'lucide-react/icons/download';
import upload from '@iconify-icons/bi/upload';
import { faFloppyDisk } from '@fortawesome/free-solid-svg-icons/faFloppyDisk';
import documentAdd from '@fluentui/svg-icons/icons/document_add_24_regular.svg?url';

const [width, height, , , paths] = faFloppyDisk.icon;
const icons = {
  'lucide:download': <Download />,
  'iconify:bi:upload': <svg viewBox={`0 0 ${upload.width} ${upload.height}`} focusable="false"
    dangerouslySetInnerHTML={{ __html: upload.body }} />,
  'fontawesome:solid:floppy-disk': <svg viewBox={`0 0 ${width} ${height}`} fill="currentColor" focusable="false">
    {(Array.isArray(paths) ? paths : [paths]).map(path => <path key={path} d={path} />)}
  </svg>,
  'fluent:regular:document-add-24': <img src={documentAdd} alt="" />,
} as const;

export type IconId = keyof typeof icons;
export function resolveIcon(id: IconId) {
  if (!Object.hasOwn(icons, id)) throw new Error('Ícone sem registro no catálogo: ' + id);
  return icons[id];
}

/** O conjunto estático é incorporado à página pelo build e também funciona no estudo local. */
function symbolRef(id:string){
  if(!/^[A-Za-z][A-Za-z0-9]*$/.test(id)||document.getElementById(id)?.localName!=='symbol')
    throw new Error('Símbolo ausente no catálogo: '+id)
  return '#'+id
}
/** Variante para as ferramentas React. */
export function glyph(id:string){
  return <svg className="icon" aria-hidden="true"><use href={symbolRef(id)}/></svg>
}
/** Variante para o mesmo ícone em controle nativo. */
export function icone(id:string){
  return '<svg class="icon" aria-hidden="true"><use href="'+symbolRef(id)+'"/></svg>'
}
